import type { Watch } from '../../types';
import { BRAND_CATALOG, type BrandDefinition } from './brandsData';

export { BRAND_CATALOG, type BrandDefinition };

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\u200f\-_./|,:;()'"`]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getBrandBySlug(slug: string): BrandDefinition | null {
  const clean = slug.trim().toLowerCase();
  if (!clean) return null;
  return BRAND_CATALOG.find(brand => brand.slug === clean) || null;
}

export function matchesBrand(watch: Pick<Watch, 'name' | 'sku'>, brand: BrandDefinition): boolean {
  const sku = (watch.sku || '').trim().toUpperCase();
  if (sku && (sku === brand.skuPrefix || sku.startsWith(`${brand.skuPrefix}-`))) {
    return true;
  }
  const normalizedName = normalizeText(watch.name || '');
  if (!normalizedName) return false;
  const tokens = new Set(normalizedName.split(' '));
  return brand.matchTerms.some(term => {
    const cleanTerm = normalizeText(term);
    if (!cleanTerm) return false;
    if (cleanTerm.includes(' ')) return ` ${normalizedName} `.includes(` ${cleanTerm} `);
    if (/^[a-z0-9]+$/.test(cleanTerm) && cleanTerm.length <= 4) return tokens.has(cleanTerm);
    return normalizedName.includes(cleanTerm);
  });
}

export function filterWatchesByBrand(watches: Watch[], brand: BrandDefinition): Watch[] {
  return watches.filter(watch => matchesBrand(watch, brand));
}

export function getBrandsWithCounts(watches: Watch[]): Array<BrandDefinition & { count: number }> {
  return BRAND_CATALOG.map(brand => ({
    ...brand,
    count: filterWatchesByBrand(watches, brand).length,
  }));
}
