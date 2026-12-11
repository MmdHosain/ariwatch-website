import { Watch, WatchStatus, WatchVariant } from '../../types';
import type { WatchEditorSection } from '../../services/catalog/productHealth';

export interface VariantDraft extends Omit<WatchVariant, 'price' | 'stockQuantity'> {
  price: number | string;
  stockQuantity: number | string;
}

export interface WatchDraft {
  name: string;
  description: string;
  price: number | string;
  category: string;
  status: WatchStatus;
  imageUrl: string;
  stockQuantity: number | string;
  variants: VariantDraft[];
  salePrice: string;
  saleStartsAt: string;
  saleEndsAt: string;
  sku: string;
  features: string;
  metaTitle: string;
  metaDescription: string;
}

export class WatchFormValidationError extends Error {
  section: WatchEditorSection;

  constructor(message: string, section: WatchEditorSection) {
    super(message);
    this.name = 'WatchFormValidationError';
    this.section = section;
  }
}

const VALID_SECTIONS: WatchEditorSection[] = ['basics', 'media', 'pricing', 'inventory', 'seo'];

export function parseWatchEditorSection(value?: string | null): WatchEditorSection {
  if (value && VALID_SECTIONS.includes(value as WatchEditorSection)) {
    return value as WatchEditorSection;
  }
  return 'basics';
}

const localDate = (date: string | null | undefined) => {
  if (!date) return '';
  const value = new Date(date);
  if (!Number.isFinite(value.getTime())) return '';
  return new Date(value.getTime() - value.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

export function watchDraft(watch?: Watch | null): WatchDraft {
  return {
    name: watch?.name || '',
    description: watch?.description || '',
    price: watch?.price ?? '',
    category: watch?.category || 'original',
    status: watch?.status || 'published',
    imageUrl: watch?.imageUrl || '',
    stockQuantity: watch?.stockQuantity ?? 20,
    variants: watch?.variants || [],
    salePrice: watch?.salePrice?.toString() || '',
    saleStartsAt: localDate(watch?.saleStartsAt),
    saleEndsAt: localDate(watch?.saleEndsAt),
    sku: watch?.sku || '',
    features: watch?.features || '',
    metaTitle: watch?.metaTitle || '',
    metaDescription: watch?.metaDescription || '',
  };
}

export function watchPayload(draft: WatchDraft, lang = 'en'): Omit<Watch, 'id'> {
  const isFa = lang === 'fa';
  const isDraft = draft.status === 'draft';

  const price = (value: number | string, section: WatchEditorSection) => {
    const result = Number(value);
    if (!Number.isSafeInteger(result) || result <= 0 || result > 1_000_000_000_000) {
      throw new WatchFormValidationError(
        isFa ? 'قیمت باید یک عدد صحیح مثبت (به تومان) باشد.' : 'Price must be a positive whole toman amount.',
        section,
      );
    }
    return result;
  };

  const stock = (value: number | string, section: WatchEditorSection) => {
    if (isDraft && (value === '' || value === null || value === undefined)) return 0;
    const result = Number(value);
    if (!Number.isInteger(result) || result < 0 || result > 1_000_000) {
      throw new WatchFormValidationError(
        isFa ? 'موجودی باید یک عدد صحیح بین ۰ تا ۱,۰۰۰,۰۰۰ باشد.' : 'Stock must be an integer from 0 to 1,000,000.',
        section,
      );
    }
    return result;
  };

  if (!draft.name.trim()) {
    throw new WatchFormValidationError(
      isFa ? 'نام محصول را وارد کنید.' : 'Enter the product name.',
      'basics',
    );
  }
  if (!draft.description.trim()) {
    throw new WatchFormValidationError(
      isFa ? 'توضیحات محصول را وارد کنید.' : 'Enter the product description.',
      'basics',
    );
  }

  const imageUrl = draft.imageUrl.trim();
  if (!isDraft || imageUrl) {
    let validImage = /^\/(?!\/)[^\\\s]*$/.test(imageUrl);
    try {
      validImage ||= ['http:', 'https:'].includes(new URL(imageUrl).protocol);
    } catch {
      /* Local paths are accepted. */
    }
    if (!validImage) {
      throw new WatchFormValidationError(
        isFa ? 'لینک تصویر معتبر با http(s) یا مسیر محلی وارد کنید.' : 'Use an http(s) image URL or a local image path.',
        'media',
      );
    }
  }

  const regular =
    isDraft && (draft.price === '' || draft.price === null || draft.price === undefined)
      ? null
      : price(draft.price, 'pricing');

  const salePrice = draft.salePrice ? price(draft.salePrice, 'pricing') : null;
  const saleStartsAt = draft.saleStartsAt ? new Date(draft.saleStartsAt).toISOString() : null;
  const saleEndsAt = draft.saleEndsAt ? new Date(draft.saleEndsAt).toISOString() : null;
  if (
    salePrice !== null &&
    (regular === null || salePrice >= regular || !saleStartsAt || !saleEndsAt || saleStartsAt >= saleEndsAt)
  ) {
    throw new WatchFormValidationError(
      isFa
        ? 'قیمت ویژه باید کمتر از قیمت اصلی بوده و تاریخ شروع قبل از تاریخ پایان باشد.'
        : 'Sale price must be lower, and its start must precede its end.',
      'pricing',
    );
  }

  const seenSkus = new Set<string>();
  const variants = draft.variants.map((item) => {
    const label = item.label.trim();
    const sku = item.sku.trim().toUpperCase();
    if (!label) {
      throw new WatchFormValidationError(
        isFa ? 'نام مدل را برای تمام مدل‌ها وارد کنید.' : 'Enter a model label for every variant.',
        'inventory',
      );
    }
    if (!sku) {
      throw new WatchFormValidationError(
        isFa ? 'کد SKU را برای تمام مدل‌ها وارد کنید.' : 'Enter a SKU for every variant.',
        'inventory',
      );
    }
    if (seenSkus.has(sku)) {
      throw new WatchFormValidationError(
        isFa ? `کد SKU تکراری است: ${sku}` : `Duplicate variant SKU: ${sku}`,
        'inventory',
      );
    }
    seenSkus.add(sku);
    return {
      ...item,
      sku,
      label,
      color: item.color?.trim() || undefined,
      price: price(item.price, 'inventory'),
      stockQuantity: stock(item.stockQuantity, 'inventory'),
    };
  });

  return {
    ...draft,
    name: draft.name.trim(),
    description: draft.description.trim(),
    imageUrl,
    price: regular,
    stockQuantity: stock(draft.stockQuantity, 'inventory'),
    salePrice,
    saleStartsAt,
    saleEndsAt,
    sku: draft.sku.trim() || null,
    features: draft.features.trim(),
    metaTitle: draft.metaTitle.trim(),
    metaDescription: draft.metaDescription.trim(),
    variants,
  };
}
