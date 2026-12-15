"use client";

import { useEffect, useState } from 'react';
import { Watch } from '../../../../types';
import { formatPrice } from '../../../../services/format';
import { selectedPrice } from '../../../../services/catalog/pricing';
import { PreviewImage } from './PreviewShared';

export function BlogEmbedPreview({
  watch,
  lang,
  isFa,
  previewNow,
}: {
  watch: Watch;
  lang: string;
  isFa: boolean;
  previewNow: number;
}) {
  const variants = watch.variants || [];
  const [variantId, setVariantId] = useState(variants[0]?.id || '');

  useEffect(() => {
    if (!variants.length) setVariantId('');
    else if (!variants.some((v) => v.id === variantId)) setVariantId(variants[0].id);
  }, [variants, variantId]);

  const variant = variants.find((item) => item.id === variantId);
  const stock = variants.length ? variant?.stockQuantity ?? 0 : watch.stockQuantity ?? 0;
  const pricing = selectedPrice(watch, variant?.id, previewNow);
  const custom = watch.category === 'custom';
  const locale = isFa ? 'fa-IR' : 'en-US';
  const displayName = watch.name || (isFa ? 'نام ساعت شما' : 'Your watch name');

  return (
    <div className="space-y-2.5">
      <p className="text-[11px] text-gray-500">
        {isFa
          ? 'نحوه نمایش محصول هنگام معرفی داخل مقالات مجله'
          : 'How this watch renders when embedded inside blog articles'}
      </p>

      <aside className="border border-gray-200 bg-white p-4 flex flex-col sm:flex-row gap-4 items-center rounded">
        <div className="w-28 h-28 bg-gray-50 border border-gray-100 shrink-0 overflow-hidden flex items-center justify-center">
          <PreviewImage
            imageUrl={watch.imageUrl}
            alt={displayName}
            isFa={isFa}
            className="w-full h-full object-contain bg-white"
          />
        </div>

        <div className="flex-1 w-full min-w-0">
          <p className="text-[11px] text-gray-500 mb-1">
            {isFa ? 'محصول معرفی‌شده' : 'Featured product'}
          </p>
          <h4 className="font-serif text-base text-ariwatch-black mb-1.5 truncate">{displayName}</h4>
          <p className="text-xs font-bold text-ariwatch-black mb-1">
            {formatPrice(pricing.price, lang)}
          </p>
          {pricing.onSale && (
            <del className="block text-[11px] text-gray-500 mb-2">
              {formatPrice(pricing.originalPrice, lang)}
            </del>
          )}

          {variants.length > 0 && (
            <div className="mb-3">
              <label htmlFor="blog-preview-variant" className="block text-[11px] text-gray-600 mb-1">
                {isFa ? 'مدل و رنگ' : 'Model & color'}
              </label>
              <select
                id="blog-preview-variant"
                value={variantId}
                onChange={(e) => setVariantId(e.target.value)}
                className="w-full border border-gray-300 px-2.5 py-1.5 bg-white text-xs"
              >
                {variants.map((item, idx) => (
                  <option key={item.id} value={item.id}>
                    {item.label || `${isFa ? 'مدل' : 'Variant'} ${idx + 1}`}
                    {item.color ? ` / ${item.color}` : ''}
                    {item.stockQuantity < 1 ? (isFa ? ' — ناموجود' : ' — out of stock') : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {!custom && (
            <p className={`text-[11px] mb-3 ${stock > 0 ? 'text-green-700' : 'text-red-700'}`}>
              {stock > 0
                ? `${isFa ? 'موجود' : 'In stock'} (${stock.toLocaleString(locale)})`
                : isFa ? 'ناموجود' : 'Out of stock'}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`bg-ariwatch-black text-white px-4 py-2 text-xs ${
                !custom && stock < 1 ? 'opacity-40' : ''
              }`}
            >
              {custom
                ? isFa ? 'درخواست این مدل' : 'Request this model'
                : stock < 1
                  ? isFa ? 'ناموجود' : 'Out of stock'
                  : isFa ? 'افزودن به سبد' : 'Add to cart'}
            </span>
            <span className="text-xs text-ariwatch-red underline">
              {isFa ? 'مشاهده جزئیات ساعت' : 'View watch details'}
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
