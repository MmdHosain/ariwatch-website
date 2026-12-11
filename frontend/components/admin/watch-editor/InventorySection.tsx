"use client";

import { VariantEditor } from '../VariantEditor';
import { VariantDraft } from '../watchFormModel';
import { fieldClass, labelClass, SectionCommonProps, SectionHeader } from './sectionTypes';

export function InventorySection({
  draft,
  lang,
  onChange,
  setVariants,
  status,
}: SectionCommonProps & {
  setVariants: (variants: VariantDraft[]) => void;
  status?: 'ok' | 'warning' | 'error';
}) {
  const isFa = lang === 'fa';
  const locale = isFa ? 'fa-IR' : 'en-US';
  const totalVariantStock = (draft.variants || []).reduce(
    (sum, item) => sum + (Number.isFinite(Number(item.stockQuantity)) ? Math.max(0, Number(item.stockQuantity)) : 0),
    0,
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        title={isFa ? 'موجودی، کد کالا و مدل‌ها' : 'Inventory, SKU & variants'}
        subtitle={isFa ? 'مدیریت تعداد موجودی انبار و رنگ‌بندی یا سایزهای مختلف ساعت.' : 'Track stock levels, SKU codes, and dial/size variants.'}
        status={status}
        isFa={isFa}
      />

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
