import { Watch } from '../../types';
import { saleActive } from './pricing';
import { evaluateWatchHealth } from './productHealthRules';
import { CatalogHealthSummary, CatalogIssueFilter } from './productHealthTypes';

export function watchMatchesIssueFilter(
  watch: Watch,
  filter: CatalogIssueFilter,
  now = Date.now(),
): boolean {
  if (filter === 'all') return true;
  const report = evaluateWatchHealth(watch, now);
  const codes = new Set(report.issues.map((issue) => issue.code));

  switch (filter) {
    case 'needs_attention':
      return report.needsAttention;
    case 'healthy':
      return !report.needsAttention && watch.status !== 'draft';
    case 'stock_alert':
      return codes.has('out_of_stock') || codes.has('low_stock');
    case 'missing_image':
      return codes.has('missing_image');
    case 'missing_price':
      return codes.has('missing_price');
    case 'out_of_stock':
      return codes.has('out_of_stock');
    case 'low_stock':
      return codes.has('low_stock');
    case 'incomplete_details':
      return (
        codes.has('missing_description') ||
        codes.has('short_description') ||
        codes.has('missing_features') ||
        codes.has('missing_sku')
      );
    case 'missing_seo':
      return codes.has('missing_seo');
    case 'sale_issue':
      return codes.has('invalid_sale') || codes.has('expired_sale');
    case 'draft':
      return watch.status === 'draft';
    default:
      return true;
  }
}

export function summarizeCatalogHealth(watches: Watch[], now = Date.now()): CatalogHealthSummary {
  const summary: CatalogHealthSummary = {
    total: watches.length,
    published: 0,
    drafts: 0,
    needsAttention: 0,
    healthy: 0,
    missingImage: 0,
    missingPrice: 0,
    outOfStock: 0,
    lowStock: 0,
    incompleteDetails: 0,
    missingSeo: 0,
    activeSales: 0,
    expiredSales: 0,
  };

  for (const watch of watches) {
    if (watch.status === 'draft') summary.drafts++;
    else summary.published++;

    if (saleActive(watch, now)) summary.activeSales++;

    const report = evaluateWatchHealth(watch, now);
    const codes = new Set(report.issues.map((issue) => issue.code));

    if (report.needsAttention) summary.needsAttention++;
    else if (watch.status !== 'draft') summary.healthy++;

    if (codes.has('missing_image')) summary.missingImage++;
    if (codes.has('missing_price')) summary.missingPrice++;
    if (codes.has('out_of_stock')) summary.outOfStock++;
    if (codes.has('low_stock')) summary.lowStock++;
    if (
      codes.has('missing_description') ||
      codes.has('short_description') ||
      codes.has('missing_features') ||
      codes.has('missing_sku')
    ) {
      summary.incompleteDetails++;
    }
    if (codes.has('missing_seo')) summary.missingSeo++;
    if (codes.has('expired_sale') || codes.has('invalid_sale')) summary.expiredSales++;
  }

  return summary;
}
