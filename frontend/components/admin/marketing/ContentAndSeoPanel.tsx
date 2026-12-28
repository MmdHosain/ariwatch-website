"use client";

import Link from 'next/link';
import type { ContentOpportunityItem, SeoAuditItem } from './types';

const FIELD_LABELS: Record<string, { fa: string; en: string }> = {
  metaTitle: { fa: 'عنوان متا', en: 'Meta title' },
  metaDescription: { fa: 'توضیحات متا', en: 'Meta description' },
  imageUrl: { fa: 'تصویر', en: 'Image' },
  description: { fa: 'توضیحات کامل', en: 'Long description' },
};

const SOURCE_LABELS: Record<ContentOpportunityItem['demandSource'], { fa: string; en: string; cls: string }> = {
  both: { fa: 'مشتری + رقیب', en: 'Customer + Comp.', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  customer: { fa: 'تقاضای مشتری', en: 'Customer', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  competitor: { fa: 'شکاف رقیب', en: 'Competitor', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
};

export function ContentAndSeoPanel({
  contentOpportunities,
  seoAudit,
  audienceReadiness,
  lang,
}: {
  contentOpportunities: ContentOpportunityItem[];
  seoAudit: SeoAuditItem[];
  audienceReadiness: { newsletterCount: number; activeCouponCount: number; openDemandRequests: number };
  lang: string;
}) {
  const fa = lang === 'fa';
  const num = (n: number) => n.toLocaleString(fa ? 'fa-IR' : 'en-US');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          [fa ? 'اعضای خبرنامه (آماده کمپین)' : 'Newsletter subscribers', num(audienceReadiness.newsletterCount)],
          [fa ? 'کدهای تخفیف فعال' : 'Active discount codes', num(audienceReadiness.activeCouponCount)],
          [fa ? 'درخواست‌های باز مشتری' : 'Open demand requests', num(audienceReadiness.openDemandRequests)],
        ].map(([label, val]) => (
          <article key={String(label)} className="bg-white border border-gray-200 p-4">
            <h3 className="text-[11px] text-gray-500">{label}</h3>
            <p className="text-xl font-serif tabular-nums mt-1.5">{val}</p>
          </article>
        ))}
      </div>

      <div className="bg-white border border-gray-200 overflow-hidden">
        <div className="p-4 border-b bg-gray-50 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-serif text-ariwatch-black">{fa ? 'فرصت‌های محتوا و سئو (موضوعات پوشش‌داده‌نشده در مجله)' : 'Uncovered blog & SEO content opportunities'}</h2>
          <Link href={`/${lang}/admin/blog`} className="text-xs underline hover:text-ariwatch-red">{fa ? 'رفتن به مدیریت مجله ←' : 'Open Blog Admin →'}</Link>
        </div>
        <div className="divide-y">
          {contentOpportunities.map(item => {
            const src = SOURCE_LABELS[item.demandSource];
            return (
              <div key={item.normalizedKey} className="p-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-0.5 text-[10px] border ${src.cls}`}>{fa ? src.fa : src.en}</span>
                    <span className="text-[11px] font-mono text-gray-500">{item.brand} {item.referenceCode ? `· ${item.referenceCode}` : ''}</span>
                  </div>
                  <h3 className="font-medium text-sm text-ariwatch-black mt-1.5">{fa ? item.suggestedTitleFa : item.suggestedTitleEn}</h3>
                  <p className="text-xs text-gray-600 mt-1">{fa ? 'کلمه کلیدی هدف:' : 'Target keyword:'} <code className="bg-gray-100 px-1.5 py-0.5">{fa ? item.targetKeywordFa : item.targetKeywordEn}</code></p>
                </div>
                <span className="px-2 py-0.5 bg-[#1a1a1a] text-white font-mono text-[11px]">{num(item.priorityScore)}</span>
              </div>
            );
          })}
          {!contentOpportunities.length && <p className="p-8 text-center text-xs text-gray-500">{fa ? 'همه موضوعات پرتقاضای فعلی پوشش داده شده‌اند یا هنوز سیگنالی ثبت نشده است.' : 'No uncovered content opportunities right now.'}</p>}
        </div>
      </div>

      <div className="bg-white border border-gray-200 overflow-hidden">
        <div className="p-4 border-b bg-gray-50">
          <h2 className="text-sm font-serif text-ariwatch-black">{fa ? 'ممیزی سئوی محصولات اورجینال منتشرشده' : 'SEO readiness audit (published originals)'}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-gray-50/70 text-gray-600 border-b">
              <tr>
                {(fa ? ['محصول', 'فیلدهای ناقص', 'اقدام'] : ['Watch', 'Missing Fields', 'Action']).map(c => (
                  <th key={c} className="p-3 text-start font-medium whitespace-nowrap">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {seoAudit.map(row => (
                <tr key={row.watchId} className="hover:bg-gray-50/60">
                  <td className="p-3 font-medium">{row.name}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-1">
                      {row.missingFields.map(f => (
                        <span key={f} className="px-2 py-0.5 text-[10px] bg-amber-50 text-amber-800 border border-amber-200">
                          {fa ? (FIELD_LABELS[f]?.fa || f) : (FIELD_LABELS[f]?.en || f)}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <Link href={`/${lang}/admin/watches/new?id=${encodeURIComponent(row.watchId)}&section=seo`} className="underline hover:text-ariwatch-red">
                      {fa ? 'تکمیل سئو' : 'Fix SEO'}
                    </Link>
                  </td>
                </tr>
              ))}
              {!seoAudit.length && <tr><td colSpan={3} className="p-8 text-center text-gray-500">{fa ? 'سئوی همه ساعت‌های اورجینال کامل است ✓' : 'All published original watches pass SEO audit.'}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
