"use client";

import { useState } from 'react';
import { useAdminData } from '../../../hooks/useAdminData';
import { AnalyticsCharts, type AnalyticsSummary } from './AnalyticsCharts';
import { AnalyticsProvidersPanel } from './AnalyticsProvidersPanel';

const EVENT_LABELS: Record<string, { fa: string; en: string; cls: string }> = {
  page_view: { fa: 'بازدید صفحه', en: 'Page view', cls: 'bg-gray-100 text-gray-700' },
  watch_view: { fa: 'مشاهده ساعت', en: 'Watch view', cls: 'bg-blue-50 text-blue-700' },
  add_to_cart: { fa: 'افزودن به سبد', en: 'Add to cart', cls: 'bg-amber-50 text-amber-800' },
  begin_checkout: { fa: 'شروع پرداخت', en: 'Checkout', cls: 'bg-purple-50 text-purple-700' },
  concierge_submit: { fa: 'سفارش اختصاصی', en: 'Concierge', cls: 'bg-emerald-50 text-emerald-700' },
  whatsapp_click: { fa: 'مشاوره واتساپ', en: 'WhatsApp', cls: 'bg-emerald-50 text-emerald-700' },
  telegram_click: { fa: 'مشاوره تلگرام', en: 'Telegram', cls: 'bg-sky-50 text-sky-700' },
  outbound_click: { fa: 'کلیک خروجی', en: 'Outbound', cls: 'bg-gray-100 text-gray-600' },
};

const RANGE_OPTIONS = [
  { days: 1, fa: '۲۴ ساعت', en: '24h' },
  { days: 7, fa: '۷ روز', en: '7 days' },
  { days: 30, fa: '۳۰ روز', en: '30 days' },
  { days: 90, fa: '۹۰ روز', en: '90 days' },
];

export function AnalyticsDashboard({ lang }: { lang: string }) {
  const fa = lang === 'fa';
  const [days, setDays] = useState(7);
  const [refreshTick, setRefreshTick] = useState(0);
  const path = `/api/admin/analytics?days=${days}&r=${refreshTick}`;
  const { data, error, loading } = useAdminData<AnalyticsSummary>(path);
  const num = (n: number) => n.toLocaleString(fa ? 'fa-IR' : 'en-US');

  const convRate = data && data.totals.uniqueVisitors > 0
    ? ((data.totals.orders / data.totals.uniqueVisitors) * 100).toFixed(1)
    : '0.0';

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif">{fa ? 'آمار بازدید و آنالیتیکس' : 'Visitor Analytics'}</h1>
          <p className="text-xs text-gray-500 mt-1">
            {fa ? 'پایش لحظه‌ای بازدیدکنندگان، قیف تبدیل و وضعیت ابزارهای آنالیتیکس (بدون ذخیره IP خام).' : 'Real-time visitors, conversion funnel, and analytics provider status.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {RANGE_OPTIONS.map(opt => (
            <button
              key={opt.days}
              type="button"
              onClick={() => setDays(opt.days)}
              className={`px-3 py-2 text-xs border transition-colors ${days === opt.days ? 'bg-[#1a1a1a] text-white border-[#1a1a1a]' : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'}`}
            >
              {fa ? opt.fa : opt.en}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setRefreshTick(prev => prev + 1)}
            className="px-3 py-2 text-xs border bg-white border-gray-200 hover:border-[#c8102e] hover:text-[#c8102e] transition-colors"
          >
            {fa ? 'به‌روزرسانی' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && <p role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 text-sm">{error}</p>}
      {loading && !data && <p role="status" className="text-sm text-gray-500">{fa ? 'در حال بارگذاری…' : 'Loading…'}</p>}

      {data && (
        <>
          <div className="border bg-[#111111] text-white p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
              </span>
              <div>
                <p className="text-xs text-gray-300">{fa ? 'کاربران آنلاین (۵ دقیقه اخیر)' : 'Live visitors (last 5 minutes)'}</p>
                <p className="text-2xl font-serif tabular-nums mt-0.5">{num(data.realtime.activeVisitors)} {fa ? 'بازدیدکننده' : 'visitors'}</p>
              </div>
            </div>
            <div className="text-xs text-gray-300 tabular-nums">
              {num(data.realtime.activeSessions)} {fa ? 'نشست فعال' : 'active sessions'}
              {data.truncated && <span className="ms-3 text-amber-300">{fa ? '(محدود به ۵۰ هزار رویداد اخیر)' : '(capped at latest 50k events)'}</span>}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              [fa ? 'بازدید صفحه' : 'Page views', num(data.totals.pageViews)],
              [fa ? 'بازدیدکننده یکتا' : 'Unique visitors', num(data.totals.uniqueVisitors)],
              [fa ? 'مشاهده ساعت' : 'Watch views', num(data.totals.watchViews)],
              [fa ? 'افزودن به سبد' : 'Add to cart', num(data.totals.addToCart)],
              [fa ? 'سفارش موفق' : 'Paid orders', num(data.totals.orders)],
              [fa ? 'نرخ تبدیل' : 'Conversion', `${convRate}%`],
            ].map(([label, value]) => (
              <article key={String(label)} className="border bg-white p-4">
                <h2 className="text-[11px] text-gray-500">{label}</h2>
                <p className="text-xl font-serif tabular-nums mt-2">{value}</p>
              </article>
            ))}
          </div>

          <AnalyticsCharts data={data} fa={fa} />

          <div className="border bg-white overflow-hidden">
            <div className="p-5 border-b">
              <h2 className="text-base font-serif">{fa ? 'بازدیدهای اخیر' : 'Recent visits'}</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    {(fa
                      ? ['زمان', 'بازدیدکننده', 'رویداد', 'مسیر', 'منبع', 'دستگاه / مرورگر', 'کشور']
                      : ['Time', 'Visitor', 'Event', 'Path', 'Source', 'Device / Browser', 'Country']
                    ).map(col => (
                      <th key={col} className="p-3 text-start font-medium whitespace-nowrap">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.recentVisits.map(v => {
                    const badge = EVENT_LABELS[v.eventType] || { fa: v.eventType, en: v.eventType, cls: 'bg-gray-100 text-gray-700' };
                    return (
                      <tr key={v.id} className="hover:bg-gray-50">
                        <td className="p-3 whitespace-nowrap text-gray-500">{new Date(v.createdAt).toLocaleString(fa ? 'fa-IR' : 'en-US')}</td>
                        <td className="p-3 whitespace-nowrap font-mono">
                          <span>{v.visitorShortId}</span>
                          {v.authenticated && (
                            <span className="ms-1.5 px-1.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-sans">
                              {fa ? 'عضو' : 'auth'}
                            </span>
                          )}
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 text-[10px] font-medium ${badge.cls}`}>{fa ? badge.fa : badge.en}</span>
                        </td>
                        <td className="p-3 font-mono max-w-[220px] truncate" dir="ltr">{v.path}</td>
                        <td className="p-3 whitespace-nowrap" dir="ltr">{v.source}</td>
                        <td className="p-3 whitespace-nowrap text-gray-600">{v.deviceType} · {v.browser}</td>
                        <td className="p-3 whitespace-nowrap font-mono">{v.country || '—'}</td>
                      </tr>
                    );
                  })}
                  {!data.recentVisits.length && (
                    <tr><td colSpan={7} className="p-6 text-center text-gray-500">{fa ? 'هنوز بازدیدی ثبت نشده است.' : 'No visits recorded yet.'}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <AnalyticsProvidersPanel fa={fa} />
    </section>
  );
}
