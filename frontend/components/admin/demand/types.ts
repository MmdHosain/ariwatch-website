export type DemandStatus = 'new' | 'reviewing' | 'sourcing' | 'added' | 'archived';
export type MarketTier = 'entry_swiss' | 'japanese_icons' | 'luxury_swiss';

export interface DemandSummary {
  unmetSearchCount: number;
  totalSearchCount: number;
  zeroResultRate: number;
  openRequestCount: number;
  originalCatalogCount: number;
  originalDraftCount: number;
  outOfStockOriginalCount: number;
  marketGapCount: number;
}

export interface MissingWatchItem {
  normalizedKey: string;
  brand: string;
  modelLabel: string;
  referenceCode: string;
  zeroResultSearches: number;
  uniqueSearchers: number;
  directRequests: number;
  conciergeRequests: number;
  avgBudgetToman: number | null;
  demandScore: number;
  status: 'new' | 'sourcing' | 'added';
  linkedWatchId: string | null;
  requestIds: string[];
  recommendedAction: 'create_draft' | 'complete_draft' | 'monitor';
  lastSeenAt: string;
}

export interface MarketOpportunityItem {
  brand: string;
  modelNameEn: string;
  modelNameFa: string;
  reference: string;
  tier: MarketTier;
  approxUsdMsrp: number;
  officialUrl: string;
  demandReasonFa: string;
  demandReasonEn: string;
  keywords: string[];
  baseDemandScore: number;
  normalizedKey: string;
  catalogStatus: 'missing' | 'draft' | 'published';
  matchedWatchId: string | null;
  matchingSearches: number;
  matchingRequests: number;
  priorityScore: number;
}

export interface RestockPriorityItem {
  watchId: string;
  name: string;
  sku: string | null;
  effectiveStock: number;
  pendingStockAlerts: number;
  wishlistCount: number;
  views: number;
  addToCart: number;
  restockScore: number;
}

export interface BrandGapItem {
  brand: string;
  searches: number;
  zeroResultSearches: number;
  directRequests: number;
  conciergeRequests: number;
  originalPublishedCount: number;
  originalDraftCount: number;
  gapScore: number;
}

export interface DemandRequestItem {
  id: string;
  brand: string;
  modelQuery: string;
  referenceCode: string;
  normalizedKey: string;
  budgetToman: number | null;
  customerName: string;
  contact: string;
  notes: string;
  source: string;
  status: DemandStatus;
  linkedWatchId: string | null;
  adminNotes: string;
  lang: string;
  createdAt: string;
  updatedAt: string;
}

export interface DemandReport {
  summary: DemandSummary;
  missingWatches: MissingWatchItem[];
  marketOpportunities: MarketOpportunityItem[];
  restockPriorities: RestockPriorityItem[];
  brandGaps: BrandGapItem[];
  requests: DemandRequestItem[];
  range: { from: string; to: string; days: number };
}
