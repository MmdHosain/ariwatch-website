"use client";

import { useEffect, useState } from 'react';
import { Watch } from '../../../../types';
import { formatPrice } from '../../../../services/format';
import { selectedPrice, requiresConciergeOrder, watchAvailability } from '../../../../services/catalog/pricing';
import { categoryBadgeLabel, PreviewImage } from './PreviewShared';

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
    if (!variants.length) setSelectedVariantId('');
    else if (!variants.some((v) => v.id === selectedVariantId)) setSelectedVariantId(variants[0].id);
  }, [variants, selectedVariantId]);

  const activeVariant = variants.find((item) => item.id === selectedVariantId);
  const stock = activeVariant?.stockQuantity ?? watch.stockQuantity;
  const pricing = selectedPrice(watch, activeVariant?.id || undefined, previewNow);
  const category = watch.category || 'original';
  const conciergeOnly = requiresConciergeOrder(watch, pricing.price);
  const availability = watchAvailability(watch, stock, pricing.price);
  const availabilityClass = availability === 'out_of_stock' ? 'text-red-700' : availability === 'inquiry' ? 'text-ariwatch-black font-medium' : availability === 'only_one_left' ? 'text-amber-700 font-medium' : 'text-green-700';
  const availabilityLabel = availability === 'out_of_stock' ? (isFa ? 'ناموجود' : 'Out of stock') : availability === 'inquiry' ? (dict?.pdp?.availableOnInquiry || (isFa ? 'قابل سفارش با استعلام' : 'Available upon inquiry')) : availability === 'only_one_left' ? (dict?.pdp?.onlyOneLeft || (isFa ? 'تنها ۱ عدد باقی‌مانده' : 'Only 1 remaining')) : (dict?.pdp?.inStock || (isFa ? 'موجود' : 'In Stock'));
  const deliveryLabel = category === 'original' ? (dict?.pdp?.shippingTimeOriginal || dict?.pdp?.shippingTime) : category === 'highcopy' ? (dict?.pdp?.shippingTimeHighCopy || dict?.pdp?.shippingTime) : (dict?.pdp?.shippingTimeCustom || dict?.pdp?.shippingTime);
  const badge = categoryBadgeLabel(category, dict);
  const locale = isFa ? 'fa-IR' : 'en-US';
  const displayName = watch.name || (isFa ? 'نام ساعت شما' : 'Your watch name');

  return (
    <div className="bg-white border border-gray-200 rounded p-4 space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
        <div className="sm:col-span-6 aspect-[4/5] bg-white p-4 border border-gray-100 overflow-hidden flex items-center justify-center">
          <PreviewImage imageUrl={watch.imageUrl} alt={displayName} isFa={isFa} className="w-full h-full object-contain" />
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
              <p className="text-xs text-gray-700 leading-5 whitespace-pre-wrap line-clamp-2">{watch.features}</p>
            )}
            {category === 'custom' ? (
              <div className="bg-ariwatch-black text-white text-center py-2.5 text-xs">
                {dict?.pdp?.requestModel || (isFa ? 'درخواست این مدل' : 'Request this model')}
              </div>
            ) : stock < 1 ? (
              <div className="w-full bg-ariwatch-black text-white text-center py-2.5 text-xs opacity-40">
                {dict?.pdp?.addToCart || (isFa ? 'افزودن به سبد خرید' : 'Add to cart')}
              </div>
            ) : conciergeOnly ? (
              <>
                <div className="bg-ariwatch-black text-white text-center py-2.5 text-xs">
                  {dict?.pdp?.inquireOrder || (isFa ? 'استعلام موجودی و ثبت سفارش' : 'INQUIRE & ORDER')}
                </div>
                {dict?.pdp?.conciergeHighValueNote && (
                  <p className="text-[11px] text-gray-500 leading-5">{dict.pdp.conciergeHighValueNote}</p>
                )}
              </>
            ) : (
              <div className="w-full bg-ariwatch-black text-white text-center py-2.5 text-xs">
                {dict?.pdp?.addToCart || (isFa ? 'افزودن به سبد خرید' : 'Add to cart')}
              </div>
            )}
          </div>

          <div className="flex justify-between border-b border-gray-200 py-2 text-xs">
            <span>{dict?.pdp?.availability || (isFa ? 'وضعیت موجودی' : 'Availability')}</span>
            <span className={availabilityClass}>{availabilityLabel}</span>
          </div>
          <div className="flex justify-between border-b border-gray-200 py-2 text-xs">
            <span>{dict?.pdp?.delivery || (isFa ? 'ارسال' : 'Delivery')}</span>
            <span>{deliveryLabel || (isFa ? 'هماهنگی زمان تحویل پس از ثبت سفارش (ارسال بیمه‌شده)' : 'Scheduled insured delivery after order confirmation')}</span>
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
