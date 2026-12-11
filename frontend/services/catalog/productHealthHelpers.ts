import type { WatchDraft } from '../../components/admin/watchFormModel';
import { Watch, WatchVariant } from '../../types';
import {
  BLOCKING_PUBLISH_CODES,
  HealthIssue,
  HealthIssueCode,
  HealthSeverity,
  WatchEditorSection,
  WatchHealthReport,
} from './productHealthTypes';

export function isValidImageReference(raw: string | null | undefined): boolean {
  const imageUrl = (raw || '').trim();
  if (!imageUrl || imageUrl === 'placeholder') return false;
  if (/^\/(?!\/)[^\\\s]*$/.test(imageUrl)) return true;
  try {
    const parsed = new URL(imageUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function parsePositiveInt(value: number | string | null | undefined): number | null {
  if (value === '' || value === null || value === undefined) return null;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0 || parsed > 1_000_000_000_000) return null;
  return parsed;
}

export function parseNonNegativeInt(value: number | string | null | undefined, fallback = 0): number {
  if (value === '' || value === null || value === undefined) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 1_000_000) return fallback;
  return parsed;
}

export function parseIsoDate(value: string | null | undefined): string | null {
  if (!value || !value.trim()) return null;
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return null;
  return new Date(time).toISOString();
}

export function draftToPreviewWatch(draft: WatchDraft, id = 'preview-watch'): Watch {
  const variants: WatchVariant[] = (draft.variants || []).map((variant) => ({
    id: variant.id,
    sku: (variant.sku || '').trim().toUpperCase(),
    label: (variant.label || '').trim(),
    ...(variant.color?.trim() ? { color: variant.color.trim() } : {}),
    price: parsePositiveInt(variant.price) ?? 0,
    stockQuantity: parseNonNegativeInt(variant.stockQuantity, 0),
  }));

  return {
    id,
    name: (draft.name || '').trim(),
    description: (draft.description || '').trim(),
    price: parsePositiveInt(draft.price),
    imageUrl: (draft.imageUrl || '').trim(),
    category: draft.category || 'original',
    status: draft.status || 'published',
    stockQuantity: parseNonNegativeInt(draft.stockQuantity, 0),
    variants,
    salePrice: parsePositiveInt(draft.salePrice),
    saleStartsAt: parseIsoDate(draft.saleStartsAt),
    saleEndsAt: parseIsoDate(draft.saleEndsAt),
    sku: draft.sku?.trim() || null,
    features: draft.features?.trim() || '',
    metaTitle: draft.metaTitle?.trim() || '',
    metaDescription: draft.metaDescription?.trim() || '',
  };
}

export function createIssue(
  code: HealthIssueCode,
  severity: HealthSeverity,
  section: WatchEditorSection,
  labelFa: string,
  labelEn: string,
  detailFa: string,
  detailEn: string,
): HealthIssue {
  return { code, severity, section, labelFa, labelEn, detailFa, detailEn };
}

export function finalizeReport(
  issues: HealthIssue[],
  completedChecks: number,
  totalChecks: number,
): WatchHealthReport {
  const errorCount = issues.filter((issue) => issue.severity === 'error').length;
  const warningCount = issues.filter((issue) => issue.severity === 'warning').length;
  const isPublishReady = !issues.some(
    (issue) => issue.severity === 'error' && BLOCKING_PUBLISH_CODES.has(issue.code),
  );

  const sections: WatchEditorSection[] = ['basics', 'media', 'pricing', 'inventory', 'seo'];
  const sectionStatus = {} as Record<WatchEditorSection, 'ok' | 'warning' | 'error'>;
  for (const section of sections) {
    const sectionIssues = issues.filter((issue) => issue.section === section);
    sectionStatus[section] = sectionIssues.some((i) => i.severity === 'error')
      ? 'error'
      : sectionIssues.some((i) => i.severity === 'warning')
        ? 'warning'
        : 'ok';
  }

  return {
    issues,
    errorCount,
    warningCount,
    needsAttention: errorCount > 0 || warningCount > 0,
    isPublishReady,
    score: Math.round((completedChecks / totalChecks) * 100),
    completedChecks,
    totalChecks,
    sectionStatus,
  };
}

export function hasInvalidOrExpiredSale(watch: Watch, now: number): 'none' | 'invalid' | 'expired' {
  const hasSalePrice = typeof watch.salePrice === 'number' && watch.salePrice > 0;
  const hasStart = Boolean(watch.saleStartsAt);
  const hasEnd = Boolean(watch.saleEndsAt);
  if (!hasSalePrice && !hasStart && !hasEnd) return 'none';

  const startMs = hasStart ? Date.parse(watch.saleStartsAt!) : Number.NaN;
  const endMs = hasEnd ? Date.parse(watch.saleEndsAt!) : Number.NaN;
  if (
    !hasSalePrice ||
    !watch.price ||
    watch.price <= 0 ||
    watch.salePrice! >= watch.price ||
    !Number.isFinite(startMs) ||
    !Number.isFinite(endMs) ||
    startMs >= endMs
  ) {
    return 'invalid';
  }
  return endMs <= now ? 'expired' : 'none';
}
