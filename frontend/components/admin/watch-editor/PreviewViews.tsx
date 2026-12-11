"use client";

import { useEffect, useState } from 'react';
import { Watch } from '../../../types';
import { formatPrice } from '../../../services/format';
import { localMediaUrl } from '../../../services/media';
import { displayPrice, productStock, saleActive, selectedPrice } from '../../../services/catalog/pricing';
import { isValidImageReference, WatchEditorSection } from '../../../services/catalog/productHealth';

function categoryBadgeLabel(category: string, dict: any): string {
  if (category === 'highcopy') return dict?.plp?.filters?.highCopy || 'High copy';
  if (category === 'custom') return dict?.plp?.filters?.custom || 'Custom';
  return dict?.plp?.filters?.original || 'Original';
}

function PreviewImage({
  imageUrl,
  alt,
  isFa,
  className,
}: {
  imageUrl: string;
  alt: string;
  isFa: boolean;
  className: string;
}) {
  const [broken, setBroken] = useState(false);
  const valid = isValidImageReference(imageUrl);
  const src = valid ? localMediaUrl(imageUrl.trim()) : '';

  useEffect(() => {
    setBroken(false);
  }, [imageUrl]);

  if (!src || broken) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 text-xs px-4 text-center">
        <span>{isFa ? 'تصویر ساعت' : 'Watch image'}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setBroken(true)}
      className={className}
    />
  );
}

export function CardPreview({
  watch,
  lang,
  dict,
  isFa,
  previewNow,
}: {
  watch: Watch;
  lang: string;
  dict: any;
  isFa: boolean;
  previewNow: number;
}) {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const pricing = displayPrice(watch, previewNow);
  const badge = categoryBadgeLabel(watch.category || 'original', dict);
  const stock = productStock(watch);
  const displayName = watch.name || (isFa ? 'نام ساعت شما' : 'Your watch name');
  const displayDesc = watch.description || (isFa ? 'توضیح کوتاه محصول در این قسمت نمایش داده می‌شود.' : 'Short product description appears here.');

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-[11px] text-gray-500">
        <span>{isFa ? 'نمایش در لیست محصولات و صفحه اصلی' : 'Catalog grid & homepage card'}</span>
        <div className="inline-flex border border-gray-200 rounded overflow-hidden bg-white">
          <button
            type="button"
            onClick={() => setViewport('desktop')}
            className={`px-2.5 py-1 ${viewport === 'desktop' ? 'bg-ariwatch-black text-white' : 'text-gray-600'}`}
          >
            {isFa ? 'عادی' : 'Standard'}
          </button>
          <button
            type="button"
            onClick={() => setViewport('mobile')}
            className={`px-2.5 py-1 ${viewport === 'mobile' ? 'bg-ariwatch-black text-white' : 'text-gray-600'}`}
          >
            {isFa ? 'موبایل' : 'Mobile'}
          </button>
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded p-4 flex justify-center">
        <article
          className={`group border border-gray-100 pb-4 transition-all ${
            viewport === 'mobile' ? 'w-[220px]' : 'w-full max-w-[290px]'
          }`}
        >
          <div className="relative w-full aspect-[4/5] bg-[#f4f4f4] mb-4 overflow-hidden flex items-center justify-center border border-gray-100">
            <PreviewImage
              imageUrl={watch.imageUrl}
              alt={displayName}
              isFa={isFa}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out"
            />
            <span className="absolute top-3 start-3 text-[9px] font-bold bg-white border border-gray-200 px-2 py-1">
              {badge}
            </span>
            {pricing.onSale && (
              <span className="absolute bottom-3 start-3 bg-ariwatch-red text-white px-2.5 py-1 text-[11px]">
                {isFa ? 'پیشنهاد ویژه' : 'Limited offer'}
              </span>
            )}
          </div>
          <div className="text-center px-3">
            <h3 className="font-serif text-base md:text-lg mb-1.5 text-ariwatch-black">
              {displayName}
            </h3>
            <p className="text-xs text-gray-500 mb-2.5 line-clamp-1">{displayDesc}</p>
            <p className="text-sm font-bold text-ariwatch-black">
              {!!watch.variants?.length && (
                <span className="font-normal me-1">{isFa ? 'از' : 'From'}</span>
              )}
              {formatPrice(pricing.price, lang)}
            </p>
            {pricing.onSale && (
              <del className="text-xs text-gray-500">{formatPrice(pricing.originalPrice, lang)}</del>
            )}
            {watch.category !== 'custom' && stock < 1 && (
              <p className="mt-1.5 text-xs text-red-700">{isFa ? 'ناموجود' : 'Out of stock'}</p>
            )}
          </div>
          <div className="flex justify-center flex-wrap gap-2 mt-3 px-2 text-[11px]">
            <span className="border border-gray-200 text-gray-600 px-2.5 py-1.5">
              {isFa ? '♡ علاقه‌مندی' : '♡ Save'}
            </span>
            <span className="border border-gray-200 text-gray-600 px-2.5 py-1.5">
              {isFa ? 'مقایسه' : 'Compare'}
            </span>
          </div>
        </article>
      </div>
    </div>
  );
}

export function PdpPreview({
  watch,
  lang,
  dict,
  isFa,
  previewNow,
}: {
  watch: Watch;
  lang: string;
  dict: any;
  isFa: boolean;
  previewNow: number;
}) {
  const variants = watch.variants || [];
  const [selectedVariantId, setSelectedVariantId] = useState<string>(variants[0]?.id || '');

  useEffect(() => {
    if (!variants.length) {
      setSelectedVariantId('');
    } else if (!variants.some((v) => v.id === selectedVariantId)) {
      setSelectedVariantId(variants[0].id);
    }
  }, [variants, selectedVariantId]);

  const activeVariant = variants.find((item) => item.id === selectedVariantId);
  const stock = activeVariant?.stockQuantity ?? watch.stockQuantity;
  const pricing = selectedPrice(watch, activeVariant?.id || undefined, previewNow);
  const category = watch.category || 'original';
  const badge = categoryBadgeLabel(category, dict);
  const locale = isFa ? 'fa-IR' : 'en-US';
  const displayName = watch.name || (isFa ? 'نام ساعت شما' : 'Your watch name');

  return (
    <div className="bg-white border border-gray-200 rounded p-4 space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
        <div className="sm:col-span-6 aspect-[4/5] bg-ariwatch-cream border border-gray-100 overflow-hidden flex items-center justify-center">
          <PreviewImage
            imageUrl={watch.imageUrl}
            alt={displayName}
            isFa={isFa}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="sm:col-span-6 flex flex-col">
          <span className="text-[11px] font-bold mb-2 text-gray-600">{badge}</span>
          <h3 className="font-serif text-xl leading-snug mb-2 text-ariwatch-black">{displayName}</h3>
          <div className="mb-3">
            <p className="text-base font-bold text-ariwatch-black">{formatPrice(pricing.price, lang)}</p>
            {pricing.onSale && (
              <>
                <del className="text-gray-500 text-xs">{formatPrice(pricing.originalPrice, lang)}</del>
                {watch.saleEndsAt && (
                  <p className="mt-1 text-[11px] text-ariwatch-red">
                    {isFa ? 'پیشنهاد تا ' : 'Offer until '}
                    {new Date(watch.saleEndsAt).toLocaleString(locale, { timeZone: 'Asia/Tehran' })}
                  </p>
                )}
              </>
            )}
          </div>

          {variants.length > 0 && (
            <div className="mb-3">
              <label htmlFor="preview-variant-select" className="block text-xs font-bold mb-1">
                {isFa ? 'مدل و رنگ' : 'Model & color'}
              </label>
              <select
                id="preview-variant-select"
                value={selectedVariantId}
                onChange={(event) => setSelectedVariantId(event.target.value)}
                className="w-full border border-gray-300 px-2.5 py-1.5 text-xs bg-white"
              >
                {variants.map((item, idx) => (
                  <option key={item.id} value={item.id}>
                    {item.label || `${isFa ? 'مدل' : 'Variant'} ${idx + 1}`}
                    {item.color ? ` / ${item.color}` : ''}
                    {item.stockQuantity === 0 ? (isFa ? ' — ناموجود' : ' — out of stock') : ''}
                  </option>
                ))}
              </select>
              {activeVariant?.sku && (
                <p className="mt-1 text-[10px] text-gray-500 font-mono" dir="ltr">
                  {activeVariant.sku}
                </p>
              )}
            </div>
          )}

          <div className="bg-gray-50 border border-gray-100 p-3 space-y-2.5 mb-3">
            <p className="text-xs text-gray-600 leading-5 whitespace-pre-wrap line-clamp-3">
              {watch.description || (isFa ? 'توضیحات محصول اینجا نمایش داده می‌شود.' : 'Product description appears here.')}
            </p>
            {watch.features && (
              <p className="text-xs text-gray-700 leading-5 whitespace-pre-wrap line-clamp-2">
                {watch.features}
              </p>
            )}
            {category === 'custom' ? (
              <div className="bg-ariwatch-black text-white text-center py-2.5 text-xs">
                {dict?.pdp?.requestModel || (isFa ? 'درخواست این مدل' : 'Request this model')}
              </div>
            ) : (
              <div
                className={`w-full bg-ariwatch-black text-white text-center py-2.5 text-xs ${
                  stock < 1 ? 'opacity-40' : ''
                }`}
              >
                {dict?.pdp?.addToCart || (isFa ? 'افزودن به سبد خرید' : 'Add to cart')}
              </div>
            )}
          </div>

          <div className="flex justify-between border-b border-gray-200 py-2 text-xs">
            <span>{dict?.pdp?.availability || (isFa ? 'وضعیت موجودی' : 'Availability')}</span>
            <span className={category === 'custom' || stock > 0 ? 'text-green-700' : 'text-red-700'}>
              {category === 'custom'
                ? isFa ? 'سفارش اختصاصی' : 'Custom'
                : stock > 0
                  ? `${dict?.pdp?.inStock || (isFa ? 'موجود' : 'In Stock')} (${stock.toLocaleString(locale)})`
                  : isFa ? 'ناموجود' : 'Out of stock'}
            </span>
          </div>
          <div className="flex justify-between border-b border-gray-200 py-2 text-xs">
            <span>{dict?.pdp?.delivery || (isFa ? 'ارسال' : 'Delivery')}</span>
            <span>{dict?.pdp?.shippingTime || (isFa ? '۳ تا ۵ روز کاری' : '3–5 business days')}</span>
          </div>
        </div>
      </div>

      <div className="border-t border-gray-100 pt-3">
        <p className="font-serif text-sm mb-2">{isFa ? 'اطلاعات محصول' : 'Product details'}</p>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-gray-500 block">{isFa ? 'مدل' : 'Model'}</span>
            <span>{displayName}</span>
          </div>
          <div>
            <span className="text-gray-500 block">{isFa ? 'دسته‌بندی' : 'Collection'}</span>
            <span>{badge}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SalePreview({
  watch,
  lang,
  dict,
  isFa,
  previewNow,
  onJumpToSection,
}: {
  watch: Watch;
  lang: string;
  dict: any;
  isFa: boolean;
  previewNow: number;
  onJumpToSection: (section: WatchEditorSection) => void;
}) {
  const active = saleActive(watch, previewNow);
  const pricing = displayPrice(watch, previewNow);
  const hasAnySaleFields = Boolean(watch.salePrice || watch.saleStartsAt || watch.saleEndsAt);
  const startMs = watch.saleStartsAt ? Date.parse(watch.saleStartsAt) : Number.NaN;
  const endMs = watch.saleEndsAt ? Date.parse(watch.saleEndsAt) : Number.NaN;
  const isScheduled =
    hasAnySaleFields &&
    !active &&
    typeof watch.salePrice === 'number' &&
    typeof watch.price === 'number' &&
    watch.salePrice < watch.price &&
    Number.isFinite(startMs) &&
    Number.isFinite(endMs) &&
    startMs > previewNow &&
    startMs < endMs;

  return (
    <div className="space-y-3">
      {!active && (
        <div className="bg-amber-50 border border-amber-200 rounded p-3 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
          <span>
            {!hasAnySaleFields
              ? isFa
                ? 'فروش ویژه برای این محصول تنظیم نشده است و در بخش پیشنهادهای محدود صفحه اصلی ظاهر نمی‌شود.'
                : 'No timed offer is configured, so this watch will not appear in homepage Limited Offers.'
              : isScheduled
                ? isFa
                  ? 'این تخفیف برای آینده زمان‌بندی شده است. با کلید «شبیه‌سازی تخفیف» در بالا می‌توانید نمای فعال آن را ببینید.'
                  : 'This offer is scheduled for the future. Toggle “Simulate sale” above to preview it live.'
                : isFa
                  ? 'تخفیف این محصول منقضی یا ناقص است و در صفحه اصلی نمایش داده نمی‌شود.'
                  : 'This offer is expired or incomplete, so it is currently hidden from Limited Offers.'}
          </span>
          <button
            type="button"
            onClick={() => onJumpToSection('pricing')}
            className="font-bold underline shrink-0"
          >
            {isFa ? 'تنظیم در قیمت و تخفیف' : 'Edit in Pricing'}
          </button>
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded p-4 space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-2">
          <h4 className="font-serif text-base text-ariwatch-black">
            {isFa ? 'پیشنهادهای محدود' : 'Limited offers'}
          </h4>
          <span className="text-[11px] underline text-gray-500">
            {isFa ? 'همه ساعت‌ها' : 'All watches'}
          </span>
        </div>

        <div className="max-w-[260px] mx-auto border border-gray-100 pb-3">
          <div className="relative aspect-[4/5] bg-[#f4f4f4] mb-3 overflow-hidden flex items-center justify-center">
            <PreviewImage
              imageUrl={watch.imageUrl}
              alt={watch.name || 'Watch'}
              isFa={isFa}
              className="w-full h-full object-cover"
            />
            <span className="absolute top-2.5 start-2.5 text-[9px] font-bold bg-white border border-gray-200 px-2 py-0.5">
              {categoryBadgeLabel(watch.category || 'original', dict)}
            </span>
            {active && (
              <span className="absolute bottom-2.5 start-2.5 bg-ariwatch-red text-white px-2.5 py-0.5 text-[11px]">
                {isFa ? 'پیشنهاد ویژه' : 'Limited offer'}
              </span>
            )}
          </div>
          <div className="text-center px-3">
            <p className="font-serif text-base text-ariwatch-black">
              {watch.name || (isFa ? 'نام ساعت' : 'Watch name')}
            </p>
            <p className="text-sm font-bold mt-1">
              {!!watch.variants?.length && <span className="font-normal me-1">{isFa ? 'از' : 'From'}</span>}
              {formatPrice(pricing.price, lang)}
            </p>
            {pricing.onSale && (
              <del className="text-xs text-gray-500">{formatPrice(pricing.originalPrice, lang)}</del>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ComparePreview({
  watch,
  lang,
  dict,
  isFa,
  previewNow,
}: {
  watch: Watch;
  lang: string;
  dict: any;
  isFa: boolean;
  previewNow: number;
}) {
  const locale = isFa ? 'fa-IR' : 'en-US';
  const stock = productStock(watch);
  const minPrice = displayPrice(watch, previewNow).price;
  const badge = categoryBadgeLabel(watch.category || 'original', dict);

  return (
    <div className="bg-white border border-gray-200 rounded overflow-hidden">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            <th scope="col" className="p-3 text-start w-28 text-gray-500">
              {isFa ? 'ویژگی' : 'Attribute'}
            </th>
            <th scope="col" className="p-3 text-center">
              <div className="w-20 h-20 mx-auto mb-2 bg-gray-100 overflow-hidden flex items-center justify-center">
                <PreviewImage
                  imageUrl={watch.imageUrl}
                  alt={watch.name || 'Watch'}
                  isFa={isFa}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="underline font-bold text-ariwatch-black">
                {watch.name || (isFa ? 'نام ساعت' : 'Watch name')}
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-t border-gray-100">
            <th scope="row" className="p-3 text-start text-gray-600">{isFa ? 'قیمت از' : 'Price from'}</th>
            <td className="p-3 text-center font-medium">{formatPrice(minPrice, lang)}</td>
          </tr>
          <tr className="border-t border-gray-100">
            <th scope="row" className="p-3 text-start text-gray-600">{isFa ? 'نوع' : 'Category'}</th>
            <td className="p-3 text-center">{badge}</td>
          </tr>
          <tr className="border-t border-gray-100">
            <th scope="row" className="p-3 text-start text-gray-600">{isFa ? 'موجودی' : 'Stock'}</th>
            <td className="p-3 text-center">
              {watch.category === 'custom'
                ? isFa ? 'سفارش اختصاصی' : 'Custom'
                : stock.toLocaleString(locale)}
            </td>
          </tr>
          <tr className="border-t border-gray-100">
            <th scope="row" className="p-3 text-start text-gray-600">{isFa ? 'مدل و رنگ' : 'Models & colors'}</th>
            <td className="p-3 text-center">
              {watch.variants?.length ? (
                <div className="space-y-2">
                  {watch.variants.map((item, idx) => (
                    <div key={item.id} className="text-[11px]">
                      <span className="underline">
                        {[item.label || `${isFa ? 'مدل' : 'Variant'} ${idx + 1}`, item.color]
                          .filter(Boolean)
                          .join(' / ')}
                      </span>
                      <span className="block text-gray-500 mt-0.5">
                        {formatPrice(selectedPrice(watch, item.id, previewNow).price, lang)} ·{' '}
                        {item.stockQuantity > 0
                          ? `${isFa ? 'موجودی' : 'Stock'}: ${item.stockQuantity.toLocaleString(locale)}`
                          : isFa ? 'ناموجود' : 'Out of stock'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                '—'
              )}
            </td>
          </tr>
          <tr className="border-t border-gray-100">
            <th scope="row" className="p-3 text-start text-gray-600">{isFa ? 'ویژگی‌ها' : 'Features'}</th>
            <td className="p-3 text-center text-gray-600 whitespace-pre-wrap">
              {watch.features || watch.description || '—'}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function SeoPreview({
  watch,
  lang,
  isFa,
}: {
  watch: Watch;
  lang: string;
  isFa: boolean;
}) {
  const title =
    watch.metaTitle?.trim() ||
    (watch.name ? `${watch.name} | Ariwatch` : 'Ariwatch');
  const desc =
    watch.metaDescription?.trim() ||
    `${watch.name || 'Watch'}. ${watch.features || watch.description || ''}`.trim().slice(0, 160);
  const slugPath = `ariwatch.ir › ${lang} › watches › ${watch.id === 'preview-watch' ? 'new' : watch.id.slice(0, 8)}`;

  return (
    <div className="space-y-4">
      <div className="bg-white border border-gray-200 rounded p-4 space-y-1.5">
        <p className="text-[11px] text-gray-400 font-medium mb-2">
          {isFa ? 'پیش‌نمایش در نتایج جستجوی گوگل' : 'Google search result snippet'}
        </p>
        <p className="text-[11px] text-gray-600" dir="ltr">{slugPath}</p>
        <h4 className="text-base font-medium text-[#1a0dab] leading-snug line-clamp-1">{title}</h4>
        <p className="text-xs text-gray-600 leading-relaxed line-clamp-2">
          {desc || (isFa ? 'توضیحات متا یا معرفی محصول در اینجا نمایش داده می‌شود.' : 'Meta description appears here.')}
        </p>
      </div>

      <div className="bg-white border border-gray-200 rounded overflow-hidden">
        <p className="text-[11px] text-gray-400 font-medium px-4 pt-3 pb-2">
          {isFa ? 'پیش‌نمایش اشتراک‌گذاری لینک (تلگرام / واتساپ)' : 'Social & OpenGraph link card'}
        </p>
        <div className="border-t border-gray-100">
          <div className="aspect-[16/9] bg-gray-100 flex items-center justify-center overflow-hidden">
            <PreviewImage
              imageUrl={watch.imageUrl}
              alt={title}
              isFa={isFa}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-3.5 bg-gray-50 border-t border-gray-100">
            <p className="text-[10px] text-gray-500 uppercase" dir="ltr">ariwatch.ir</p>
            <p className="text-xs font-bold text-ariwatch-black mt-0.5 line-clamp-1">{title}</p>
            <p className="text-[11px] text-gray-600 mt-1 line-clamp-2">{desc}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
