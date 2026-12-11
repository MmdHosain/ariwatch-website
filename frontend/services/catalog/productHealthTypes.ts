export type WatchEditorSection = 'basics' | 'media' | 'pricing' | 'inventory' | 'seo';
export type HealthSeverity = 'error' | 'warning' | 'info';
export type HealthIssueCode =
  | 'missing_name'
  | 'missing_image'
  | 'missing_price'
  | 'missing_description'
  | 'short_description'
  | 'out_of_stock'
  | 'low_stock'
  | 'invalid_sale'
  | 'expired_sale'
  | 'missing_features'
  | 'missing_sku'
  | 'incomplete_variant'
  | 'missing_seo'
  | 'draft_status';

export type CatalogIssueFilter =
  | 'all'
  | 'needs_attention'
  | 'healthy'
  | 'stock_alert'
  | 'missing_image'
  | 'missing_price'
  | 'out_of_stock'
  | 'low_stock'
  | 'incomplete_details'
  | 'missing_seo'
  | 'sale_issue'
  | 'draft';

export interface HealthIssue {
  code: HealthIssueCode;
  severity: HealthSeverity;
  section: WatchEditorSection;
  labelFa: string;
  labelEn: string;
  detailFa: string;
  detailEn: string;
}

export interface WatchHealthReport {
  issues: HealthIssue[];
  errorCount: number;
  warningCount: number;
  needsAttention: boolean;
  isPublishReady: boolean;
  score: number;
  completedChecks: number;
  totalChecks: number;
  sectionStatus: Record<WatchEditorSection, 'ok' | 'warning' | 'error'>;
}

export interface CatalogHealthSummary {
  total: number;
  published: number;
  drafts: number;
  needsAttention: number;
  healthy: number;
  missingImage: number;
  missingPrice: number;
  outOfStock: number;
  lowStock: number;
  incompleteDetails: number;
  missingSeo: number;
  activeSales: number;
  expiredSales: number;
}

export const BLOCKING_PUBLISH_CODES = new Set<HealthIssueCode>([
  'missing_name',
  'missing_description',
  'missing_image',
  'missing_price',
  'invalid_sale',
  'incomplete_variant',
]);
