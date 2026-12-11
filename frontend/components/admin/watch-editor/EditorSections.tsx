"use client";

import { useEffect, useState } from 'react';
import { formatPrice } from '../../../services/format';
import { localMediaUrl } from '../../../services/media';
import { isValidImageReference } from '../../../services/catalog/productHealth';
import { VariantEditor } from '../VariantEditor';
import { VariantDraft, WatchDraft } from '../watchFormModel';

interface SectionCommonProps {
  draft: WatchDraft;
  lang: string;
  dict: any;
  onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
  setField: <K extends keyof WatchDraft>(key: K, value: WatchDraft[K]) => void;
  patchForm: (patch: Partial<WatchDraft>) => void;
}

const fieldClass =
  'w-full border border-gray-200 rounded px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-ariwatch-black disabled:bg-gray-50';
const labelClass = 'block text-xs font-bold text-ariwatch-black mb-1.5';

export function BasicsSection({ draft, lang, dict, onChange, setField }: SectionCommonProps) {
  const isFa = lang === 'fa';
  const locale = isFa ? 'fa-IR' : 'en-US';
  const categories = [
    {
      id: 'original',
      title: isFa ? 'اصل (Original)' : 'Original',
      hint: isFa ? 'نمایش به عنوان ساعت اورجینال با امکان خرید مستقیم' : 'Listed as authentic original with direct checkout',
    },
    {
      id: 'highcopy',
      title: isFa ? 'های‌کپی (High Copy)' : 'High copy',
      hint: isFa ? 'نمایش در بخش های‌کپی با برچسب شفافیت دسته‌بندی' : 'Listed under High Copy with transparent category badge',
    },
    {
      id: 'custom',
      title: isFa ? 'سفارش اختصاصی (Custom)' : 'Custom order',
      hint: isFa ? 'دکمه «درخواست این مدل» به جای افزودن به سبد خرید' : 'Shows “Request this model” CTA instead of Add to Cart',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="watch-name" className={labelClass}>
          {dict.admin.name} <span className="text-ariwatch-red">*</span>
        </label>
        <input
          id="watch-name"
          maxLength={255}
          type="text"
          name="name"
          value={draft.name}
          onChange={onChange}
          placeholder={isFa ? 'مثلاً رولکس دیت‌جاست ۴۱ صفحه آبی' : 'e.g. Rolex Datejust 41 Blue Dial'}
          className={fieldClass}
        />
      </div>

      <div>
        <span className={labelClass}>{dict.admin.category}</span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {categories.map((cat) => {
            const selected = draft.category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setField('category', cat.id)}
                className={`text-start border rounded-lg p-3.5 transition ${
                  selected
                    ? 'border-ariwatch-black bg-gray-50 ring-1 ring-ariwatch-black'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <p className="text-xs font-bold text-ariwatch-black">{cat.title}</p>
                <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">{cat.hint}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <span className={labelClass}>{isFa ? 'وضعیت انتشار در سایت' : 'Storefront visibility'}</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setField('status', 'published')}
            className={`text-start border rounded-lg p-3.5 transition ${
              draft.status === 'published'
                ? 'border-emerald-700 bg-emerald-50/60 ring-1 ring-emerald-700'
                : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <p className="text-xs font-bold text-ariwatch-black">
              {isFa ? 'منتشرشده (نمایش به مشتریان)' : 'Published (visible to customers)'}
            </p>
            <p className="text-[11px] text-gray-500 mt-1">
              {isFa ? 'نیازمند نام، تصویر، قیمت پایه و توضیحات است.' : 'Requires name, image, price, and description.'}
            </p>
          </button>
          <button
            type="button"
            onClick={() => setField('status', 'draft')}
            className={`text-start border rounded-lg p-3.5 transition ${
              draft.status === 'draft'
                ? 'border-amber-600 bg-amber-50/70 ring-1 ring-amber-600'
                : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <p className="text-xs font-bold text-ariwatch-black">
              {isFa ? 'پیش‌نویس (مخفی از فروشگاه)' : 'Draft (hidden from store)'}
            </p>
            <p className="text-[11px] text-gray-500 mt-1">
              {isFa ? 'برای تکمیل تدریجی؛ قیمت و تصویر در این حالت اختیاری است.' : 'Work in progress; price and image are optional.'}
            </p>
          </button>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="watch-description" className="text-xs font-bold text-ariwatch-black">
            {isFa ? 'توضیحات محصول' : 'Description'} <span className="text-ariwatch-red">*</span>
          </label>
          <span className="text-[11px] text-gray-400">
            {draft.description.trim().length.toLocaleString(locale)} / ۵۰۰۰
          </span>
        </div>
        <textarea
          id="watch-description"
          maxLength={5000}
          rows={4}
          name="description"
          value={draft.description}
          onChange={onChange}
          placeholder={
            isFa
              ? 'توضیح درباره طراحی، متریال بدنه، موتور و حس کلی ساعت برای مشتری…'
              : 'Describe the design, case material, movement, and highlights for customers…'
          }
          className={`${fieldClass} resize-y`}
        />
      </div>

      <div>
        <label htmlFor="watch-features" className={labelClass}>
          {isFa ? 'ویژگی‌های کلیدی (نمایش در صفحه محصول و مقایسه)' : 'Key features (shown on PDP & comparison)'}
        </label>
        <textarea
          id="watch-features"
          rows={3}
          maxLength={5000}
          name="features"
          value={draft.features}
          onChange={onChange}
          placeholder={
            isFa
              ? 'مثال: قطر قاب ۴۱ میلی‌متر · شیشه یاقوت کبود · ضدآب تا ۱۰۰ متر · موتور اتوماتیک'
              : 'e.g. 41mm case · Sapphire crystal · 100m water resistance · Automatic movement'
          }
          className={`${fieldClass} resize-y`}
        />
      </div>
    </div>
  );
}

export function MediaSection({ draft, lang, onChange, setField }: SectionCommonProps) {
  const isFa = lang === 'fa';
  const [imageBroken, setImageBroken] = useState(false);
  const validFormat = isValidImageReference(draft.imageUrl);
  const previewSrc = validFormat ? localMediaUrl(draft.imageUrl.trim()) : '';

  useEffect(() => {
    setImageBroken(false);
  }, [draft.imageUrl]);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label htmlFor="watch-image" className="text-xs font-bold text-ariwatch-black">
            {isFa ? 'آدرس تصویر اصلی محصول' : 'Primary product image URL'}
            {draft.status === 'published' && <span className="text-ariwatch-red"> *</span>}
          </label>
          {draft.imageUrl && (
            <button
              type="button"
              onClick={() => setField('imageUrl', '')}
              className="text-xs text-gray-500 hover:text-ariwatch-red"
            >
              {isFa ? 'پاک کردن' : 'Clear'}
            </button>
          )}
        </div>
        <input
          id="watch-image"
          maxLength={2048}
          type="text"
          name="imageUrl"
          value={draft.imageUrl}
          onChange={onChange}
          placeholder={
            draft.status === 'draft'
              ? isFa
                ? 'اختیاری برای پیش‌نویس'
                : 'Optional for draft'
              : '/resourses/hero-santos.png یا https://...'
          }
          dir="ltr"
          aria-describedby="watch-image-help"
          className={fieldClass}
        />
        <p id="watch-image-help" className="text-xs text-gray-500 mt-2 leading-relaxed">
          {isFa
            ? 'لینک مستقیم تصویر با http/https یا مسیر فایل محلی داخل سایت (مانند /resourses/watch.jpg) وارد کنید.'
            : 'Enter a direct http(s) image link or a local asset path (such as /resourses/watch.jpg).'}
        </p>
      </div>

      <div className="border border-gray-200 rounded-lg p-4 bg-gray-50/70">
        <p className="text-xs font-bold text-gray-700 mb-3">
          {isFa ? 'بررسی سریع تصویر (نسبت ۴:۵ فروشگاه)' : 'Image check (4:5 storefront frame)'}
        </p>
        <div className="max-w-[260px] mx-auto aspect-[4/5] bg-white border border-gray-200 rounded overflow-hidden flex items-center justify-center">
          {!draft.imageUrl.trim() ? (
            <p className="text-xs text-gray-400 text-center px-4">
              {isFa ? 'هنوز آدرس تصویری وارد نشده است' : 'No image URL entered yet'}
            </p>
          ) : !validFormat ? (
            <p className="text-xs text-red-700 text-center px-4">
              {isFa ? 'فرمت آدرس تصویر معتبر نیست' : 'Invalid image path or URL format'}
            </p>
          ) : imageBroken ? (
            <p className="text-xs text-red-700 text-center px-4">
              {isFa ? 'تصویر از این آدرس بارگذاری نشد' : 'Could not load image from this URL'}
            </p>
          ) : (
            <img
              src={previewSrc}
              alt={draft.name || 'Watch preview'}
              onError={() => setImageBroken(true)}
              className="w-full h-full object-cover"
            />
          )}
        </div>
      </div>
    </div>
  );
}

export function PricingSection({ draft, lang, dict, onChange, patchForm }: SectionCommonProps) {
  const isFa = lang === 'fa';
  const locale = isFa ? 'fa-IR' : 'en-US';
  const [offerExpanded, setOfferExpanded] = useState(
    Boolean(draft.salePrice || draft.saleStartsAt || draft.saleEndsAt),
  );

  useEffect(() => {
    if (draft.salePrice || draft.saleStartsAt || draft.saleEndsAt) {
      setOfferExpanded(true);
    }
  }, [draft.salePrice, draft.saleStartsAt, draft.saleEndsAt]);

  const regularNum = Number(draft.price);
  const validRegular = Number.isSafeInteger(regularNum) && regularNum > 0;
  const saleNum = Number(draft.salePrice);
  const validSale = Number.isSafeInteger(saleNum) && saleNum > 0;
  const discountPct =
    validRegular && validSale && saleNum < regularNum
      ? Math.round(((regularNum - saleNum) / regularNum) * 100)
      : null;

  const startMs = draft.saleStartsAt ? Date.parse(draft.saleStartsAt) : Number.NaN;
  const endMs = draft.saleEndsAt ? Date.parse(draft.saleEndsAt) : Number.NaN;
  const now = Date.now();
  let offerBadge: { label: string; cls: string } | null = null;
  if (offerExpanded && (draft.salePrice || draft.saleStartsAt || draft.saleEndsAt)) {
    if (!validSale || !validRegular || saleNum >= regularNum || !Number.isFinite(startMs) || !Number.isFinite(endMs) || startMs >= endMs) {
      offerBadge = {
        label: isFa ? 'نیازمند تکمیل یا اصلاح تاریخ/قیمت' : 'Incomplete or invalid offer',
        cls: 'bg-red-50 text-red-700 border-red-200',
      };
    } else if (endMs <= now) {
      offerBadge = {
        label: isFa ? 'منقضی‌شده' : 'Expired',
        cls: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    } else if (startMs > now) {
      offerBadge = {
        label: isFa ? 'زمان‌بندی‌شده برای آینده' : 'Scheduled',
        cls: 'bg-blue-50 text-blue-700 border-blue-200',
      };
    } else {
      offerBadge = {
        label: isFa ? 'در حال اجرا (فعال)' : 'Active now',
        cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    }
  }

  const clearTimedOffer = () => {
    patchForm({ salePrice: '', saleStartsAt: '', saleEndsAt: '' });
    setOfferExpanded(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="watch-price" className={labelClass}>
          {dict.admin.price} ({isFa ? 'تومان' : 'toman'})
          {draft.status === 'published' && <span className="text-ariwatch-red"> *</span>}
        </label>
        <input
          id="watch-price"
          type="number"
          min={1}
          max={1000000000000}
          step={1}
          name="price"
          value={draft.price}
          onChange={onChange}
          placeholder={draft.status === 'draft' ? (isFa ? 'اختیاری برای پیش‌نویس' : 'Optional for draft') : undefined}
          dir="ltr"
          className={fieldClass}
        />
        <p className="text-xs text-gray-500 mt-1.5">
          {validRegular
            ? `${isFa ? 'نمایش به مشتری:' : 'Customer display:'} ${formatPrice(regularNum, lang)}`
            : isFa
              ? 'قیمت پایه محصول را به تومان وارد کنید.'
              : 'Enter the base product price in toman.'}
        </p>
      </div>

      <div className="border border-gray-200 rounded-lg p-4 space-y-4 bg-gray-50/50">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-ariwatch-black">
              {isFa ? 'فروش ویژه زمان‌دار' : 'Timed sale offer'}
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              {isFa
                ? 'در صورت فعال بودن، محصول در بخش «پیشنهادهای محدود» صفحه اصلی نمایش داده می‌شود.'
                : 'When active, this watch appears in the homepage “Limited offers” section.'}
            </p>
          </div>
          {offerExpanded ? (
            <button
              type="button"
              onClick={clearTimedOffer}
              className="text-xs text-red-700 border border-red-200 bg-red-50 rounded px-3 py-1.5 hover:bg-red-100 transition"
            >
              {isFa ? 'حذف تخفیف زمان‌دار' : 'Remove offer'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setOfferExpanded(true)}
              className="text-xs font-bold text-ariwatch-black border border-ariwatch-black rounded px-3 py-1.5 hover:bg-ariwatch-black hover:text-white transition"
            >
              {isFa ? '+ افزودن فروش ویژه' : '+ Add timed offer'}
            </button>
          )}
        </div>

        {offerExpanded && (
          <div className="space-y-4 pt-2 border-t border-gray-200">
            {offerBadge && (
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-block px-2.5 py-1 rounded text-xs font-medium border ${offerBadge.cls}`}>
                  {offerBadge.label}
                </span>
                {discountPct !== null && (
                  <span className="inline-block px-2.5 py-1 rounded text-xs font-bold bg-ariwatch-red text-white">
                    {discountPct.toLocaleString(locale)}% {isFa ? 'تخفیف' : 'OFF'}
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="watch-sale-price" className="block text-xs font-medium text-gray-700 mb-1.5">
                  {isFa ? 'قیمت ویژه (تومان)' : 'Sale price (toman)'}
                </label>
                <input
                  id="watch-sale-price"
                  name="salePrice"
                  type="number"
                  min={1}
                  step={1}
                  dir="ltr"
                  value={draft.salePrice}
                  onChange={onChange}
                  className={fieldClass}
                />
                {validSale && (
                  <p className="text-[11px] text-gray-500 mt-1">{formatPrice(saleNum, lang)}</p>
                )}
              </div>
              <div>
                <label htmlFor="watch-sale-start" className="block text-xs font-medium text-gray-700 mb-1.5">
                  {isFa ? 'شروع (زمان محلی)' : 'Starts (local time)'}
                </label>
                <input
                  id="watch-sale-start"
                  type="datetime-local"
                  name="saleStartsAt"
                  dir="ltr"
                  value={draft.saleStartsAt}
                  onChange={onChange}
                  className={fieldClass}
                />
              </div>
              <div>
                <label htmlFor="watch-sale-end" className="block text-xs font-medium text-gray-700 mb-1.5">
                  {isFa ? 'پایان (زمان محلی)' : 'Ends (local time)'}
                </label>
                <input
                  id="watch-sale-end"
                  type="datetime-local"
                  name="saleEndsAt"
                  dir="ltr"
                  value={draft.saleEndsAt}
                  onChange={onChange}
                  className={fieldClass}
                />
              </div>
            </div>

            <p className="text-xs text-gray-500">
              {isFa
                ? 'درصد تخفیف به طور خودکار روی تمام مدل‌ها و رنگ‌های این محصول نیز اعمال می‌شود.'
                : 'The same discount percentage automatically applies to all variants of this watch.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function InventorySection({
  draft,
  lang,
  onChange,
  setVariants,
}: SectionCommonProps & { setVariants: (variants: VariantDraft[]) => void }) {
  const isFa = lang === 'fa';
  const locale = isFa ? 'fa-IR' : 'en-US';
  const totalVariantStock = (draft.variants || []).reduce(
    (sum, item) => sum + (Number.isFinite(Number(item.stockQuantity)) ? Math.max(0, Number(item.stockQuantity)) : 0),
    0,
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="watch-sku" className={labelClass}>
            {isFa ? 'کد محصول (SKU)' : 'Base SKU'}
          </label>
          <input
            id="watch-sku"
            name="sku"
            dir="ltr"
            maxLength={100}
            value={draft.sku}
            onChange={onChange}
            placeholder="ARW-RLX-01"
            className={fieldClass}
          />
        </div>

        <div>
          <label htmlFor="watch-stock" className={labelClass}>
            {isFa ? 'موجودی محصول بدون مدل' : 'Base stock (without variants)'}
          </label>
          <input
            id="watch-stock"
            name="stockQuantity"
            dir="ltr"
            type="number"
            min={0}
            max={1000000}
            step={1}
            value={draft.stockQuantity}
            onChange={onChange}
            className={fieldClass}
          />
        </div>
      </div>

      {draft.variants.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-900">
          {isFa
            ? `این محصول دارای ${draft.variants.length.toLocaleString(locale)} مدل است؛ مجموع موجودی نمایشی در سایت (${totalVariantStock.toLocaleString(locale)} عدد) از جمع موجودی مدل‌ها محاسبه می‌شود.`
            : `This product has ${draft.variants.length} variants; storefront stock (${totalVariantStock.toLocaleString(locale)}) is summed from variant quantities.`}
        </div>
      )}

      <div className="pt-2 border-t border-gray-200">
        <VariantEditor variants={draft.variants} onChange={setVariants} lang={lang} />
      </div>
    </div>
  );
}

export function SeoSection({ draft, lang, onChange }: SectionCommonProps) {
  const isFa = lang === 'fa';
  const locale = isFa ? 'fa-IR' : 'en-US';
  const fallbackTitle = draft.name ? `${draft.name} | Ariwatch` : 'Ariwatch';

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="watch-meta-title" className="text-xs font-bold text-ariwatch-black">
            {isFa ? 'عنوان سئو (Meta Title)' : 'SEO Meta Title'}
          </label>
          <span className="text-[11px] text-gray-500">
            {draft.metaTitle.trim().length.toLocaleString(locale)} / ۱۶۰
          </span>
        </div>
        <input
          id="watch-meta-title"
          name="metaTitle"
          maxLength={160}
          value={draft.metaTitle}
          onChange={onChange}
          placeholder={fallbackTitle}
          className={fieldClass}
        />
        <p className="text-xs text-gray-500 mt-1.5">
          {isFa
            ? 'در صورت خالی بودن، به صورت خودکار «نام محصول | Ariwatch» استفاده می‌شود. طول مناسب: ۵۰ تا ۶۰ کاراکتر.'
            : 'If blank, “Product name | Ariwatch” is used. Recommended length: 50–60 characters.'}
        </p>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="watch-meta-desc" className="text-xs font-bold text-ariwatch-black">
            {isFa ? 'توضیحات سئو (Meta Description)' : 'SEO Meta Description'}
          </label>
          <span className="text-[11px] text-gray-500">
            {draft.metaDescription.trim().length.toLocaleString(locale)} / ۳۲۰
          </span>
        </div>
        <textarea
          id="watch-meta-desc"
          rows={3}
          name="metaDescription"
          maxLength={320}
          value={draft.metaDescription}
          onChange={onChange}
          placeholder={draft.description.slice(0, 150) || (isFa ? 'خلاصه جذاب برای نتایج جستجوی گوگل…' : 'Concise summary for Google search results…')}
          className={`${fieldClass} resize-y`}
        />
        <p className="text-xs text-gray-500 mt-1.5">
          {isFa
            ? 'برای نتیجه بهتر در گوگل و پیش‌نمایش اشتراک‌گذاری، ۱۲۰ تا ۱۶۰ کاراکتر توصیه می‌شود.'
            : 'Recommended 120–160 characters for Google snippets and link previews.'}
        </p>
      </div>
    </div>
  );
}
