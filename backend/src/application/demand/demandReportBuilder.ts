import { buildNormalizedKey, canonicalizeBrand, detectBrand, detectReference } from './brands';
import { evaluateMarketOpportunities, type WatchCandidate } from './marketBenchmarks';

export interface SearchEventRow { rawQuery: string; normalizedQuery: string; detectedBrand: string; detectedReference: string; resultCount: number; originalResultCount: number; visitorHash: string; createdAt: Date }
export interface DemandRequestRow { id: string; brand: string; modelQuery: string; referenceCode: string; normalizedKey: string; budgetToman: unknown; customerName: string; contact: string; notes: string; source: string; status: string; linkedWatchId: string | null; adminNotes: string; lang: string; createdAt: Date; updatedAt: Date }
export interface ConciergeRow { id: string; model: string; createdAt: Date }
export interface OriginalWatchRow extends WatchCandidate { stockQuantity: number; variants: { stockQuantity: number }[]; pendingAlerts: number; wishlistCount: number; views: number; addToCart: number }
export interface BuildReportInput { originalWatches: OriginalWatchRow[]; searchEvents: SearchEventRow[]; demandRequests: DemandRequestRow[]; conciergeRequests: ConciergeRow[] }

interface MissingBucket {
  normalizedKey: string; brand: string; modelLabel: string; referenceCode: string;
  zeroResultSearches: number; visitors: Set<string>; directRequests: number; conciergeRequests: number;
  budgets: number[]; requestIds: string[]; statuses: Set<string>; linkedWatchId: string | null; lastSeenAt: Date;
}

function getOrCreateBucket(map: Map<string, MissingBucket>, key: string, brand: string, label: string, ref: string, at: Date) {
  let b = map.get(key);
  if (!b) {
    b = {
      normalizedKey: key, brand, modelLabel: label, referenceCode: ref,
      zeroResultSearches: 0, visitors: new Set(), directRequests: 0, conciergeRequests: 0,
      budgets: [], requestIds: [], statuses: new Set(), linkedWatchId: null, lastSeenAt: at,
    };
    map.set(key, b);
  }
  if (!b.brand && brand) b.brand = brand;
  if (!b.referenceCode && ref) b.referenceCode = ref;
  if (at > b.lastSeenAt) b.lastSeenAt = at;
  return b;
}

export function buildDemandReport(input: BuildReportInput) {
  const { originalWatches, searchEvents, demandRequests, conciergeRequests } = input;
  const watchStatusById = new Map(originalWatches.map(w => [w.id, w.status]));
  const buckets = new Map<string, MissingBucket>();

  let unmetSearchCount = 0;
  for (const s of searchEvents) {
    if (s.originalResultCount !== 0) continue;
    unmetSearchCount++;
    const brand = canonicalizeBrand(s.detectedBrand) || detectBrand(s.rawQuery);
    const ref = s.detectedReference || detectReference(s.rawQuery);
    const key = buildNormalizedKey(brand, s.rawQuery, ref);
    if (!key) continue;
    const b = getOrCreateBucket(buckets, key, brand, s.rawQuery, ref, s.createdAt);
    b.zeroResultSearches++;
    b.visitors.add(s.visitorHash);
  }

  for (const r of demandRequests) {
    if (r.status === 'archived') continue;
    const b = getOrCreateBucket(buckets, r.normalizedKey, r.brand, r.modelQuery, r.referenceCode, r.createdAt);
    b.directRequests++;
    b.requestIds.push(r.id);
    b.statuses.add(r.status);
    if (r.linkedWatchId && !b.linkedWatchId) b.linkedWatchId = r.linkedWatchId;
    if (r.budgetToman !== null && r.budgetToman !== undefined) {
      const budget = Number(r.budgetToman);
      if (Number.isFinite(budget) && budget > 0) b.budgets.push(budget);
    }
  }

  for (const c of conciergeRequests) {
    const model = c.model.trim();
    if (!model) continue;
    const brand = detectBrand(model);
    const ref = detectReference(model);
    const key = buildNormalizedKey(brand, model, ref);
    if (!key) continue;
    const b = getOrCreateBucket(buckets, key, brand, model, ref, c.createdAt);
    b.conciergeRequests++;
  }

  const missingWatches = Array.from(buckets.values()).map(b => {
    const linkedStatus = b.linkedWatchId ? watchStatusById.get(b.linkedWatchId) : undefined;
    const status = b.statuses.has('added') || linkedStatus === 'published'
      ? 'added'
      : b.statuses.has('sourcing') || linkedStatus === 'draft'
        ? 'sourcing'
        : 'new';
    const demandScore = b.visitors.size * 2 + b.zeroResultSearches + b.directRequests * 5 + b.conciergeRequests * 4;
    const avgBudgetToman = b.budgets.length
      ? Math.round(b.budgets.reduce((sum, n) => sum + n, 0) / b.budgets.length)
      : null;
    const recommendedAction = status === 'added' ? 'monitor' : status === 'sourcing' ? 'complete_draft' : 'create_draft';
    return {
      normalizedKey: b.normalizedKey,
      brand: b.brand || 'Other',
      modelLabel: b.modelLabel,
      referenceCode: b.referenceCode,
      zeroResultSearches: b.zeroResultSearches,
      uniqueSearchers: b.visitors.size,
      directRequests: b.directRequests,
      conciergeRequests: b.conciergeRequests,
      avgBudgetToman,
      demandScore,
      status,
      linkedWatchId: b.linkedWatchId,
      requestIds: b.requestIds,
      recommendedAction,
      lastSeenAt: b.lastSeenAt.toISOString(),
    };
  }).sort((a, b) => b.demandScore - a.demandScore || b.lastSeenAt.localeCompare(a.lastSeenAt)).slice(0, 100);

  const restockPriorities = originalWatches
    .filter(w => w.status === 'published')
    .map(w => {
      const effectiveStock = w.variants.length
        ? w.variants.reduce((sum, v) => sum + v.stockQuantity, 0)
        : w.stockQuantity;
      const restockScore = w.pendingAlerts * 6 + w.wishlistCount * 3 + w.addToCart * 4 + w.views;
      return { watchId: w.id, name: w.name, sku: w.sku, effectiveStock, pendingStockAlerts: w.pendingAlerts, wishlistCount: w.wishlistCount, views: w.views, addToCart: w.addToCart, restockScore };
    })
    .filter(w => w.effectiveStock <= 2 && (w.effectiveStock === 0 || w.restockScore > 0))
    .sort((a, b) => b.restockScore - a.restockScore || a.effectiveStock - b.effectiveStock)
    .slice(0, 50);

  const brandMap = new Map<string, { brand: string; searches: number; zeroResultSearches: number; directRequests: number; conciergeRequests: number; originalPublishedCount: number; originalDraftCount: number }>();
  const ensureBrand = (raw: string) => {
    const brand = canonicalizeBrand(raw) || 'Other';
    let row = brandMap.get(brand);
    if (!row) {
      row = { brand, searches: 0, zeroResultSearches: 0, directRequests: 0, conciergeRequests: 0, originalPublishedCount: 0, originalDraftCount: 0 };
      brandMap.set(brand, row);
    }
    return row;
  };
  for (const w of originalWatches) {
    const brand = detectBrand(w.name) || detectBrand(w.sku || '');
    if (!brand) continue;
    const row = ensureBrand(brand);
    if (w.status === 'draft') row.originalDraftCount++; else row.originalPublishedCount++;
  }
  for (const s of searchEvents) { if (s.detectedBrand) { const r = ensureBrand(s.detectedBrand); r.searches++; if (s.originalResultCount === 0) r.zeroResultSearches++; } }
  for (const d of demandRequests) { if (d.status !== 'archived' && d.brand) ensureBrand(d.brand).directRequests++; }
  for (const c of conciergeRequests) { const b = detectBrand(c.model); if (b) ensureBrand(b).conciergeRequests++; }

  const brandGaps = Array.from(brandMap.values()).map(b => {
    const demand = b.zeroResultSearches * 2 + b.directRequests * 5 + b.conciergeRequests * 4 + b.searches;
    const gapScore = Math.max(0, demand - b.originalPublishedCount * 3);
    return { ...b, gapScore };
  }).filter(b => b.searches > 0 || b.directRequests > 0 || b.conciergeRequests > 0 || b.originalPublishedCount > 0 || b.originalDraftCount > 0)
    .sort((a, b) => b.gapScore - a.gapScore || b.directRequests - a.directRequests);

  const marketOpportunities = evaluateMarketOpportunities(originalWatches, searchEvents, demandRequests);
  const formattedRequests = demandRequests.map(r => ({
    ...r,
    budgetToman: r.budgetToman !== null && r.budgetToman !== undefined ? Number(r.budgetToman) : null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  return {
    summary: {
      unmetSearchCount,
      totalSearchCount: searchEvents.length,
      zeroResultRate: searchEvents.length ? Math.round((unmetSearchCount / searchEvents.length) * 1000) / 10 : 0,
      openRequestCount: demandRequests.filter(r => r.status === 'new' || r.status === 'reviewing' || r.status === 'sourcing').length,
      originalCatalogCount: originalWatches.filter(w => w.status === 'published').length,
      originalDraftCount: originalWatches.filter(w => w.status === 'draft').length,
      outOfStockOriginalCount: restockPriorities.filter(w => w.effectiveStock === 0).length,
      marketGapCount: marketOpportunities.filter(m => m.catalogStatus === 'missing').length,
    },
    missingWatches,
    marketOpportunities,
    restockPriorities,
    brandGaps,
    requests: formattedRequests,
  };
}
