import { createHash, randomUUID } from 'crypto';
import type { Prisma } from '@prisma/client';
import { withTransaction, type Database } from '../../domain/ports/Database';
import type { PaymentGateway } from '../../domain/ports/PaymentGateway';
import { HttpError } from '../errors';
import { uuid, text } from '../validation';
import { orderInput, quoteInput } from '../orders/input';
import { mapOrder, Order } from '../orders/types';
import { quoteOrder } from '../orders/quote';
import { reserveInventory } from '../orders/inventory';
import { PaymentLifecycle } from '../orders/PaymentLifecycle';
import { changeOrderStatus } from '../orders/status';
import { enqueueNotification } from '../notifications/outbox';
import { CatalogRepositoryFactory } from '../orders/catalogPort';
export { mapOrder, validTransition } from '../orders/types';
export type { Order, OrderStatus } from '../orders/types';

export class OrderService {
  private payment: PaymentLifecycle;
  constructor(private gateway: PaymentGateway, private db: Database, private catalog: CatalogRepositoryFactory) { this.payment = new PaymentLifecycle(gateway, db); }

  async quote(body: unknown) { return withTransaction(this.db, tx => quoteOrder(tx, quoteInput(body), this.catalog)); }

  async create(userId: string, mobile: string, rawKey: unknown, body: unknown): Promise<{ order: Order; paymentUrl: string | null; replayed: boolean }> {
    const key = uuid(rawKey, 'Idempotency-Key', true);
    const input = orderInput(body);
    const requestHash = createHash('sha256').update(JSON.stringify(input)).digest('hex');
    return withTransaction(this.db, async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`order:${userId}:${key}`}))`;
      const existing = await tx.$queryRaw<any[]>`SELECT * FROM orders WHERE user_id=${userId}::uuid AND idempotency_key=${key}::uuid FOR UPDATE`;
      if (existing.length) {
        const row = existing[0];
        if (row.request_hash !== requestHash) throw new HttpError(409, 'This checkout key was already used for a different order');
        if (row.status === 'cancelled') throw new HttpError(409, 'This order was cancelled; start a new checkout');
        if (row.status !== 'pending_payment') return { order: mapOrder(row), paymentUrl: null, replayed: true };
        if (row.payment_url) return { order: mapOrder(row), paymentUrl: row.payment_url, replayed: true };
        return { ...await this.payment.initialize(tx, row, mobile), replayed: true };
      }
      const quote = await quoteOrder(tx, input, this.catalog, true);
      if (input.expectedTotal !== undefined && input.expectedTotal !== quote.total) throw new HttpError(409, 'Prices have changed. Please review your cart and try again.');
      await reserveInventory(tx, quote.items);
      if (quote.couponCode) {
        await tx.discountCode.update({ where: { code: quote.couponCode }, data: { usedCount: { increment: 1 } } });
      }
      const created = await tx.order.create({
        data: {
          id: randomUUID(), userId, idempotencyKey: key, requestHash,
          items: quote.items as unknown as Prisma.InputJsonValue,
          customer: input.customer as unknown as Prisma.InputJsonValue,
          total: quote.total, currency: 'IRT', status: 'pending_payment', lang: input.lang,
          subtotal: quote.subtotal, discount: quote.discount, shipping: quote.shipping,
          couponCode: quote.couponCode, couponState: quote.couponCode ? 'reserved' : 'none', inventoryState: 'reserved',
        },
      });
      const initialized = await this.payment.initialize(tx, created, mobile);
      await enqueueNotification(tx, { kind: 'order_status_sms', recipient: mobile, payload: { orderId: initialized.order.id, status: 'pending_payment', lang: input.lang }, dedupeKey: `order:${initialized.order.id}:status:pending_payment` });
      await enqueueNotification(tx, { kind: 'new_order_telegram', recipient: 'admin', payload: { orderId: initialized.order.id, total: initialized.order.total }, dedupeKey: `new-order:${initialized.order.id}` });
      return { ...initialized, replayed: false };
    });
  }

  async list(userId?: string): Promise<Order[]> {
    if (userId) {
      const rows = await this.db.order.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 500 });
      return rows.map(mapOrder);
    }
    const rows = await this.db.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 500,
      include: {
        user: { select: { mobile: true } },
        paymentAttempts: { where: { refId: { not: null } }, orderBy: { createdAt: 'asc' }, select: { refId: true } },
      },
    });
    return rows.map(mapOrder);
  }

  async detail(userId: string, rawId: unknown): Promise<Order> {
    const row = await this.db.order.findFirst({ where: { id: uuid(rawId), userId } });
    if (!row) throw new HttpError(404, 'Order not found');
    return mapOrder(row);
  }

  resume(userId: string, mobile: string, id: unknown) { return this.payment.resume(userId, mobile, id); }
  callback(authority: unknown, success: boolean) { return this.payment.callback(authority, success); }
  setStatus(id: unknown, status: unknown) { return withTransaction(this.db, tx => changeOrderStatus(tx, this.gateway, this.payment, this.catalog, id, status)); }

  async markRefunded(id: unknown, reference: unknown): Promise<Order> {
    const orderId = uuid(id);
    const receipt = text(reference, 'Manual refund reference', 200, 3);
    const updated = await this.db.order.updateMany({
      where: { id: orderId, refundStatus: 'due' },
      data: { refundStatus: 'refunded', refundReference: receipt, refundCompletedAt: new Date() },
    });
    if (!updated.count) throw new HttpError(409, 'No manual refund is due for this order');
    const row = await this.db.order.findUnique({ where: { id: orderId } });
    return mapOrder(row);
  }
}
