"use client";

import { useEffect, useState } from 'react';
import { formatPrice } from '../../../services/format';
import { fieldClass, labelClass, SectionCommonProps, SectionHeader } from './sectionTypes';

export function PricingSection({
  draft,
  lang,
  dict,
  onChange,
  patchForm,
  status,
}: SectionCommonProps & { status?: 'ok' | 'warning' | 'error' }) {
  const isFa = lang === 'fa';
  const locale = isFa ? 'fa-IR' : 'en-US';
  const [offerExpanded, setOfferExpanded] = useState(
    Boolean(draft.salePrice || draft.saleStartsAt || draft.saleEndsAt),
  );

  useEffect(() => {
    if (draft.salePrice || draft.saleStartsAt || draft.saleEndsAt) setOfferExpanded(true);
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
      offerBadge = { label: isFa ? 'نیازمند تکمیل یا اصلاح تاریخ/قیمت' : 'Incomplete or invalid offer', cls: 'bg-red-50 text-red-700 border-red-200' };
    } else if (endMs <= now) {
      offerBadge = { label: isFa ? 'منقضی‌شده' : 'Expired', cls: 'bg-amber-50 text-amber-800 border-amber-200' };
    } else if (startMs > now) {
      offerBadge = { label: isFa ? 'زمان‌بندی‌شده برای آینده' : 'Scheduled', cls: 'bg-blue-50 text-blue-700 border-blue-200' };
    } else {
      offerBadge = { label: isFa ? 'در حال اجرا (فعال)' : 'Active now', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title={isFa ? 'قیمت‌گذاری و فروش ویژه' : 'Pricing & timed offers'}
        subtitle={isFa ? 'قیمت پایه محصول و زمان‌بندی کمپین پیشنهادهای محدود.' : 'Base retail price and optional scheduled sale campaign.'}
        status={status}
        isFa={isFa}
      />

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
            : isFa ? 'قیمت پایه محصول را به تومان وارد کنید.' : 'Enter the base product price in toman.'}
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
              onClick={() => {
                patchForm({ salePrice: '', saleStartsAt: '', saleEndsAt: '' });
                setOfferExpanded(false);
              }}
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
          <div className="space-y-4 pt-3 border-t border-gray-200">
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
                <input id="watch-sale-price" name="salePrice" type="number" min={1} step={1} dir="ltr" value={draft.salePrice} onChange={onChange} className={fieldClass} />
                {validSale && <p className="text-[11px] text-gray-500 mt-1">{formatPrice(saleNum, lang)}</p>}
              </div>
              <div>
                <label htmlFor="watch-sale-start" className="block text-xs font-medium text-gray-700 mb-1.5">
                  {isFa ? 'شروع (زمان محلی)' : 'Starts (local time)'}
                </label>
                <input id="watch-sale-start" type="datetime-local" name="saleStartsAt" dir="ltr" value={draft.saleStartsAt} onChange={onChange} className={fieldClass} />
              </div>
              <div>
                <label htmlFor="watch-sale-end" className="block text-xs font-medium text-gray-700 mb-1.5">
                  {isFa ? 'پایان (زمان محلی)' : 'Ends (local time)'}
                </label>
                <input id="watch-sale-end" type="datetime-local" name="saleEndsAt" dir="ltr" value={draft.saleEndsAt} onChange={onChange} className={fieldClass} />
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
