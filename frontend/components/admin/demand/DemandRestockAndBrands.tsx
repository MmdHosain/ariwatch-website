"use client";

import Link from 'next/link';
import type { BrandGapItem, RestockPriorityItem } from './types';

export function DemandRestockAndBrands({
  restock,
  brands,
  lang,
}: {
  restock: RestockPriorityItem[];
  brands: BrandGapItem[];
  lang: string;
}) {
  const fa = lang === 'fa';
  const num = (n: number) => n.toLocaleString(fa ? 'fa-IR' : 'en-US');

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 overflow-hidden">
        <div className="p-4 border-b bg-gray-50">
          <h2 className="text-sm font-serif text-ariwatch-black">
            {fa ? 'اولویت تامین مجدد ساعت‌های اورجینال ناموجود یا کم‌موجود' : 'Original restock priorities (out of stock / low stock)'}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-gray-50/70 text-gray-600 border-b">
              <tr>
                {(fa
                  ? ['امتیاز', 'نام ساعت', 'موجودی', 'خبرم‌کن', 'علاقه‌مندی', 'سبد خرید', 'بازدید', 'ویرایش']
                  : ['Score', 'Watch', 'Stock', 'Stock Alerts', 'Wishlists', 'Add to Cart', 'Views', 'Edit']
                ).map(col => (
                  <th key={col} className="p-3 text-start font-medium whitespace-nowrap">{col}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {restock.map(item => (
                <tr key={item.watchId} className="hover:bg-gray-50/60">
                  <td className="p-3 whitespace-nowrap">
                    <span className="px-2 py-0.5 bg-[#1a1a1a] text-white font-mono text-[11px]">{num(item.restockScore)}</span>
                  </td>
                  <td className="p-3 min-w-[200px]">
                    <p className="font-medium text-ariwatch-black">{item.name}</p>
                    {item.sku && <p className="text-[11px] font-mono text-gray-500" dir="ltr">{item.sku}</p>}
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <span className={`px-2 py-0.5 text-[10px] border ${item.effectiveStock === 0 ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                      {num(item.effectiveStock)}
                    </span>
                  </td>
                  <td className="p-3 tabular-nums">{num(item.pendingStockAlerts)}</td>
                  <td className="p-3 tabular-nums">{num(item.wishlistCount)}</td>
                  <td className="p-3 tabular-nums">{num(item.addToCart)}</td>
                  <td className="p-3 tabular-nums">{num(item.views)}</td>
                  <td className="p-3 whitespace-nowrap">
                    <Link href={`/${lang}/admin/watches/new?id=${encodeURIComponent(item.watchId)}`} className="underline text-ariwatch-black hover:text-ariwatch-red">
                      {fa ? 'مدیریت موجودی' : 'Manage stock'}
                    </Link>
                  </td>
                </tr>
              ))}
              {!restock.length && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-gray-500">
                    {fa ? 'هیچ ساعت اورجینال ناموجود یا کم‌موجود با تقاضای ثبت‌شده یافت نشد.' : 'No out-of-stock or low-stock original watches with recorded demand.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-gray-200 overflow-hidden">
        <div className="p-4 border-b bg-gray-50">
          <h2 className="text-sm font-serif text-ariwatch-black">
            {fa ? 'شکاف پوشش برندهای اورجینال' : 'Original brand coverage gaps'}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-gray-50/70 text-gray-600 border-b">
              <tr>
                {(fa
                  ? ['برند', 'منتشرشده اورجینال', 'پیش‌نویس', 'کل سرچ', 'سرچ بی‌نتیجه', 'درخواست مستقیم', 'کانسیرژ', 'امتیاز شکاف']
                  : ['Brand', 'Published', 'Drafts', 'Searches', 'Zero Results', 'Requests', 'Concierge', 'Gap Score']
                ).map(col => (
                  <th key={col} className="p-3 text-start font-medium whitespace-nowrap">{col}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {brands.map(b => (
                <tr key={b.brand} className="hover:bg-gray-50/60">
                  <td className="p-3 font-medium whitespace-nowrap">{b.brand}</td>
                  <td className="p-3 whitespace-nowrap">
                    <span className={b.originalPublishedCount === 0 ? 'text-red-700 font-bold' : ''}>
                      {num(b.originalPublishedCount)}
                    </span>
                  </td>
                  <td className="p-3 tabular-nums">{num(b.originalDraftCount)}</td>
                  <td className="p-3 tabular-nums">{num(b.searches)}</td>
                  <td className="p-3 tabular-nums">{num(b.zeroResultSearches)}</td>
                  <td className="p-3 tabular-nums">{num(b.directRequests)}</td>
                  <td className="p-3 tabular-nums">{num(b.conciergeRequests)}</td>
                  <td className="p-3 whitespace-nowrap">
                    <span className={`px-2 py-0.5 font-mono text-[11px] ${b.gapScore >= 10 ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-gray-100 text-gray-700'}`}>
                      {num(b.gapScore)}
                    </span>
                  </td>
                </tr>
              ))}
              {!brands.length && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-gray-500">
                    {fa ? 'هنوز داده‌ای برای تحلیل شکاف برندها ثبت نشده است.' : 'No brand data available yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
