export type CompetitorSourceType =
  | 'competitor_store'
  | 'marketplace'
  | 'search_trend'
  | 'social_trend'
  | 'global_dealer';

export type CompetitorSignalKind =
  | 'competitor_bestseller'
  | 'competitor_price'
  | 'trending_keyword'
  | 'social_buzz';

export interface CompetitorSignalItem {
  id: string;
  sourceName: string;
  sourceType: CompetitorSourceType;
  signalKind: CompetitorSignalKind;
  brand: string;
  modelName: string;
  referenceCode: string;
  normalizedKey: string;
  priceToman: number | null;
  priceUsd: number | null;
  inStock: boolean;
  popularityScore: number;
  url: string;
  notes: string;
  observedAt: string;
}

export interface PricePositioningItem {
  watchId: string;
  name: string;
  sku: string | null;
  ourPriceToman: number;
  lowestCompetitorToman: number;
  avgCompetitorToman: number;
  highestCompetitorToman: number;
  diffPercent: number;
  position: 'unpriced' | 'overpriced' | 'advantage' | 'competitive';
  observationCount: number;
  sources: string[];
}

export interface AssortmentGapItem {
  normalizedKey: string;
  brand: string;
  modelName: string;
  referenceCode: string;
  catalogStatus: 'missing' | 'draft';
  matchedWatchId: string | null;
  sources: { sourceName: string; sourceType: string; signalKind: string; priceToman: number | null; priceUsd: number | null; inStock: boolean; url: string; observedAt: string }[];
  sourceCount: number;
  avgCompetitorPriceToman: number | null;
  avgCompetitorPriceUsd: number | null;
  opportunityScore: number;
}

export interface CompetitorScorecard {
  sourceName: string;
  sourceType: string;
  trackedModels: number;
  missingInOurStore: number;
  overlapCount: number;
  avgPriceDiffPercent: number | null;
  lastObservedAt: string;
}

export interface ChannelMetric {
  channel: string;
  visitors: number;
  pageViews: number;
  originalWatchViews: number;
  addToCart: number;
  beginCheckout: number;
  conciergeSubmits: number;
  cartRate: number;
}

export interface CampaignMetric {
  campaign: string;
  source: string;
  medium: string;
  visitors: number;
  originalWatchViews: number;
  addToCart: number;
  cartRate: number;
}

export interface ConversionLeakItem {
  watchId: string;
  name: string;
  views: number;
  addToCart: number;
  orders: number;
  stock: number;
  diffPercent: number | null;
  issues: string[];
}

export interface PromoteWinnerItem {
  watchId: string;
  name: string;
  sku: string | null;
  priceToman: number;
  stock: number;
  views: number;
  addToCart: number;
  wishlistCount: number;
  diffPercent: number | null;
  reasons: string[];
  promoteScore: number;
}

export interface ContentOpportunityItem {
  normalizedKey: string;
  brand: string;
  model: string;
  referenceCode: string;
  priorityScore: number;
  demandSource: 'customer' | 'competitor' | 'both';
  suggestedTitleFa: string;
  suggestedTitleEn: string;
  targetKeywordFa: string;
  targetKeywordEn: string;
}

export interface SeoAuditItem {
  watchId: string;
  name: string;
  sku: string | null;
  missingFields: string[];
}

export interface ActionPlanItem {
  priority: 'high' | 'medium';
  area: 'pricing' | 'assortment' | 'conversion' | 'seo' | 'channels';
  titleFa: string;
  titleEn: string;
  detailFa: string;
  detailEn: string;
  href: string;
}

export interface MarketingIntelligenceReport {
  summary: {
    overpricedCount: number;
    priceAdvantageCount: number;
    assortmentGapCount: number;
    conversionLeakCount: number;
    contentGapCount: number;
    seoIssueCount: number;
    trackedSignalsCount: number;
    openDemandRequests: number;
  };
  actionPlan: ActionPlanItem[];
  competitors: {
    pricePositioning: PricePositioningItem[];
    assortmentGaps: AssortmentGapItem[];
    scorecards: CompetitorScorecard[];
  };
  demandHighlights: {
    missingWatches: { brand: string; modelLabel: string; referenceCode: string; demandScore: number }[];
    brandGaps: { brand: string; gapScore: number; originalPublishedCount: number }[];
    restockPriorities: { watchId: string; name: string; effectiveStock: number; restockScore: number }[];
  };
  channels: ChannelMetric[];
  campaigns: CampaignMetric[];
  conversionLeaks: ConversionLeakItem[];
  promoteWinners: PromoteWinnerItem[];
  contentOpportunities: ContentOpportunityItem[];
  seoAudit: SeoAuditItem[];
  audienceReadiness: { newsletterCount: number; activeCouponCount: number; openDemandRequests: number };
  signals: CompetitorSignalItem[];
  range: { from: string; to: string; days: number };
}
