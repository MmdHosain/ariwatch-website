"use client";
import { localMediaUrl } from '../../services/media';
import Link from 'next/link';
import { useEffect, useId, useState } from 'react';
import { Watch } from '../../types';
import { useCart } from '../../context/CartContext';
import { useSaleClock } from '../../hooks/useSaleClock';
import { cartLineId } from '../../services/catalog/cart';
import { requiresConciergeOrder, selectedPrice, watchAvailability } from '../../services/catalog/pricing';
import { initialVariantId } from '../../services/catalog/selection';
import { formatPrice } from '../../services/format';

export function BlogProduct({ watch, lang }: { watch: Watch; lang: string }) {
  const fa = lang === 'fa';
  const t = (en: string, faText: string) => (fa ? faText : en);
  const variants = watch.variants || [];
  const [variantId, setVariantId] = useState(() => initialVariantId(watch));
  const [added, setAdded] = useState(false);
  const selectId = useId();
  const { addToCart, cartItems, isHydrated } = useCart();
  const variant = variants.find(item => item.id === variantId);
  const stock = variants.length ? variant?.stockQuantity ?? 0 : watch.stockQuantity ?? 20;
  const pricing = selectedPrice(watch, variant?.id, useSaleClock(watch));
  const quantity = cartItems.find(item => item.lineId === cartLineId(watch.id, variant?.id))?.quantity || 0;
  const limitReached = stock > 0 && quantity >= Math.min(10, stock);
  const custom = (watch.category || 'original') === 'custom';
  const conciergeOnly = requiresConciergeOrder(watch, pricing.price);
  const availability = watchAvailability(watch, stock, pricing.price);
  const productHref = `/${lang}/watches/${watch.id}${variant ? `?variant=${encodeURIComponent(variant.id)}` : ''}`;
  const conciergeHref = `/${lang}/concierge?model=${encodeURIComponent(watch.name)}`;
  const availabilityClass =
    availability === 'out_of_stock'
      ? 'text-red-700'
      : availability === 'inquiry'
        ? 'text-ariwatch-black font-medium'
        : availability === 'only_one_left'
          ? 'text-amber-700 font-medium'
          : 'text-green-700';
  const availabilityLabel =
    availability === 'out_of_stock'
      ? t('Out of stock', 'ناموجود')
      : availability === 'inquiry'
        ? t('Available upon inquiry', 'قابل سفارش با استعلام')
        : availability === 'only_one_left'
          ? t('Only 1 remaining', 'تنها ۱ عدد باقی‌مانده')
          : t('In stock', 'موجود');

  useEffect(() => {
    setVariantId(initialVariantId(watch));
    setAdded(false);
  }, [watch.id]);

  function add() {
    if (addToCart(watch, variant?.id)) setAdded(true);
  }

  return (
    <aside className="my-10 border border-gray-200 bg-gray-50 p-5 flex flex-col sm:flex-row gap-6 items-center">
      <Link href={productHref} className="shrink-0 bg-white border border-gray-100 p-2">
        <img src={localMediaUrl(watch.imageUrl)} alt={watch.name} className="w-32 h-32 object-contain bg-white" loading="lazy" />
      </Link>
      <div className="flex-1 w-full">
        <p className="text-xs text-gray-500 mb-2">{t('Featured timepiece', 'ساعت معرفی‌شده')}</p>
        <h3 className="font-serif text-xl mb-3 text-ariwatch-black">{watch.name}</h3>
        <p className="text-sm font-bold mb-2">{formatPrice(pricing.price, lang)}</p>
        {pricing.onSale && <del className="block text-xs text-gray-500 mb-3">{formatPrice(pricing.originalPrice, lang)}</del>}
        {variants.length > 0 && (
          <div className="mb-4">
            <label htmlFor={selectId} className="block text-sm mb-2">{t('Model & color', 'مدل و رنگ')}</label>
            <select id={selectId} value={variantId} onChange={event => { setVariantId(event.target.value); setAdded(false); }} className="w-full border border-gray-300 p-3 bg-white text-sm">
              {variants.map(item => (
                <option key={item.id} value={item.id}>
                  {item.label}{item.color ? ` / ${item.color}` : ''}{item.stockQuantity < 1 ? t(' — out of stock', ' — ناموجود') : ''}
                </option>
              ))}
            </select>
            {variant && <p className="mt-2 text-xs text-gray-500" dir="ltr">{variant.sku}</p>}
          </div>
        )}
        <p className={`text-xs mb-4 ${availabilityClass}`}>{availabilityLabel}</p>
        <div className="flex flex-wrap items-center gap-4">
          {custom ? (
            <Link href={conciergeHref} className="bg-ariwatch-black text-white px-5 py-3 text-sm">
              {t('Request this model', 'درخواست این مدل')}
            </Link>
          ) : stock < 1 ? (
            <button type="button" disabled className="bg-ariwatch-black text-white px-5 py-3 text-sm opacity-40">
              {t('Out of stock', 'ناموجود')}
            </button>
          ) : conciergeOnly ? (
            <Link href={conciergeHref} className="bg-ariwatch-black text-white px-5 py-3 text-sm">
              {t('Inquire & Order', 'استعلام موجودی و ثبت سفارش')}
            </Link>
          ) : (
            <button type="button" onClick={add} disabled={!isHydrated || limitReached} className="bg-ariwatch-black text-white px-5 py-3 text-sm disabled:opacity-40">
              {limitReached ? t('Quantity limit reached', 'حداکثر تعداد در سبد') : t('Add to cart', 'افزودن به سبد')}
            </button>
          )}
          <Link href={productHref} className="text-sm text-ariwatch-red underline">
            {t('View watch details', 'مشاهده جزئیات ساعت')}
          </Link>
        </div>
        {added && (
          <p role="status" className="mt-3 text-sm text-green-700">
            {t('Added to cart.', 'به سبد خرید اضافه شد.')}{' '}
            <Link href={`/${lang}/cart`} className="underline">{t('View cart', 'مشاهده سبد')}</Link>
          </p>
        )}
      </div>
    </aside>
  );
}
