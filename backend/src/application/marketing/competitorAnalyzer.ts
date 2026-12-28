import { detectBrand, normalizeDemandText } from '../demand/brands';

export interface OriginalWatchForMarketing {
  id: string;
  name: string;
  sku: string | null;
  status: string;
  price: number | null;
  salePrice: number | null;
  saleStartsAt: Date | null;
  saleEndsAt: Date | null;
  description: string;
  imageUrl: string;
  metaTitle: string | null;
  metaDescription: string | null;
  stockQuantity: number;
  variants: { stockQuantity: number; price: number }[];
  wishlistCount: number;
}

export interface CompetitivePriceRow {
  watchId: string;
  source: string;
  url: string;
  priceToman: unknown;
  observedAt: Date;
}

export interface CompetitorSignalRow {
  id: string;
  sourceName: string;
  sourceType: string;
  signalKind: string;
  brand: string;
  modelName: string;
  referenceCode: string;
  normalizedKey: string;
  priceToman: unknown;
  priceUsd: unknown;
  inStock: boolean;
  popularityScore: number;
  url: string;
  notes: string;
  observedAt: Date;
}

const compact = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, '');

export function effectiveWatchPrice(w: OriginalWatchForMarketing, now: Date = new Date()): number {
  const base = w.price ?? (w.variants[0]?.price ?? 0);
  if (w.salePrice && w.salePrice > 0 && w.salePrice < base && w.saleStartsAt && w.saleEndsAt) {
    if (now >= w.saleStartsAt && now < w.saleEndsAt) return w.salePrice;
  }
  return base;
}

function matchSignalToWatch(signal: CompetitorSignalRow, watches: OriginalWatchForMarketing[]): OriginalWatchForMarketing | null {
  const targetRef = compact(signal.referenceCode);
  const sigBrand = signal.brand.toLowerCase();
  const modelTokens = normalizeDemandText(signal.modelName).split(/\s+/).filter(t => t.length >= 3 && t !== sigBrand && t !== 'watch' && t !== 'ساعت');
  for (const watch of watches) {
    const skuNorm = compact(watch.sku || '');
    const nameNorm = normalizeDemandText(watch.name);
    const nameCompact = compact(watch.name);
    if (targetRef.length >= 5 && (skuNorm.includes(targetRef) || nameCompact.includes(targetRef))) return watch;
    const watchBrand = detectBrand(watch.name) || detectBrand(watch.sku || '');
    if (sigBrand && sigBrand !== 'other' && watchBrand.toLowerCase() === sigBrand && modelTokens.length) {
      const hits = modelTokens.filter(tok => nameNorm.includes(tok) || nameCompact.includes(compact(tok))).length;
      if (hits >= Math.min(2, modelTokens.length)) return watch;
    }
  }
  return null;
}

export function analyzeCompetitors(
  originalWatches: OriginalWatchForMarketing[],
  competitivePrices: CompetitivePriceRow[],
  signals: CompetitorSignalRow[],
  now: Date = new Date()
) {
  const published = originalWatches.filter(w => w.status === 'published');
  const priceObsByWatch = new Map<string, { source: string; price: number }[]>();
  const pushObs = (watchId: string, source: string, price: number) => {
    if (!Number.isFinite(price) || price <= 0) return;
    const list = priceObsByWatch.get(watchId) || [];
    list.push({ source, price });
    priceObsByWatch.set(watchId, list);
  };
  for (const cp of competitivePrices) pushObs(cp.watchId, cp.source, Number(cp.priceToman));

  const sourceStats = new Map<string, {
    sourceName: string; sourceType: string; models: Set<string>; missing: Set<string>;
    overlap: Set<string>; diffs: number[]; lastObservedAt: Date;
  }>();
  const ensureSource = (name: string, type: string, at: Date) => {
    let s = sourceStats.get(name);
    if (!s) {
      s = { sourceName: name, sourceType: type, models: new Set(), missing: new Set(), overlap: new Set(), diffs: [], lastObservedAt: at };
      sourceStats.set(name, s);
    }
    if (at > s.lastObservedAt) s.lastObservedAt = at;
    return s;
  };

  const gapBuckets = new Map<string, {
    normalizedKey: string; brand: string; modelName: string; referenceCode: string;
    catalogStatus: 'missing' | 'draft'; matchedWatchId: string | null;
    sources: { sourceName: string; sourceType: string; signalKind: string; priceToman: number | null; priceUsd: number | null; inStock: boolean; url: string; observedAt: string }[];
    maxPopularity: number; anyInStock: boolean; pricesToman: number[]; pricesUsd: number[];
  }>();

  for (const sig of signals) {
    const matched = matchSignalToWatch(sig, originalWatches);
    const stat = ensureSource(sig.sourceName, sig.sourceType, sig.observedAt);
    stat.models.add(sig.normalizedKey);
    const priceToman = sig.priceToman !== null && sig.priceToman !== undefined ? Number(sig.priceToman) : null;
    const priceUsd = sig.priceUsd !== null && sig.priceUsd !== undefined ? Number(sig.priceUsd) : null;

    if (matched && matched.status === 'published') {
      stat.overlap.add(matched.id);
      if (priceToman) {
        pushObs(matched.id, sig.sourceName, priceToman);
        const ourPrice = effectiveWatchPrice(matched, now);
        if (ourPrice > 0) stat.diffs.push(((ourPrice - priceToman) / priceToman) * 100);
      }
      continue;
    }

    stat.missing.add(sig.normalizedKey);
    let bucket = gapBuckets.get(sig.normalizedKey);
    if (!bucket) {
      bucket = {
        normalizedKey: sig.normalizedKey, brand: sig.brand, modelName: sig.modelName,
        referenceCode: sig.referenceCode, catalogStatus: matched?.status === 'draft' ? 'draft' : 'missing',
        matchedWatchId: matched?.id ?? null, sources: [], maxPopularity: 0, anyInStock: false, pricesToman: [], pricesUsd: [],
      };
      gapBuckets.set(sig.normalizedKey, bucket);
    }
    bucket.sources.push({
      sourceName: sig.sourceName, sourceType: sig.sourceType, signalKind: sig.signalKind,
      priceToman, priceUsd, inStock: sig.inStock, url: sig.url, observedAt: sig.observedAt.toISOString(),
    });
    if (sig.popularityScore > bucket.maxPopularity) bucket.maxPopularity = sig.popularityScore;
    if (sig.inStock) bucket.anyInStock = true;
    if (priceToman) bucket.pricesToman.push(priceToman);
    if (priceUsd) bucket.pricesUsd.push(priceUsd);
  }

  for (const cp of competitivePrices) {
    const w = published.find(x => x.id === cp.watchId);
    if (!w) continue;
    const stat = ensureSource(cp.source, 'global_dealer', cp.observedAt);
    stat.models.add(w.id); stat.overlap.add(w.id);
    const ourPrice = effectiveWatchPrice(w, now), compPrice = Number(cp.priceToman);
    if (ourPrice > 0 && compPrice > 0) stat.diffs.push(((ourPrice - compPrice) / compPrice) * 100);
  }

  const pricePositioning = published
    .filter(w => priceObsByWatch.has(w.id))
    .map(w => {
      const obs = priceObsByWatch.get(w.id)!;
      const prices = obs.map(o => o.price);
      const avg = Math.round(prices.reduce((s, n) => s + n, 0) / prices.length);
      const ourPrice = effectiveWatchPrice(w, now);
      const diffPercent = ourPrice > 0 && avg > 0 ? Math.round(((ourPrice - avg) / avg) * 1000) / 10 : 0;
      const position: 'unpriced' | 'overpriced' | 'advantage' | 'competitive' = ourPrice <= 0 ? 'unpriced' : diffPercent > 3 ? 'overpriced' : diffPercent < -3 ? 'advantage' : 'competitive';
      return {
        watchId: w.id, name: w.name, sku: w.sku, ourPriceToman: ourPrice,
        lowestCompetitorToman: Math.min(...prices), avgCompetitorToman: avg, highestCompetitorToman: Math.max(...prices),
        diffPercent, position, observationCount: obs.length, sources: Array.from(new Set(obs.map(o => o.source))),
      };
    }).sort((a, b) => {
      const rank = { overpriced: 0, unpriced: 1, competitive: 2, advantage: 3 };
      return rank[a.position] - rank[b.position] || b.diffPercent - a.diffPercent;
    });

  const assortmentGaps = Array.from(gapBuckets.values()).map(b => {
    const sourceCount = new Set(b.sources.map(s => s.sourceName)).size;
    return {
      normalizedKey: b.normalizedKey, brand: b.brand, modelName: b.modelName, referenceCode: b.referenceCode,
      catalogStatus: b.catalogStatus, matchedWatchId: b.matchedWatchId, sources: b.sources, sourceCount,
      avgCompetitorPriceToman: b.pricesToman.length ? Math.round(b.pricesToman.reduce((s, n) => s + n, 0) / b.pricesToman.length) : null,
      avgCompetitorPriceUsd: b.pricesUsd.length ? Math.round((b.pricesUsd.reduce((s, n) => s + n, 0) / b.pricesUsd.length) * 100) / 100 : null,
      opportunityScore: b.maxPopularity + sourceCount * 15 + (b.anyInStock ? 10 : 0),
    };
  }).sort((a, b) => b.opportunityScore - a.opportunityScore).slice(0, 100);

  const scorecards = Array.from(sourceStats.values()).map(s => ({
    sourceName: s.sourceName, sourceType: s.sourceType, trackedModels: s.models.size,
    missingInOurStore: s.missing.size, overlapCount: s.overlap.size,
    avgPriceDiffPercent: s.diffs.length ? Math.round((s.diffs.reduce((sum, n) => sum + n, 0) / s.diffs.length) * 10) / 10 : null,
    lastObservedAt: s.lastObservedAt.toISOString(),
  })).sort((a, b) => b.missingInOurStore - a.missingInOurStore || b.trackedModels - a.trackedModels);

  return { pricePositioning, assortmentGaps, scorecards };
}
