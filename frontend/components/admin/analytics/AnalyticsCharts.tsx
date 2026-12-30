"use client";

export interface AnalyticsSummary {
  realtime: { activeVisitors: number; activeSessions: number };
  totals: {
    pageViews: number; uniqueVisitors: number; sessions: number; watchViews: number;
    addToCart: number; beginCheckout: number; conciergeSubmits: number;
    consultationClicks?: number; orders: number;
  };
  daily: { date: string; pageViews: number; uniqueVisitors: number }[];
  topPages: { path: string; views: number; visitors: number }[];
  topWatches: { watchId: string; name: string; category: string; views: number; addToCart: number; consultations?: number }[];
  sources: { source: string; views: number; visitors: number }[];
  devices: { mobile: number; desktop: number; tablet: number };
  browsers: { browser: string; count: number }[];
  recentVisits: {
    id: string; eventType: string; visitorShortId: string; authenticated: boolean;
    path: string; lang: string; source: string; deviceType: string;
    browser: string; country: string; createdAt: string;
  }[];
  range: { from: string; to: string; days: number };
  truncated: boolean;
}

export function AnalyticsCharts({ data, fa }: { data: AnalyticsSummary; fa: boolean }) {
  const maxDaily = Math.max(1, ...data.daily.map(d => d.pageViews));
  const funnel = [
    { label: fa ? 'بازدیدکنندگان یکتا' : 'Unique visitors', value: data.totals.uniqueVisitors, color: 'bg-[#1a1a1a]' },
    { label: fa ? 'مشاهده صفحه ساعت' : 'Watch views', value: data.totals.watchViews, color: 'bg-gray-700' },
    { label: fa ? 'کلیک مشاوره' : 'Consultations', value: data.totals.consultationClicks || 0, color: 'bg-emerald-600' },
    { label: fa ? 'افزودن به سبد' : 'Add to cart', value: data.totals.addToCart, color: 'bg-[#c8102e]/80' },
    { label: fa ? 'سفارش پرداخت‌شده' : 'Paid orders', value: data.totals.orders, color: 'bg-[#c8102e]' },
  ];
  const funnelMax = Math.max(1, ...funnel.map(f => f.value));
  const totalDevices = Math.max(1, data.devices.mobile + data.devices.desktop + data.devices.tablet);
  const num = (n: number) => n.toLocaleString(fa ? 'fa-IR' : 'en-US');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 border bg-white p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-serif">{fa ? 'روند بازدید روزانه' : 'Daily traffic'}</h2>
            <div className="flex items-center gap-3 text-[11px] text-gray-500">
              <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 bg-[#c8102e] inline-block" />{fa ? 'بازدید' : 'Views'}</span>
              <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 bg-[#1a1a1a] inline-block" />{fa ? 'یکتا' : 'Unique'}</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <div className="flex items-end gap-1.5 h-44 min-w-[320px] pt-4 border-b border-gray-200">
              {data.daily.map(day => {
                const viewH = Math.max(day.pageViews > 0 ? 4 : 0, Math.round((day.pageViews / maxDaily) * 100));
                const uniqH = Math.max(day.uniqueVisitors > 0 ? 4 : 0, Math.round((day.uniqueVisitors / maxDaily) * 100));
                return (
                  <div
                    key={day.date}
                    title={`${day.date} — ${num(day.pageViews)} views / ${num(day.uniqueVisitors)} unique`}
                    className="flex-1 flex flex-col items-center justify-end h-full min-w-[14px] group"
                  >
                    <div className="w-full h-full flex items-end justify-center gap-0.5">
                      <div className="w-1/2 max-w-[14px] bg-[#c8102e] transition-all" style={{ height: `${viewH}%` }} />
                      <div className="w-1/2 max-w-[14px] bg-[#1a1a1a] transition-all" style={{ height: `${uniqH}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-[10px] text-gray-500 mt-2" dir="ltr">
              <span>{data.daily[0]?.date || ''}</span>
              <span>{data.daily[Math.floor(data.daily.length / 2)]?.date || ''}</span>
              <span>{data.daily[data.daily.length - 1]?.date || ''}</span>
            </div>
          </div>
        </div>

        <div className="border bg-white p-5 space-y-4">
          <h2 className="text-base font-serif">{fa ? 'قیف تبدیل' : 'Conversion funnel'}</h2>
          <div className="space-y-3">
            {funnel.map(step => (
              <div key={step.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-700">{step.label}</span>
                  <strong className="tabular-nums">{num(step.value)}</strong>
                </div>
                <div className="h-2.5 w-full bg-gray-100">
                  <div className={`h-full ${step.color}`} style={{ width: `${Math.round((step.value / funnelMax) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border bg-white p-5">
          <h2 className="text-base font-serif mb-3">{fa ? 'پربازدیدترین ساعت‌ها' : 'Top watches'}</h2>
          {data.topWatches.length ? (
            <div className="divide-y text-sm">
              {data.topWatches.map(w => (
                <div key={w.watchId} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{w.name}</p>
                    <p className="text-[11px] text-gray-500">{w.category}</p>
                  </div>
                  <div className="text-end shrink-0 text-xs tabular-nums">
                    <div>{num(w.views)} {fa ? 'بازدید' : 'views'}</div>
                    <div className="text-emerald-700">{num(w.consultations || 0)} {fa ? 'مشاوره' : 'consult'}</div>
                    <div className="text-[#c8102e]">{num(w.addToCart)} {fa ? 'سبد' : 'cart'}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">{fa ? 'هنوز بازدیدی ثبت نشده است.' : 'No watch views yet.'}</p>
          )}
        </div>

        <div className="border bg-white p-5">
          <h2 className="text-base font-serif mb-3">{fa ? 'پربازدیدترین صفحات' : 'Top pages'}</h2>
          {data.topPages.length ? (
            <div className="divide-y text-sm">
              {data.topPages.map(p => (
                <div key={p.path} className="py-2.5 flex items-center justify-between gap-3">
                  <span dir="ltr" className="truncate font-mono text-xs text-gray-800">{p.path}</span>
                  <span className="shrink-0 text-xs tabular-nums text-gray-600">{num(p.views)} / {num(p.visitors)} {fa ? 'یکتا' : 'uniq'}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">{fa ? 'هنوز صفحه‌ای ثبت نشده است.' : 'No page views yet.'}</p>
          )}
        </div>

        <div className="border bg-white p-5">
          <h2 className="text-base font-serif mb-3">{fa ? 'منابع ورودی' : 'Traffic sources'}</h2>
          {data.sources.length ? (
            <div className="divide-y text-sm">
              {data.sources.map(s => (
                <div key={s.source} className="py-2.5 flex items-center justify-between gap-3">
                  <span dir="ltr" className="truncate font-medium text-xs">{s.source === 'direct' ? (fa ? 'مستقیم (Direct)' : 'direct') : s.source}</span>
                  <span className="shrink-0 text-xs tabular-nums text-gray-600">{num(s.views)} ({num(s.visitors)})</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">{fa ? 'داده‌ای ثبت نشده است.' : 'No source data yet.'}</p>
          )}
        </div>

        <div className="border bg-white p-5 space-y-4">
          <h2 className="text-base font-serif">{fa ? 'دستگاه‌ها و مرورگرها' : 'Devices & browsers'}</h2>
          <div className="space-y-2.5 text-xs">
            {[
              [fa ? 'موبایل' : 'Mobile', data.devices.mobile],
              [fa ? 'دسکتاپ' : 'Desktop', data.devices.desktop],
              [fa ? 'تبلت' : 'Tablet', data.devices.tablet],
            ].map(([label, val]) => {
              const count = Number(val);
              const pct = Math.round((count / totalDevices) * 100);
              return (
                <div key={String(label)} className="space-y-1">
                  <div className="flex justify-between"><span>{label}</span><span className="tabular-nums">{num(count)} ({pct}%)</span></div>
                  <div className="h-2 bg-gray-100"><div className="h-full bg-[#1a1a1a]" style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>
          {data.browsers.length > 0 && (
            <div className="pt-2 border-t flex flex-wrap gap-2">
              {data.browsers.map(b => (
                <span key={b.browser} className="px-2.5 py-1 bg-gray-100 text-[11px] font-mono">
                  {b.browser}: {num(b.count)}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
