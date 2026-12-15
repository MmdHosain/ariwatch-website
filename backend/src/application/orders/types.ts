import { Customer } from './input';
export type OrderStatus = 'pending_payment' | 'paid' | 'confirmed' | 'shipped' | 'cancelled';
export interface OrderItem {
  watchId: string; variantId?: string; variantLabel?: string; name: string; price: number;
  imageUrl: string; quantity: number; category?: string;
}
export interface Quote { items: OrderItem[]; subtotal: number; discount: number; shipping: number; total: number; currency: 'IRT'; couponCode: string | null; }
export interface Order extends Quote {
  id: string; customer: Customer; status: OrderStatus; createdAt: string; paidAt: string | null;
  paymentRefId: string | null; paymentReview: boolean; customerMobile?: string; paymentReferences?: string[];
  refundDue: number; refundStatus: 'none' | 'due' | 'refunded';
}
export function mapOrder(row: any): Order {
  const createdAt = row.createdAt ?? row.created_at;
  const paidAt = row.paidAt ?? row.paid_at;
  const couponCode = row.couponCode ?? row.coupon_code ?? null;
  const refundDue = row.refundDue ?? row.refund_due ?? 0;
  const refundStatus = row.refundStatus ?? row.refund_status ?? 'none';
  const paymentRefId = row.paymentRefId ?? row.payment_ref_id ?? null;
  const paymentReview = row.paymentReview ?? row.payment_review ?? false;
  const customerMobile = row.customerMobile ?? row.customer_mobile ?? row.user?.mobile;
  const paymentReferences = row.paymentReferences ?? row.payment_references
    ?? (Array.isArray(row.paymentAttempts) ? row.paymentAttempts.map((a: any) => a.refId).filter(Boolean) : undefined);
  return {
    id: row.id, items: row.items, customer: row.customer, subtotal: Number(row.subtotal ?? row.total),
    discount: Number(row.discount || 0), shipping: Number(row.shipping || 0), total: Number(row.total), currency: row.currency,
    couponCode, status: row.status, createdAt: new Date(createdAt).toISOString(),
    paidAt: paidAt ? new Date(paidAt).toISOString() : null, refundDue: Number(refundDue), refundStatus,
    paymentRefId, paymentReview: Boolean(paymentReview),
    ...(customerMobile ? { customerMobile } : {}),
    ...(paymentReferences ? { paymentReferences } : {}),
  };
}
export function validTransition(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return true;
  return ({ pending_payment: ['cancelled'], paid: ['confirmed', 'cancelled'], confirmed: ['shipped', 'cancelled'], shipped: [], cancelled: [] } as Record<OrderStatus, OrderStatus[]>)[from].includes(to);
}
