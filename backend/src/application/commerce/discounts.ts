import type { DbClient } from '../../domain/ports/Database';
import { HttpError } from '../errors';
import { object, text } from '../validation';

export function couponCode(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null;
  const code = text(value, 'Coupon code', 40).toUpperCase();
  if (!/^[A-Z0-9_-]+$/.test(code)) throw new HttpError(400, 'Coupon codes use letters, digits, hyphens or underscores');
  return code;
}
export function money(value: unknown, label: string, nullable = false): number | null {
  if (nullable && (value === null || value === undefined || value === '')) return null;
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || value > 100_000_000) throw new HttpError(400, `${label} must be a whole toman amount from 0 to 100,000,000`);
  return value;
}
export function discountInput(value: unknown) {
  const body = object(value);
  const code = couponCode(body.code);
  if (!code) throw new HttpError(400, 'Coupon code is required');
  if (!['percentage', 'fixed'].includes(body.type as string)) throw new HttpError(400, 'Discount type must be percentage or fixed');
  if (typeof body.value !== 'number' || !Number.isFinite(body.value) || body.value <= 0 ||
    (body.type === 'percentage' ? body.value > 100 : !Number.isSafeInteger(body.value) || body.value > 100_000_000)) throw new HttpError(400, 'Invalid discount value');
  const startsAt = new Date(text(body.startsAt, 'Start date', 40));
  const endsAt = new Date(text(body.endsAt, 'End date', 40));
  if (!Number.isFinite(startsAt.getTime()) || !Number.isFinite(endsAt.getTime()) || endsAt <= startsAt) throw new HttpError(400, 'Coupon end date must follow its start date');
  const minimumAmount = money(body.minimumAmount ?? 0, 'Minimum amount')!;
  const maximumAmount = money(body.maximumAmount, 'Maximum amount', true);
  if (maximumAmount !== null && maximumAmount < minimumAmount) throw new HttpError(400, 'Maximum amount must be at least the minimum amount');
  const maximumDiscount = money(body.maximumDiscount, 'Maximum discount', true);
  const usageLimit = body.usageLimit ?? null;
  if (usageLimit !== null && (typeof usageLimit !== 'number' || !Number.isInteger(usageLimit) || usageLimit < 1 || usageLimit > 1000000)) throw new HttpError(400, 'Usage limit must be a positive integer');
  if (body.enabled !== undefined && typeof body.enabled !== 'boolean') throw new HttpError(400, 'Enabled must be boolean');
  return { code, type: body.type as 'percentage' | 'fixed', value: body.value, minimumAmount, maximumAmount, maximumDiscount, startsAt, endsAt, usageLimit, enabled: body.enabled ?? true };
}
export function mapDiscount(row: any) {
  const minAmt = row.minimumAmount ?? row.minimum_amount;
  const maxAmt = row.maximumAmount ?? row.maximum_amount;
  const maxDisc = row.maximumDiscount ?? row.maximum_discount;
  const starts = row.startsAt ?? row.starts_at;
  const ends = row.endsAt ?? row.ends_at;
  const limit = row.usageLimit ?? row.usage_limit;
  const used = row.usedCount ?? row.used_count;
  return {
    id: row.id, code: row.code, type: row.type, value: Number(row.value), minimumAmount: Number(minAmt),
    maximumAmount: maxAmt === null || maxAmt === undefined ? null : Number(maxAmt),
    maximumDiscount: maxDisc === null || maxDisc === undefined ? null : Number(maxDisc),
    startsAt: new Date(starts).toISOString(), endsAt: new Date(ends).toISOString(),
    usageLimit: limit, usedCount: used, enabled: row.enabled,
  };
}
export async function resolveDiscount(client: DbClient, code: string | null, subtotal: number, lock = false): Promise<number> {
  if (!code) return 0;
  const coupon = lock
    ? (await client.$queryRaw<any[]>`SELECT * FROM discount_codes WHERE code=${code} FOR UPDATE`)[0]
    : await client.discountCode.findUnique({ where: { code } });
  const mapped = coupon ? mapDiscount(coupon) : null;
  const now = Date.now();
  if (!mapped || !mapped.enabled || new Date(mapped.startsAt).getTime() > now || new Date(mapped.endsAt).getTime() <= now) {
    throw new HttpError(400, 'Coupon is invalid or expired');
  }
  if (mapped.usageLimit !== null && mapped.usedCount >= mapped.usageLimit) throw new HttpError(409, 'Coupon usage limit has been reached');
  if (subtotal < mapped.minimumAmount || (mapped.maximumAmount !== null && subtotal > mapped.maximumAmount)) {
    throw new HttpError(400, 'This order does not meet the coupon amount requirements');
  }
  let discount = mapped.type === 'percentage' ? Math.floor(subtotal * mapped.value / 100) : mapped.value;
  if (mapped.maximumDiscount !== null) discount = Math.min(discount, mapped.maximumDiscount);
  return Math.min(subtotal, discount);
}
