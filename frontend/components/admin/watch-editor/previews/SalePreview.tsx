"use client";

import { Watch } from '../../../../types';
import { formatPrice } from '../../../../services/format';
import { displayPrice, saleActive } from '../../../../services/catalog/pricing';
import { WatchEditorSection } from '../../../../services/catalog/productHealth';
import { categoryBadgeLabel, PreviewImage } from './PreviewShared';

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
