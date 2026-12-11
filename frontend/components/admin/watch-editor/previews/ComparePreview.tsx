"use client";

import { Watch } from '../../../../types';
import { formatPrice } from '../../../../services/format';
import { displayPrice, productStock, selectedPrice } from '../../../../services/catalog/pricing';
import { categoryBadgeLabel, PreviewImage } from './PreviewShared';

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
