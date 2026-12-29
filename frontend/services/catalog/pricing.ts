import { Watch } from '../../types';

export const ONLINE_ORDER_MAX_TOMAN = 100_000_000;
export type AvailabilityDisplay = 'out_of_stock' | 'inquiry' | 'only_one_left' | 'in_stock';

export function saleActive(watch: Watch, now = Date.now()) {
  return typeof watch.price === 'number' && watch.price > 0 && typeof watch.salePrice === 'number' && watch.salePrice > 0 && watch.salePrice < watch.price &&
    !!watch.saleStartsAt && !!watch.saleEndsAt && new Date(watch.saleStartsAt).getTime() <= now && now < new Date(watch.saleEndsAt).getTime();
}
export function selectedPrice(watch: Watch, variantId?: string, now = Date.now()) {
  const originalPrice = watch.variants?.find(item => item.id === variantId)?.price ?? watch.price ?? null;
  if (originalPrice === null) return { price: null, originalPrice: null, onSale: false };
  const onSale = saleActive(watch, now);
  return { price: onSale ? Math.max(1, Math.round(originalPrice * watch.salePrice! / watch.price!)) : originalPrice, originalPrice, onSale };
}
export function productStock(watch: Watch) {
  return watch.variants?.length ? watch.variants.reduce((sum, variant) => sum + variant.stockQuantity, 0) : watch.stockQuantity ?? 20;
}
export function displayPrice(watch: Watch, now = Date.now()) {
  const variants = watch.variants || [];
  if (!variants.length) return selectedPrice(watch, undefined, now);
  const cheapest = variants.reduce((best, item) => item.price < best.price ? item : best, variants[0]);
  return selectedPrice(watch, cheapest.id, now);
}
export function requiresConciergeOrder(watch: Watch, effectivePrice: number | null) {
  const category = watch.category || 'original';
  return category === 'custom' || (category === 'original' && typeof effectivePrice === 'number' && effectivePrice > ONLINE_ORDER_MAX_TOMAN);
}
export function watchAvailability(watch: Watch, stock: number, effectivePrice: number | null): AvailabilityDisplay {
  if ((watch.category || 'original') === 'custom') return 'inquiry';
  if (stock < 1) return 'out_of_stock';
  if (requiresConciergeOrder(watch, effectivePrice)) return 'inquiry';
  if (stock === 1) return 'only_one_left';
  return 'in_stock';
}
