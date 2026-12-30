"use client";
import Link from 'next/link';
import { useState } from 'react';
import { Watch } from '../../../types';
import { formatPrice } from '../../../services/format';
import { selectedPrice, requiresConciergeOrder, watchAvailability } from '../../../services/catalog/pricing';
import { initialVariantId } from '../../../services/catalog/selection';
import { useSaleClock } from '../../../hooks/useSaleClock';
import { useCart } from '../../../context/CartContext';
import { CollectionActions } from '../../collections/CollectionActions';
import { StockAlertButton } from '../StockAlertButton';
import { ProductConsultActions } from './ProductConsultActions';
import type { ProductConsultationConfig } from '../../../services/catalog/consultation';
export function ProductInfo({ lang, dict, watch, requestedVariantId, consultation, pageBaseUrl }: { lang: string; dict: any; isFa: boolean; watch: Watch; requestedVariantId?: string; consultation?: ProductConsultationConfig; pageBaseUrl?: string }) {
  const fa = lang === 'fa', category = watch.category || 'original', variants = watch.variants || [];
  const [variantId, setVariantId] = useState(initialVariantId(watch, requestedVariantId));
  const [added, setAdded] = useState(false);
  const { addToCart } = useCart();
  const variant = variants.find(item => item.id === variantId), stock = variant?.stockQuantity ?? watch.stockQuantity;
  const pricing = selectedPrice(watch, variantId || undefined, useSaleClock(watch));
  const conciergeOnly = requiresConciergeOrder(watch, pricing.price);
  const availability = watchAvailability(watch, stock, pricing.price);
  const conciergeHref = `/${lang}/concierge?model=${encodeURIComponent(watch.name)}`;
  const activeSku = variant?.sku || watch.sku;
  const variantLabel = variant ? `${variant.label}${variant.color ? ` / ${variant.color}` : ''}` : undefined;
  const activeUrl = pageBaseUrl ? `${pageBaseUrl}${variant ? `?variant=${encodeURIComponent(variant.id)}` : ''}` : '';
  const availabilityClass = availability === 'out_of_stock' ? 'text-red-700' : availability === 'inquiry' ? 'text-ariwatch-black font-medium' : availability === 'only_one_left' ? 'text-amber-700 font-medium' : 'text-green-700';
  const availabilityLabel = availability === 'out_of_stock' ? (fa ? 'ناموجود' : 'Out of stock') : availability === 'inquiry' ? (dict.pdp.availableOnInquiry || (fa ? 'قابل سفارش با استعلام' : 'Available upon inquiry')) : availability === 'only_one_left' ? (dict.pdp.onlyOneLeft || (fa ? 'تنها ۱ عدد باقی‌مانده' : 'Only 1 remaining')) : dict.pdp.inStock;
  return <div className="w-full lg:w-[45%] flex flex-col">
    <span className="text-xs font-bold mb-6">{category === 'original' ? dict.plp.filters.original : category === 'highcopy' ? dict.plp.filters.highCopy : dict.plp.filters.custom}</span>
    <h1 className="font-serif text-2xl sm:text-3xl md:text-5xl leading-tight mb-5">{watch.name}</h1>
    <div className="mb-7"><p className="text-2xl">{formatPrice(pricing.price, lang)}</p>{pricing.onSale && <><del className="text-gray-500 text-sm">{formatPrice(pricing.originalPrice, lang)}</del><p className="mt-2 text-xs text-ariwatch-red">{fa ? 'پیشنهاد تا ' : 'Offer until '}{new Date(watch.saleEndsAt!).toLocaleString(fa ? 'fa-IR' : 'en-US', { timeZone: 'Asia/Tehran' })}</p></>}</div>
    {!!variants.length && <div className="mb-6">
      <label htmlFor="product-variant" className="block text-sm font-bold mb-2">{fa ? 'مدل و رنگ' : 'Model & color'}</label>
      <select id="product-variant" value={variantId} onChange={event => { setVariantId(event.target.value); setAdded(false); }} className="w-full border border-gray-300 p-3 bg-white">
        {variants.map(item => <option key={item.id} value={item.id}>{item.label}{item.color ? ` / ${item.color}` : ''}{item.stockQuantity === 0 ? (fa ? ' — ناموجود' : ' — out of stock') : ''}</option>)}
      </select><p className="mt-2 text-xs text-gray-500" dir="ltr">{variant?.sku}</p>
    </div>}
    <div className="bg-gray-50 border border-gray-100 p-4 sm:p-6 mb-6">
      <p className="text-sm text-gray-600 leading-7 whitespace-pre-wrap mb-5">{watch.description}</p>
      {watch.features && <p className="text-sm leading-7 whitespace-pre-wrap mb-5">{watch.features}</p>}
      {category === 'custom' ? <Link href={conciergeHref} className="block bg-ariwatch-black text-white text-center p-4 text-sm">{dict.pdp.requestModel}</Link> :
        stock < 1 ? <><button type="button" disabled className="w-full bg-ariwatch-black text-white p-4 text-sm disabled:opacity-40">{dict.pdp.addToCart}</button>
          <StockAlertButton key={variantId || 'base'} watchId={watch.id} variantId={variantId || undefined} lang={lang} dict={dict} /></> :
        conciergeOnly ? <><Link href={conciergeHref} className="block bg-ariwatch-black text-white text-center p-4 text-sm">{dict.pdp.inquireOrder || (fa ? 'استعلام موجودی و ثبت سفارش' : 'INQUIRE & ORDER')}</Link>
          {dict.pdp.conciergeHighValueNote && <p className="mt-3 text-xs text-gray-500 leading-6">{dict.pdp.conciergeHighValueNote}</p>}</> :
        <button type="button" onClick={() => { if (addToCart(watch, variantId || undefined)) { setAdded(true); setTimeout(() => setAdded(false), 2000); } }} className="w-full bg-ariwatch-black text-white p-4 text-sm">{added ? (fa ? 'به سبد اضافه شد' : 'Added to cart') : dict.pdp.addToCart}</button>}
      <ProductConsultActions watchId={watch.id} watchName={watch.name} sku={activeSku} variantLabel={variantLabel} pageUrl={activeUrl} lang={lang} dict={dict} consultation={consultation} />
      <CollectionActions id={watch.id} lang={lang} />
    </div>
    <div className="flex flex-wrap justify-between gap-2 border-b border-gray-200 py-4 text-sm"><span>{dict.pdp.availability}</span><span className={availabilityClass}>{availabilityLabel}</span></div>
    <div className="flex flex-wrap justify-between gap-2 border-b border-gray-200 py-4 text-sm"><span>{dict.pdp.delivery}</span><span>{category === 'original' ? (dict.pdp.shippingTimeOriginal || dict.pdp.shippingTime) : category === 'highcopy' ? (dict.pdp.shippingTimeHighCopy || dict.pdp.shippingTime) : (dict.pdp.shippingTimeCustom || dict.pdp.shippingTime)}</span></div>
  </div>;
}
