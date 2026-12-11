"use client";

import { VariantDraft } from './watchFormModel';
import { formatPrice } from '../../services/format';

export function VariantEditor({
  variants,
  onChange,
  lang,
}: {
  variants: VariantDraft[];
  onChange: (variants: VariantDraft[]) => void;
  lang: string;
}) {
  const fa = lang === 'fa';
  const locale = fa ? 'fa-IR' : 'en-US';
  const inputClass =
    'block w-full border border-gray-200 rounded px-3 py-2 mt-1.5 text-sm bg-white focus:outline-none focus:border-ariwatch-black';

  const update = (id: string, key: keyof VariantDraft, value: string) =>
    onChange(variants.map((item) => (item.id === id ? { ...item, [key]: value } : item)));

  const addVariant = () => {
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    onChange([
      ...variants,
      { id, sku: '', label: '', color: '', price: '', stockQuantity: 0 },
    ]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-ariwatch-black">
            {fa ? 'مدل‌ها و رنگ‌ها (با موجودی و قیمت مستقل)' : 'Models & colors (independent stock & price)'}
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            {fa
              ? 'اگر ساعت در رنگ‌بندی یا سایزهای مختلف عرضه می‌شود، هر کدام را جداگانه اضافه کنید.'
              : 'Add variants if this timepiece is offered in multiple dial colors or sizes.'}
          </p>
        </div>
        <button
          type="button"
          disabled={variants.length >= 30}
          onClick={addVariant}
          className="border border-ariwatch-black text-ariwatch-black rounded px-3.5 py-2 text-xs font-bold hover:bg-ariwatch-black hover:text-white transition disabled:opacity-40"
        >
          {fa ? '+ افزودن مدل یا رنگ' : '+ Add variant'}
        </button>
      </div>

      {variants.length === 0 ? (
        <div className="border border-dashed border-gray-200 rounded-lg p-5 text-center text-xs text-gray-500 bg-gray-50/50">
          {fa
            ? 'هنوز مدل یا رنگی تعریف نشده است. در این حالت، قیمت و موجودی پایه محصول به مشتریان نمایش داده می‌شود.'
            : 'No variants defined yet. Customers will see the base product price and stock.'}
        </div>
      ) : (
        <div className="space-y-3">
          {variants.map((item, index) => {
            const numericPrice = Number(item.price);
            const numericStock = Number(item.stockQuantity);
            const hasValidPrice = Number.isSafeInteger(numericPrice) && numericPrice > 0;
            const hasStock = Number.isInteger(numericStock) && numericStock > 0;

            return (
              <div
                key={item.id}
                className="border border-gray-200 rounded-lg p-4 bg-gray-50/60 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-200/80">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-ariwatch-black text-white text-[11px] font-bold">
                      {(index + 1).toLocaleString(locale)}
                    </span>
                    <span className="font-bold text-ariwatch-black">
                      {item.label || (fa ? 'مدل بدون نام' : 'Untitled variant')}
                      {item.color ? ` / ${item.color}` : ''}
                    </span>
                    <span
                      className={`inline-block w-2 h-2 rounded-full ${
                        hasStock ? 'bg-emerald-600' : 'bg-red-500'
                      }`}
                      title={hasStock ? (fa ? 'موجود' : 'In stock') : (fa ? 'ناموجود' : 'Out of stock')}
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    {hasValidPrice && (
                      <span className="text-xs font-medium text-gray-600">
                        {formatPrice(numericPrice, lang)}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          !item.label ||
                          window.confirm(fa ? 'این مدل حذف شود؟' : 'Remove this variant?')
                        ) {
                          onChange(variants.filter((variant) => variant.id !== item.id));
                        }
                      }}
                      className="text-xs text-red-700 hover:underline"
                    >
                      {fa ? 'حذف' : 'Remove'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <label className="text-xs font-medium text-gray-700">
                    {fa ? 'نام مدل' : 'Model label'}
                    <input
                      required
                      aria-label={`${fa ? 'نام مدل' : 'Model label'} ${index + 1}`}
                      maxLength={150}
                      value={item.label || ''}
                      placeholder={fa ? 'مثلاً ۴۱ میلی‌متر' : 'e.g. 41mm'}
                      onChange={(event) => update(item.id, 'label', event.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="text-xs font-medium text-gray-700">
                    {fa ? 'رنگ (اختیاری)' : 'Color (optional)'}
                    <input
                      aria-label={`${fa ? 'رنگ' : 'Color'} ${index + 1}`}
                      maxLength={100}
                      value={item.color || ''}
                      placeholder={fa ? 'مثلاً مشکی / طلایی' : 'e.g. Black / Gold'}
                      onChange={(event) => update(item.id, 'color', event.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="text-xs font-medium text-gray-700">
                    SKU
                    <input
                      required
                      dir="ltr"
                      aria-label={`SKU ${index + 1}`}
                      maxLength={100}
                      value={item.sku || ''}
                      placeholder="ARW-BLK-41"
                      onChange={(event) => update(item.id, 'sku', event.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="text-xs font-medium text-gray-700">
                    {fa ? 'قیمت (تومان)' : 'Price (toman)'}
                    <input
                      required
                      dir="ltr"
                      type="number"
                      min={1}
                      max={1000000000000}
                      step={1}
                      value={item.price}
                      onChange={(event) => update(item.id, 'price', event.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="text-xs font-medium text-gray-700">
                    {fa ? 'موجودی' : 'Stock'}
                    <input
                      required
                      dir="ltr"
                      type="number"
                      min={0}
                      max={1000000}
                      step={1}
                      value={item.stockQuantity}
                      onChange={(event) => update(item.id, 'stockQuantity', event.target.value)}
                      className={inputClass}
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
