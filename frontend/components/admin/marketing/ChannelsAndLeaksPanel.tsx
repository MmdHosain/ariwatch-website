"use client";

import Link from 'next/link';
import type { CampaignMetric, ChannelMetric, ConversionLeakItem, PromoteWinnerItem } from './types';

const ISSUE_LABELS: Record<string, { fa: string; en: string; cls: string }> = {
  overpriced: { fa: 'گران‌تر از رقیب', en: 'Overpriced', cls: 'bg-red-50 text-red-700 border-red-200' },
  out_of_stock: { fa: 'ناموجود', en: 'Out of stock', cls: 'bg-red-50 text-red-700 border-red-200' },
  missing_seo: { fa: 'سئو ناقص', en: 'Missing SEO', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  short_description: { fa: 'توضیحات کوتاه', en: 'Short copy', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  no_image: { fa: 'بدون تصویر', en: 'No image', cls: 'bg-red-50 text-red-700 border-red-200' },
};

const REASON_LABELS: Record<string, { fa: string; en: string }> = {
  price_advantage: { fa: 'مزیت قیمتی', en: 'Price advantage' },
  high_cart_intent: { fa: 'نیت خرید بالا', en: 'High cart intent' },
  high_wishlist: { fa: 'محبوبیت در علاقه‌مندی‌ها', en: 'Wishlist favorite' },
  trending_views: { fa: 'بازدید پرشتاب', en: 'Trending views' },
};

export function ChannelsAndLeaksPanel({
  channels,
  campaigns,
  leaks,
  winners,
  lang,
}: {
  channels: ChannelMetric[];
  campaigns: CampaignMetric[];
  leaks: ConversionLeakItem[];
  winners: PromoteWinnerItem[];
  lang: string;
}) {
  const fa = lang === 'fa';
  const num = (n: number) => n.toLocaleString(fa ? 'fa-IR' : 'en-US');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-gray-200 overflow-hidden">
          <div className="p-4 border-b bg-gray-50">
            <h2 className="text-sm font-serif text-ariwatch-black">{fa ? 'عملکرد کانال‌های جذب مشتری' : 'Acquisition channels'}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-gray-50/70 text-gray-600 border-b">
                <tr>
                  {(fa ? ['کانال', 'بازدیدکننده', 'بازدید اورجینال', 'سبد خرید', 'نرخ سبد'] : ['Channel', 'Visitors', 'Orig. Views', 'Cart', 'Cart %']).map(c => (
                    <th key={c} className="p-3 text-start font-medium whitespace-nowrap">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {channels.map(ch => (
                  <tr key={ch.channel} className="hover:bg-gray-50/60">
                    <td className="p-3 font-mono" dir="ltr">{ch.channel}</td>
                    <td className="p-3 tabular-nums">{num(ch.visitors)}</td>
                    <td className="p-3 tabular-nums">{num(ch.originalWatchViews)}</td>
                    <td className="p-3 tabular-nums">{num(ch.addToCart)}</td>
                    <td className="p-3 font-mono">{ch.cartRate}%</td>
                  </tr>
                ))}
                {!channels.length && <tr><td colSpan={5} className="p-6 text-center text-gray-500">{fa ? 'داده‌ای ثبت نشده است.' : 'No channel data yet.'}</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-gray-200 overflow-hidden">
          <div className="p-4 border-b bg-gray-50">
            <h2 className="text-sm font-serif text-ariwatch-black">{fa ? 'کمپین‌های UTM' : 'UTM campaigns'}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-gray-50/70 text-gray-600 border-b">
                <tr>
                  {(fa ? ['کمپین', 'منبع', 'بازدیدکننده', 'سبد', 'نرخ'] : ['Campaign', 'Source', 'Visitors', 'Cart', 'Rate']).map(c => (
                    <th key={c} className="p-3 text-start font-medium whitespace-nowrap">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {campaigns.map(cp => (
                  <tr key={`${cp.campaign}-${cp.source}-${cp.medium}`} className="hover:bg-gray-50/60">
                    <td className="p-3 font-mono" dir="ltr">{cp.campaign}</td>
                    <td className="p-3 font-mono text-gray-600" dir="ltr">{cp.source}</td>
                    <td className="p-3 tabular-nums">{num(cp.visitors)}</td>
                    <td className="p-3 tabular-nums">{num(cp.addToCart)}</td>
                    <td className="p-3 font-mono">{cp.cartRate}%</td>
                  </tr>
                ))}
                {!campaigns.length && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-gray-500">
                      {fa ? 'هنوز لینکی با utm_campaign ثبت نشده است.' : 'No utm_campaign traffic recorded yet.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-200 overflow-hidden">
        <div className="p-4 border-b bg-gray-50">
          <h2 className="text-sm font-serif text-ariwatch-black">{fa ? 'تشخیص نشت تبدیل در ساعت‌های اورجینال' : 'Conversion leaks on original watches'}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-gray-50/70 text-gray-600 border-b">
              <tr>
                {(fa ? ['محصول', 'بازدید', 'سبد', 'سفارش', 'موجودی', 'علت‌های احتمالی', 'اصلاح'] : ['Watch', 'Views', 'Cart', 'Orders', 'Stock', 'Diagnosed Issues', 'Fix']).map(c => (
                  <th key={c} className="p-3 text-start font-medium whitespace-nowrap">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {leaks.map(item => (
                <tr key={item.watchId} className="hover:bg-gray-50/60">
                  <td className="p-3 font-medium">{item.name}</td>
                  <td className="p-3 tabular-nums">{num(item.views)}</td>
                  <td className="p-3 tabular-nums">{num(item.addToCart)}</td>
                  <td className="p-3 tabular-nums">{num(item.orders)}</td>
                  <td className="p-3 tabular-nums">{num(item.stock)}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-1">
                      {item.issues.map(code => {
                        const lbl = ISSUE_LABELS[code] || { fa: code, en: code, cls: 'bg-gray-100 text-gray-700 border-gray-200' };
                        return <span key={code} className={`px-2 py-0.5 text-[10px] border ${lbl.cls}`}>{fa ? lbl.fa : lbl.en}</span>;
                      })}
                      {!item.issues.length && <span className="text-gray-400">—</span>}
                    </div>
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <Link href={`/${lang}/admin/watches/new?id=${encodeURIComponent(item.watchId)}`} className="underline hover:text-ariwatch-red">
                      {fa ? 'ویرایش محصول' : 'Edit watch'}
                    </Link>
                  </td>
                </tr>
              ))}
              {!leaks.length && <tr><td colSpan={7} className="p-6 text-center text-gray-500">{fa ? 'نشت تبدیل بحرانی شناسایی نشد.' : 'No conversion leaks detected.'}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-serif text-ariwatch-black">{fa ? 'ساعت‌های اورجینال آماده پروموشن و تبلیغات' : 'Original winners ready to promote'}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {winners.map(w => (
            <article key={w.watchId} className="bg-white border border-gray-200 p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-medium text-sm text-ariwatch-black">{w.name}</h3>
                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[10px]">{num(w.promoteScore)}</span>
                </div>
                <p className="text-xs text-gray-600 mt-1 tabular-nums">{num(w.priceToman)} {fa ? 'تومان' : 'IRT'} · {fa ? 'موجودی:' : 'Stock:'} {num(w.stock)}</p>
                <div className="flex flex-wrap gap-1 mt-2">
                  {w.reasons.map(r => (
                    <span key={r} className="px-2 py-0.5 text-[10px] bg-gray-100 text-gray-700">{fa ? (REASON_LABELS[r]?.fa || r) : (REASON_LABELS[r]?.en || r)}</span>
                  ))}
                </div>
              </div>
              <Link href={`/${lang}/admin/watches/new?id=${encodeURIComponent(w.watchId)}`} className="text-[11px] underline text-ariwatch-black hover:text-ariwatch-red">
                {fa ? 'بازبینی صفحه محصول ←' : 'Review product →'}
              </Link>
            </article>
          ))}
          {!winners.length && <p className="md:col-span-3 p-6 bg-white border border-gray-200 text-xs text-gray-500 text-center">{fa ? 'هنوز محصول آماده تبلیغی ثبت نشده است.' : 'No promote-ready watches yet.'}</p>}
        </div>
      </div>
    </div>
  );
}
