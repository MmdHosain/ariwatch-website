import type { WatchDraft } from '../../components/admin/watchFormModel';
import { Watch } from '../../types';
import { productStock, requiresConciergeOrder } from './pricing';
import {
  createIssue,
  draftToPreviewWatch,
  finalizeReport,
  hasInvalidOrExpiredSale,
  isValidImageReference,
  parsePositiveInt,
} from './productHealthHelpers';
import { HealthIssue, WatchHealthReport } from './productHealthTypes';

export function evaluateWatchHealth(watch: Watch, now = Date.now()): WatchHealthReport {
  const issues: HealthIssue[] = [];
  const nameOk = Boolean(watch.name?.trim());
  const descTrimmed = (watch.description || '').trim();
  const descOk = descTrimmed.length >= 30;
  const imageOk = isValidImageReference(watch.imageUrl);
  const priceOk = typeof watch.price === 'number' && Number.isFinite(watch.price) && watch.price > 0;
  const stock = productStock(watch);
  const isCustom = watch.category === 'custom';
  const isInquiryOnly = requiresConciergeOrder(watch, watch.price ?? null);
  const stockOk = isCustom || stock > 0;
  const featuresOk = Boolean(watch.features?.trim());
  const skuOk = Boolean(watch.sku?.trim()) || (watch.variants?.length ?? 0) > 0;
  const seoOk = Boolean(watch.metaTitle?.trim()) && Boolean(watch.metaDescription?.trim());

  if (!nameOk) {
    issues.push(createIssue('missing_name', 'error', 'basics', 'نام محصول وارد نشده', 'Missing product name',
      'برای نمایش در فروشگاه و صفحه محصول باید نام محصول ثبت شود.',
      'Add a product name so it can appear in the storefront.'));
  }

  if (!descTrimmed) {
    issues.push(createIssue('missing_description', 'error', 'basics', 'توضیحات خالی است', 'Missing description',
      'توضیحات محصول برای معرفی ساعت به مشتریان الزامی است.',
      'Add a product description for customers.'));
  } else if (!descOk) {
    issues.push(createIssue('short_description', 'warning', 'basics', 'توضیحات خیلی کوتاه است', 'Description is too short',
      'حداقل ۳۰ کاراکتر توضیح بنویسید تا کارت و صفحه محصول کامل‌تر باشد.',
      'Write at least 30 characters so product pages feel complete.'));
  }

  if (!imageOk) {
    issues.push(createIssue('missing_image', 'error', 'media', 'تصویر ندارد یا نامعتبر است', 'Missing or invalid image',
      'لینک معتبر http/https یا مسیر محلی تصویر (مثل /resourses/...) وارد کنید.',
      'Provide a valid http(s) URL or local path (such as /resourses/...).'));
  }

  if (!priceOk) {
    issues.push(createIssue('missing_price', 'error', 'pricing', 'قیمت ندارد', 'Missing base price',
      'قیمت پایه به تومان برای محاسبه قیمت و انتشار ضروری است.',
      'Set a positive base price in toman.'));
  }

  const saleState = hasInvalidOrExpiredSale(watch, now);
  if (saleState === 'invalid') {
    issues.push(createIssue('invalid_sale', 'error', 'pricing', 'تنظیمات تخفیف ناقص است', 'Invalid timed offer',
      'قیمت ویژه باید کمتر از قیمت اصلی بوده و تاریخ شروع قبل از پایان باشد.',
      'Sale price must be below regular price with valid start and end times.'));
  } else if (saleState === 'expired') {
    issues.push(createIssue('expired_sale', 'warning', 'pricing', 'تخفیف منقضی شده', 'Expired timed offer',
      'زمان پایان این پیشنهاد گذشته است؛ تاریخ را تمدید یا تخفیف را پاک کنید.',
      'This offer end date is in the past; extend the dates or clear the offer.'));
  }

  if (!isCustom && stock <= 0) {
    issues.push(createIssue('out_of_stock', 'error', 'inventory', 'ناموجود', 'Out of stock',
      'موجودی محصول صفر است و دکمه خرید در سایت غیرفعال نمایش داده می‌شود.',
      'Stock is 0, so customers cannot add this watch to their cart.'));
  } else if (!isCustom && !isInquiryOnly && stock <= 3) {
    issues.push(createIssue('low_stock', 'warning', 'inventory', 'موجودی کم', 'Low stock',
      `تنها ${stock.toLocaleString('fa-IR')} عدد در انبار باقی مانده است.`,
      `Only ${stock.toLocaleString('en-US')} units left in stock.`));
  }

  if (!featuresOk) {
    issues.push(createIssue('missing_features', 'warning', 'basics', 'ویژگی‌های کلیدی ثبت نشده', 'Missing key features',
      'افزودن ویژگی‌ها باعث نمایش بهتر در صفحه محصول و جدول مقایسه می‌شود.',
      'Add key features to enrich the product page and comparison table.'));
  }

  if (!skuOk) {
    issues.push(createIssue('missing_sku', 'warning', 'inventory', 'بدون کد SKU', 'Missing SKU',
      'ثبت کد SKU یا تعریف مدل‌ها به مدیریت انبار و سفارش‌ها کمک می‌کند.',
      'Add a SKU or product variants for cleaner inventory tracking.'));
  }

  if (!seoOk) {
    issues.push(createIssue('missing_seo', 'warning', 'seo', 'سئو ناقص', 'Incomplete SEO',
      'عنوان و توضیحات متا برای نمایش حرفه‌ای در گوگل و شبکه‌های اجتماعی تکمیل نشده.',
      'Add both meta title and meta description for better search previews.'));
  }

  if (watch.status === 'draft') {
    issues.push(createIssue('draft_status', 'info', 'basics', 'در حالت پیش‌نویس', 'Saved as draft',
      'این محصول هنوز در فروشگاه عمومی منتشر نشده است.',
      'This product is hidden from customers until published.'));
  }

  const checks = [nameOk, descOk, imageOk, priceOk, stockOk, featuresOk, skuOk, seoOk];
  return finalizeReport(issues, checks.filter(Boolean).length, checks.length);
}

export function evaluateDraftHealth(draft: WatchDraft, now = Date.now()): WatchHealthReport {
  const previewWatch = draftToPreviewWatch(draft);
  const baseReport = evaluateWatchHealth(previewWatch, now);
  const issues = [...baseReport.issues];

  const hasRawSale = Boolean(
    draft.salePrice?.trim() || draft.saleStartsAt?.trim() || draft.saleEndsAt?.trim(),
  );
  if (hasRawSale && !issues.some((i) => i.code === 'invalid_sale' || i.code === 'expired_sale')) {
    const saleNum = parsePositiveInt(draft.salePrice);
    const regularNum = parsePositiveInt(draft.price);
    const startMs = draft.saleStartsAt?.trim() ? Date.parse(draft.saleStartsAt) : Number.NaN;
    const endMs = draft.saleEndsAt?.trim() ? Date.parse(draft.saleEndsAt) : Number.NaN;
    if (
      saleNum === null ||
      regularNum === null ||
      saleNum >= regularNum ||
      !Number.isFinite(startMs) ||
      !Number.isFinite(endMs) ||
      startMs >= endMs
    ) {
      issues.push(createIssue('invalid_sale', 'error', 'pricing', 'تنظیمات تخفیف ناقص است', 'Invalid timed offer',
        'برای فعال‌سازی فروش ویژه، قیمت ویژه کمتر از قیمت پایه و تاریخ شروع/پایان معتبر وارد کنید.',
        'Provide a sale price lower than base price and valid start/end dates.'));
    }
  }

  const seenSkus = new Set<string>();
  let badVariant = false;
  for (const variant of draft.variants || []) {
    const sku = (variant.sku || '').trim().toUpperCase();
    const label = (variant.label || '').trim();
    const price = parsePositiveInt(variant.price);
    const rawStock = variant.stockQuantity;
    const stock = rawStock === '' || rawStock === null || rawStock === undefined ? Number.NaN : Number(rawStock);
    if (!label || !sku || price === null || !Number.isInteger(stock) || stock < 0 || seenSkus.has(sku)) {
      badVariant = true;
      break;
    }
    seenSkus.add(sku);
  }

  if (badVariant) {
    issues.push(createIssue('incomplete_variant', 'error', 'inventory', 'مدل/رنگ ناقص یا تکراری', 'Incomplete or duplicate variant',
      'تمام مدل‌ها باید نام، SKU یکتا، قیمت معتبر و موجودی عددی صحیح داشته باشند.',
      'Every variant needs a label, unique SKU, valid price, and non-negative stock.'));
  }

  return finalizeReport(issues, baseReport.completedChecks, baseReport.totalChecks);
}
