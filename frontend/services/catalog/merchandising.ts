import type { Watch } from '../../types';
import { displayPrice, productStock } from './pricing';
import { BRAND_CATALOG, matchesBrand } from './brands';

export const ACCESSIBLE_MAX_TOMAN = 300_000_000;
export const MID_LUXURY_MAX_TOMAN = 1_500_000_000;

function brandKey(watch: Watch): string {
  const matched = BRAND_CATALOG.find(brand => matchesBrand(watch, brand));
  if (matched) return matched.slug;
  const skuPrefix = (watch.sku || '').trim().toLowerCase().split(/[\s\-_./]+/)[0];
  if (skuPrefix) return skuPrefix;
  const nameToken = (watch.name || '').trim().toLowerCase().split(/\s+/)[0];
  return nameToken || 'other';
}

function spreadByBrand(items: Watch[], now: number): Watch[] {
  const sorted = [...items].sort((a, b) => {
    const stockDiff = Number(productStock(b) > 0) - Number(productStock(a) > 0);
    if (stockDiff !== 0) return stockDiff;
    const saleDiff = Number(displayPrice(b, now).onSale) - Number(displayPrice(a, now).onSale);
    if (saleDiff !== 0) return saleDiff;
    return a.name.localeCompare(b.name, 'fa');
  });

  const buckets = new Map<string, Watch[]>();
  for (const watch of sorted) {
    const key = brandKey(watch);
    const list = buckets.get(key);
    if (list) list.push(watch);
    else buckets.set(key, [watch]);
  }

  const queues = Array.from(buckets.values());
  const out: Watch[] = [];
  let placed = true;
  let round = 0;
  while (placed) {
    placed = false;
    for (const queue of queues) {
      if (round < queue.length) {
        out.push(queue[round]);
        placed = true;
      }
    }
    round++;
  }
  return out;
}

export function sortFeaturedWatches(watches: Watch[], now: number = Date.now()): Watch[] {
  if (watches.length <= 1) return [...watches];

  const accessible: Watch[] = [];
  const midLuxury: Watch[] = [];
  const hauteLuxury: Watch[] = [];

  for (const watch of watches) {
    const price = displayPrice(watch, now).price ?? 0;
    if (price > 0 && price <= ACCESSIBLE_MAX_TOMAN) accessible.push(watch);
    else if (price > ACCESSIBLE_MAX_TOMAN && price <= MID_LUXURY_MAX_TOMAN) midLuxury.push(watch);
    else hauteLuxury.push(watch);
  }

  const tiers = [
    spreadByBrand(hauteLuxury, now),
    spreadByBrand(accessible, now),
    spreadByBrand(midLuxury, now),
  ];

  const out: Watch[] = [];
  let placed = true;
  let round = 0;
  while (placed) {
    placed = false;
    for (const tier of tiers) {
      if (round < tier.length) {
        out.push(tier[round]);
        placed = true;
      }
    }
    round++;
  }
  return out;
}
