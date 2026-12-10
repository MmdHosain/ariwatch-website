import type { DbClient } from '../../domain/ports/Database';
import type { PaymentGateway } from '../../domain/ports/PaymentGateway';
import { HttpError } from '../errors';
import { uuid } from '../validation';
import { enqueueNotification } from '../notifications/outbox';
import { PaymentLifecycle } from './PaymentLifecycle';
import { releaseCoupon, releaseInventory } from './inventory';
import { mapOrder, Order, OrderStatus, validTransition } from './types';
import { CatalogRepositoryFactory } from './catalogPort';
import { inquireAfterVerificationError } from './paymentInquiry';

export async function changeOrderStatus(client: DbClient, gateway: PaymentGateway, payment: PaymentLifecycle, catalog: CatalogRepositoryFactory, rawId: unknown, rawStatus: unknown): Promise<Order> {
  if (!['pending_payment', 'paid', 'confirmed', 'shipped', 'cancelled'].includes(rawStatus as string)) throw new HttpError(400, 'Invalid order status');
  const orderId = uuid(rawId);
  const result = await client.$queryRaw<any[]>`SELECT * FROM orders WHERE id=${orderId}::uuid FOR UPDATE`;
  let row: any = result[0];
  if (!row) throw new HttpError(404, 'Order not found');
  if (row.status === rawStatus) return mapOrder(row);
  if (row.payment_review) throw new HttpError(409, 'Multiple payments require store review before fulfillment');
  if (!validTransition(row.status, rawStatus as OrderStatus)) throw new HttpError(409, 'This status transition is not allowed; payment must be verified by the gateway');
  if (row.status === 'pending_payment' && rawStatus === 'cancelled' && row.payment_authority) {
    try {
      const verified = await gateway.verifyPayment({ authority: row.payment_authority, amount: Number(row.total) });
      await payment.settle(client, row, row.payment_authority, verified.refId);
      row = await client.order.findUnique({ where: { id: row.id } });
    } catch (error: any) {
      const inquiry = await inquireAfterVerificationError(gateway, row.payment_authority, error);
      if (inquiry && inquiry.status !== 'FAILED') throw new HttpError(409, 'Payment is still active; retry cancellation after it completes or fails');
    }
  }
  if (rawStatus === 'cancelled') {
    await releaseInventory(client, row, catalog);
    await releaseCoupon(client, row);
  }
  const hasRef = Boolean(row.paymentRefId ?? row.payment_ref_id);
  const updated = await client.order.update({
    where: { id: row.id },
    data: {
      status: rawStatus as string,
      ...(rawStatus === 'cancelled' && hasRef ? { refundDue: Number(row.total), refundStatus: 'due' } : {}),
    },
  });
  const userId = row.userId ?? row.user_id;
  const owner = await client.user.findUnique({ where: { id: userId }, select: { mobile: true } });
  await enqueueNotification(client, {
    kind: 'order_status_sms',
    recipient: owner!.mobile,
    payload: { orderId: row.id, status: rawStatus, lang: row.lang, refundDue: Number(updated.refundDue) },
    dedupeKey: `order:${row.id}:status:${rawStatus}`,
  });
  return mapOrder(updated);
}
