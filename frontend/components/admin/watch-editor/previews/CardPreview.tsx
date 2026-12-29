"use client";

import { useState } from 'react';
import { Watch } from '../../../../types';
import { formatPrice } from '../../../../services/format';
import { displayPrice, productStock } from '../../../../services/catalog/pricing';
import { categoryBadgeLabel, PreviewImage } from './PreviewShared';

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
  const displayDesc =
    watch.description ||
    (isFa ? 'توضیح کوتاه محصول در این قسمت نمایش داده می‌شود.' : 'Short product description appears here.');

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
          <div className="relative w-full aspect-[4/5] bg-white p-3 mb-4 overflow-hidden flex items-center justify-center border border-gray-100">
            <PreviewImage
              imageUrl={watch.imageUrl}
              alt={displayName}
              isFa={isFa}
              className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500 ease-out"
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
            <h3 className="font-serif text-base md:text-lg mb-1.5 text-ariwatch-black">{displayName}</h3>
            <p className="text-xs text-gray-500 mb-2.5 line-clamp-1">{displayDesc}</p>
            <p className="text-sm font-bold text-ariwatch-black">
              {!!watch.variants?.length && <span className="font-normal me-1">{isFa ? 'از' : 'From'}</span>}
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
