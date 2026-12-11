import type { WatchDraft } from '../../components/admin/watchFormModel';
import { Watch, WatchVariant } from '../../types';
import { productStock, saleActive } from './pricing';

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

const BLOCKING_PUBLISH_CODES = new Set<HealthIssueCode>([
  'missing_name',
  'missing_description',
  'missing_image',
  'missing_price',
  'invalid_sale',
  'incomplete_variant',
]);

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

function parsePositiveInt(value: number | string | null | undefined): number | null {
  if (value === '' || value === null || value === undefined) return null;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0 || parsed > 1_000_000_000_000) return null;
  return parsed;
}

function parseNonNegativeInt(value: number | string | null | undefined, fallback = 0): number {
  if (value === '' || value === null || value === undefined) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 1_000_000) return fallback;
  return parsed;
}

function parseIsoDate(value: string | null | undefined): string | null {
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

function createIssue(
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

function finalizeReport(
  issues: HealthIssue[],
  completedChecks: number,
  totalChecks: number,
): WatchHealthReport {
  const errorCount = issues.filter((issue) => issue.severity === 'error').length;
  const warningCount = issues.filter((issue) => issue.severity === 'warning').length;
  const needsAttention = errorCount > 0 || warningCount > 0;
  const isPublishReady = !issues.some(
    (issue) => issue.severity === 'error' && BLOCKING_PUBLISH_CODES.has(issue.code),
  );

  const sections: WatchEditorSection[] = ['basics', 'media', 'pricing', 'inventory', 'seo'];
  const sectionStatus = {} as Record<WatchEditorSection, 'ok' | 'warning' | 'error'>;
  for (const section of sections) {
    const sectionIssues = issues.filter((issue) => issue.section === section);
    if (sectionIssues.some((issue) => issue.severity === 'error')) {
      sectionStatus[section] = 'error';
    } else if (sectionIssues.some((issue) => issue.severity === 'warning')) {
      sectionStatus[section] = 'warning';
    } else {
      sectionStatus[section] = 'ok';
    }
  }

  return {
    issues,
    errorCount,
    warningCount,
    needsAttention,
    isPublishReady,
    score: Math.round((completedChecks / totalChecks) * 100),
    completedChecks,
    totalChecks,
    sectionStatus,
  };
}

function hasInvalidOrExpiredSale(watch: Watch, now: number): 'none' | 'invalid' | 'expired' {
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
  if (endMs <= now) {
    return 'expired';
  }
  return 'none';
}

export function evaluateWatchHealth(watch: Watch, now = Date.now()): WatchHealthReport {
  const issues: HealthIssue[] = [];
  const nameOk = Boolean(watch.name?.trim());
  const descTrimmed = (watch.description || '').trim();
  const descOk = descTrimmed.length >= 30;
  const imageOk = isValidImageReference(watch.imageUrl);
  const priceOk = typeof watch.price === 'number' && Number.isFinite(watch.price) && watch.price > 0;
  const stock = productStock(watch);
  const isCustom = watch.category === 'custom';
  const stockOk = isCustom || stock > 0;
  const featuresOk = Boolean(watch.features?.trim());
  const skuOk = Boolean(watch.sku?.trim()) || (watch.variants?.length ?? 0) > 0;
  const seoOk = Boolean(watch.metaTitle?.trim()) && Boolean(watch.metaDescription?.trim());

  if (!nameOk) {
    issues.push(
      createIssue(
        'missing_name',
        'error',
        'basics',
        'نام محصول وارد نشده',
        'Missing product name',
        'برای نمایش در فروشگاه و صفحه محصول باید نام محصول ثبت شود.',
        'Add a product name so it can appear in the storefront.',
      ),
    );
  }

  if (!descTrimmed) {
    issues.push(
      createIssue(
        'missing_description',
        'error',
        'basics',
        'توضیحات خالی است',
        'Missing description',
        'توضیحات محصول برای معرفی ساعت به مشتریان الزامی است.',
        'Add a product description for customers.',
      ),
    );
  } else if (!descOk) {
    issues.push(
      createIssue(
        'short_description',
        'warning',
        'basics',
        'توضیحات خیلی کوتاه است',
        'Description is too short',
        'حداقل ۳۰ کاراکتر توضیح بنویسید تا کارت و صفحه محصول کامل‌تر باشد.',
        'Write at least 30 characters so product pages feel complete.',
      ),
    );
  }

  if (!imageOk) {
    issues.push(
      createIssue(
        'missing_image',
        'error',
        'media',
        'تصویر ندارد یا نامعتبر است',
        'Missing or invalid image',
        'لینک معتبر http/https یا مسیر محلی تصویر (مثل /resourses/...) وارد کنید.',
        'Provide a valid http(s) URL or local path (such as /resourses/...).',
      ),
    );
  }

  if (!priceOk) {
    issues.push(
      createIssue(
        'missing_price',
        'error',
        'pricing',
        'قیمت ندارد',
        'Missing base price',
        'قیمت پایه به تومان برای محاسبه قیمت و انتشار ضروری است.',
        'Set a positive base price in toman.',
      ),
    );
  }

  const saleState = hasInvalidOrExpiredSale(watch, now);
  if (saleState === 'invalid') {
    issues.push(
      createIssue(
        'invalid_sale',
        'error',
        'pricing',
        'تنظیمات تخفیف ناقص است',
        'Invalid timed offer',
        'قیمت ویژه باید کمتر از قیمت اصلی بوده و تاریخ شروع قبل از پایان باشد.',
        'Sale price must be below regular price with valid start and end times.',
      ),
    );
  } else if (saleState === 'expired') {
    issues.push(
      createIssue(
        'expired_sale',
        'warning',
        'pricing',
        'تخفیف منقضی شده',
        'Expired timed offer',
        'زمان پایان این پیشنهاد گذشته است؛ تاریخ را تمدید یا تخفیف را پاک کنید.',
        'This offer end date is in the past; extend the dates or clear the offer.',
      ),
    );
  }

  if (!isCustom && stock <= 0) {
    issues.push(
      createIssue(
        'out_of_stock',
        'error',
        'inventory',
        'ناموجود',
        'Out of stock',
        'موجودی محصول صفر است و دکمه خرید در سایت غیرفعال نمایش داده می‌شود.',
        'Stock is 0, so customers cannot add this watch to their cart.',
      ),
    );
  } else if (!isCustom && stock <= 3) {
    issues.push(
      createIssue(
        'low_stock',
        'warning',
        'inventory',
        'موجودی کم',
        'Low stock',
        `تنها ${stock.toLocaleString('fa-IR')} عدد در انبار باقی مانده است.`,
        `Only ${stock.toLocaleString('en-US')} units left in stock.`,
      ),
    );
  }

  if (!featuresOk) {
    issues.push(
      createIssue(
        'missing_features',
        'warning',
        'basics',
        'ویژگی‌های کلیدی ثبت نشده',
        'Missing key features',
        'افزودن ویژگی‌ها باعث نمایش بهتر در صفحه محصول و جدول مقایسه می‌شود.',
        'Add key features to enrich the product page and comparison table.',
      ),
    );
  }

  if (!skuOk) {
    issues.push(
      createIssue(
        'missing_sku',
        'warning',
        'inventory',
        'بدون کد SKU',
        'Missing SKU',
        'ثبت کد SKU یا تعریف مدل‌ها به مدیریت انبار و سفارش‌ها کمک می‌کند.',
        'Add a SKU or product variants for cleaner inventory tracking.',
      ),
    );
  }

  if (!seoOk) {
    issues.push(
      createIssue(
        'missing_seo',
        'warning',
        'seo',
        'سئو ناقص',
        'Incomplete SEO',
        'عنوان و توضیحات متا برای نمایش حرفه‌ای در گوگل و شبکه‌های اجتماعی تکمیل نشده.',
        'Add both meta title and meta description for better search previews.',
      ),
    );
  }

  if (watch.status === 'draft') {
    issues.push(
      createIssue(
        'draft_status',
        'info',
        'basics',
        'در حالت پیش‌نویس',
        'Saved as draft',
        'این محصول هنوز در فروشگاه عمومی منتشر نشده است.',
        'This product is hidden from customers until published.',
      ),
    );
  }

  const checks = [nameOk, descOk, imageOk, priceOk, stockOk, featuresOk, skuOk, seoOk];
  const completedChecks = checks.filter(Boolean).length;
  return finalizeReport(issues, completedChecks, checks.length);
}

export function evaluateDraftHealth(draft: WatchDraft, now = Date.now()): WatchHealthReport {
  const previewWatch = draftToPreviewWatch(draft);
  const baseReport = evaluateWatchHealth(previewWatch, now);
  const issues = [...baseReport.issues];

  const hasRawSaleInput = Boolean(
    draft.salePrice?.trim() || draft.saleStartsAt?.trim() || draft.saleEndsAt?.trim(),
  );
  if (hasRawSaleInput && !issues.some((issue) => issue.code === 'invalid_sale' || issue.code === 'expired_sale')) {
    const salePriceNum = parsePositiveInt(draft.salePrice);
    const regularNum = parsePositiveInt(draft.price);
    const startMs = draft.saleStartsAt?.trim() ? Date.parse(draft.saleStartsAt) : Number.NaN;
    const endMs = draft.saleEndsAt?.trim() ? Date.parse(draft.saleEndsAt) : Number.NaN;
    if (
      salePriceNum === null ||
      regularNum === null ||
      salePriceNum >= regularNum ||
      !Number.isFinite(startMs) ||
      !Number.isFinite(endMs) ||
      startMs >= endMs
    ) {
      issues.push(
        createIssue(
          'invalid_sale',
          'error',
          'pricing',
          'تنظیمات تخفیف ناقص است',
          'Invalid timed offer',
          'برای فعال‌سازی فروش ویژه، قیمت ویژه کمتر از قیمت پایه و تاریخ شروع/پایان معتبر وارد کنید.',
          'Provide a sale price lower than base price and valid start/end dates.',
        ),
      );
    }
  }

  const seenSkus = new Set<string>();
  let hasIncompleteVariant = false;
  for (const variant of draft.variants || []) {
    const sku = (variant.sku || '').trim().toUpperCase();
    const label = (variant.label || '').trim();
    const price = parsePositiveInt(variant.price);
    const stock = variant.stockQuantity === '' || variant.stockQuantity === null || variant.stockQuantity === undefined
      ? Number.NaN
      : Number(variant.stockQuantity);
    if (!label || !sku || price === null || !Number.isInteger(stock) || stock < 0 || seenSkus.has(sku)) {
      hasIncompleteVariant = true;
      break;
    }
    seenSkus.add(sku);
  }

  if (hasIncompleteVariant) {
    issues.push(
      createIssue(
        'incomplete_variant',
        'error',
        'inventory',
        'مدل/رنگ ناقص یا تکراری',
        'Incomplete or duplicate variant',
        'تمام مدل‌ها باید نام، SKU یکتا، قیمت معتبر و موجودی عددی صحیح داشته باشند.',
        'Every variant needs a label, unique SKU, valid price, and non-negative stock.',
      ),
    );
  }

  return finalizeReport(issues, baseReport.completedChecks, baseReport.totalChecks);
}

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
      return codes.has('missing_description') || codes.has('short_description') || codes.has('missing_features') || codes.has('missing_sku');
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
