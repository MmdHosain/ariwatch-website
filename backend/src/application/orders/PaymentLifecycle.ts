import { withTransaction, type Database, type DbClient } from '../../domain/ports/Database';
import type { PaymentGateway } from '../../domain/ports/PaymentGateway';
import { HttpError } from '../errors';
import { uuid } from '../validation';
import { mapOrder, Order } from './types';
import { enqueueNotification } from '../notifications/outbox';
import { inquireAfterVerificationError } from './paymentInquiry';

export class PaymentLifecycle {
  private readonly callbacks = new Map<string, Promise<{ id: string; lang: string; paid: boolean }>>();
  constructor(private gateway: PaymentGateway, private db: Database) {}

  private callbackUrl(): string {
    const origin = process.env.API_PUBLIC_URL || 'http://localhost:4000';
    if (process.env.NODE_ENV === 'production' && (!process.env.API_PUBLIC_URL || !origin.startsWith('https://'))) throw new HttpError(503, 'Public payment callback URL is not configured');
    return `${origin.replace(/\/$/, '')}/api/payments/zarinpal/callback`;
  }

  async initialize(client: DbClient, row: any, mobile: string) {
    const payment = await this.gateway.requestPayment({
      orderId: row.id, amount: Number(row.total), description: `Watch shop order ${row.id}`,
      callbackUrl: this.callbackUrl(), mobile, email: row.customer.email || undefined,
    });
    await client.paymentAttempt.create({
      data: { authority: payment.authority, orderId: row.id, paymentUrl: payment.paymentUrl, amount: Number(row.total) },
    });
    const updated = await client.order.update({
      where: { id: row.id },
      data: { paymentAuthority: payment.authority, paymentUrl: payment.paymentUrl },
    });
    return { order: mapOrder(updated), paymentUrl: payment.paymentUrl };
  }

  async settle(client: DbClient, row: any, authority: string, refId: string): Promise<Order> {
    await client.paymentAttempt.update({ where: { authority }, data: { status: 'paid', refId } });
    const existingRef = row.paymentRefId ?? row.payment_ref_id;
    const existingPaidAt = row.paidAt ?? row.paid_at;
    const invState = row.inventoryState ?? row.inventory_state;
    const cpnState = row.couponState ?? row.coupon_state;
    const existingReview = Boolean(row.paymentReview ?? row.payment_review);
    const duplicate = Boolean(existingRef && existingRef !== refId);
    const nextStatus = ['confirmed', 'shipped', 'cancelled'].includes(row.status) ? row.status : 'paid';
    const updated = await client.order.update({
      where: { id: row.id },
      data: {
        paymentRefId: existingRef || refId,
        paidAt: existingPaidAt ? new Date(existingPaidAt) : new Date(),
        inventoryState: invState === 'reserved' ? 'consumed' : invState,
        couponState: cpnState === 'reserved' ? 'consumed' : cpnState,
        ...(row.status === 'cancelled' ? { refundDue: Number(row.total), refundStatus: 'due' } : {}),
        paymentReview: existingReview || duplicate,
        status: nextStatus,
      },
    });
    if (!existingRef) {
      const userId = row.userId ?? row.user_id;
      const owner = await client.user.findUnique({ where: { id: userId }, select: { mobile: true } });
      await enqueueNotification(client, {
        kind: 'order_status_sms',
        recipient: owner!.mobile,
        payload: { orderId: row.id, status: updated.status, lang: row.lang, refundDue: Number(updated.refundDue) },
        dedupeKey: `order:${row.id}:payment:${refId}`,
      });
    }
    return mapOrder(updated);
  }

  async resume(userId: string, mobile: string, rawId: unknown) {
    const orderId = uuid(rawId);
    return withTransaction(this.db, async tx => {
      const result = await tx.$queryRaw<any[]>`SELECT * FROM orders WHERE id=${orderId}::uuid AND user_id=${userId}::uuid FOR UPDATE`;
      const row = result[0];
      if (!row) throw new HttpError(404, 'Order not found');
      if (row.status === 'cancelled') throw new HttpError(409, 'This order was cancelled');
      if (row.status !== 'pending_payment') return { order: mapOrder(row), paymentUrl: null };
      if (row.payment_authority) {
        try {
          const verified = await this.gateway.verifyPayment({ authority: row.payment_authority, amount: Number(row.total) });
          return { order: await this.settle(tx, row, row.payment_authority, verified.refId), paymentUrl: null };
        } catch (error: any) {
          const inquiry = await inquireAfterVerificationError(this.gateway, row.payment_authority, error);
          if (!inquiry) {
            if (row.payment_url) return { order: mapOrder(row), paymentUrl: row.payment_url };
            throw error;
          }
          if (inquiry.status === 'FAILED') {
            await tx.paymentAttempt.updateMany({ where: { authority: row.payment_authority, refId: null }, data: { status: 'failed' } });
          } else if (inquiry.status === 'IN_BANK') {
            if (!row.payment_url) throw new HttpError(409, 'This payment is still being processed; contact the store');
            return { order: mapOrder(row), paymentUrl: row.payment_url };
          } else if (inquiry.status === 'PAID' || inquiry.status === 'VERIFIED') {
            const verified = await this.gateway.verifyPayment({ authority: row.payment_authority, amount: Number(row.total) });
            return { order: await this.settle(tx, row, row.payment_authority, verified.refId), paymentUrl: null };
          } else {
            throw new HttpError(409, 'This payment needs store review; contact the store before trying again');
          }
        }
      }
      return this.initialize(tx, row, mobile);
    });
  }

  async callback(authority: unknown, success: boolean): Promise<{ id: string; lang: string; paid: boolean }> {
    if (typeof authority !== 'string' || !/^[AS][a-zA-Z0-9]{35}$/.test(authority)) throw new HttpError(400, 'Invalid payment reference');
    const key = `${authority}:${success}`;
    const existing = this.callbacks.get(key);
    if (existing) return existing;
    const work = this.verifyCallback(authority, success);
    this.callbacks.set(key, work);
    try { return await work; } finally { this.callbacks.delete(key); }
  }

  private async verifyCallback(authority: string, success: boolean): Promise<{ id: string; lang: string; paid: boolean }> {
    return withTransaction(this.db, async tx => {
      const result = await tx.$queryRaw<any[]>`
        SELECT orders.*, payment_attempts.ref_id AS attempt_ref_id FROM orders
        JOIN payment_attempts ON payment_attempts.order_id=orders.id
        WHERE payment_attempts.authority=${authority} FOR UPDATE OF orders, payment_attempts`;
      const row = result[0];
      if (!row) throw new HttpError(404, 'Payment order not found');
      if (row.attempt_ref_id) return { id: row.id, lang: row.lang, paid: true };
      if (!success) return { id: row.id, lang: row.lang, paid: false };
      try {
        const verified = await this.gateway.verifyPayment({ authority, amount: Number(row.total) });
        await this.settle(tx, row, authority, verified.refId);
        return { id: row.id, lang: row.lang, paid: true };
      } catch { return { id: row.id, lang: row.lang, paid: false }; }
    });
  }
}
