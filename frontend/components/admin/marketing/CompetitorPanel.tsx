"use client";

import Link from 'next/link';
import type { AssortmentGapItem, CompetitorScorecard, PricePositioningItem } from './types';
import type { CreateDraftFromDemandPayload } from '../../../services/demand';

const POS_BADGE: Record<PricePositioningItem['position'], { fa: string; en: string; cls: string }> = {
  overpriced: { fa: 'گران‌تر از رقیب', en: 'Overpriced', cls: 'bg-red-50 text-red-700 border-red-200' },
  advantage: { fa: 'مزیت قیمتی', en: 'Price Advantage', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  competitive: { fa: 'رقابتی', en: 'Competitive', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  unpriced: { fa: 'بدون قیمت', en: 'Unpriced', cls: 'bg-gray-100 text-gray-700 border-gray-200' },
};

export function CompetitorPanel({
  pricePositioning,
  assortmentGaps,
  scorecards,
  lang,
  creatingKey,
  onCreateDraft,
}: {
  pricePositioning: PricePositioningItem[];
  assortmentGaps: AssortmentGapItem[];
  scorecards: CompetitorScorecard[];
  lang: string;
  creatingKey: string;
  onCreateDraft: (key: string, payload: CreateDraftFromDemandPayload) => void;
}) {
  const fa = lang === 'fa';
  const num = (n: number) => n.toLocaleString(fa ? 'fa-IR' : 'en-US');

  return (
    <div className="space-y-6">
      {scorecards.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {scorecards.slice(0, 8).map(sc => (
            <article key={sc.sourceName} className="bg-white border border-gray-200 p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-medium text-sm text-ariwatch-black">{sc.sourceName}</h3>
                <span className="text-[10px] px-1.5 py-0.5 bg-gray-100 text-gray-600">{sc.sourceType}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-3 text-[11px] text-gray-600">
                <div>{fa ? 'مدل رصدشده:' : 'Tracked:'} <strong>{num(sc.trackedModels)}</strong></div>
                <div>{fa ? 'غایب در ما:' : 'Missing:'} <strong className="text-red-700">{num(sc.missingInOurStore)}</strong></div>
                <div>{fa ? 'مشترک:' : 'Overlap:'} <strong>{num(sc.overlapCount)}</strong></div>
                <div>
                  {fa ? 'اختلاف قیمت:' : 'Diff:'}{' '}
                  <strong dir="ltr">{sc.avgPriceDiffPercent !== null ? `${sc.avgPriceDiffPercent > 0 ? '+' : ''}${sc.avgPriceDiffPercent}%` : '—'}</strong>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="bg-white border border-gray-200 overflow-hidden">
        <div className="p-4 border-b bg-gray-50 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-serif text-ariwatch-black">
            {fa ? 'مقایسه جایگاه قیمتی ما با رقبا (ساعت‌های اورجینال)' : 'Price positioning vs competitors (original watches)'}
          </h2>
          <span className="text-xs text-gray-500">{num(pricePositioning.length)} {fa ? 'مدل مقایسه‌شده' : 'compared'}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-gray-50/70 text-gray-600 border-b">
              <tr>
                {(fa
                  ? ['محصول', 'قیمت ما', 'کف رقیب', 'میانگین رقیب', 'اختلاف', 'وضعیت', 'منابع', 'ویرایش']
                  : ['Watch', 'Our Price', 'Lowest Comp.', 'Avg Comp.', 'Diff %', 'Position', 'Sources', 'Edit']
                ).map(c => <th key={c} className="p-3 text-start font-medium whitespace-nowrap">{c}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y">
              {pricePositioning.map(row => {
                const badge = POS_BADGE[row.position];
                return (
                  <tr key={row.watchId} className="hover:bg-gray-50/60">
                    <td className="p-3 min-w-[200px]">
                      <p className="font-medium text-ariwatch-black">{row.name}</p>
                      {row.sku && <p className="text-[11px] font-mono text-gray-500" dir="ltr">{row.sku}</p>}
                    </td>
                    <td className="p-3 tabular-nums whitespace-nowrap">{row.ourPriceToman > 0 ? `${num(row.ourPriceToman)}` : '—'}</td>
                    <td className="p-3 tabular-nums whitespace-nowrap">{num(row.lowestCompetitorToman)}</td>
                    <td className="p-3 tabular-nums whitespace-nowrap">{num(row.avgCompetitorToman)}</td>
                    <td className="p-3 font-mono whitespace-nowrap" dir="ltr">{row.diffPercent > 0 ? `+${row.diffPercent}%` : `${row.diffPercent}%`}</td>
                    <td className="p-3 whitespace-nowrap"><span className={`px-2 py-0.5 text-[10px] border ${badge.cls}`}>{fa ? badge.fa : badge.en}</span></td>
                    <td className="p-3 text-gray-600 max-w-[180px] truncate">{row.sources.join(', ')}</td>
                    <td className="p-3 whitespace-nowrap">
                      <Link href={`/${lang}/admin/watches/new?id=${encodeURIComponent(row.watchId)}&section=pricing`} className="underline hover:text-ariwatch-red">
                        {fa ? 'تعدیل قیمت' : 'Edit price'}
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {!pricePositioning.length && (
                <tr><td colSpan={8} className="p-8 text-center text-gray-500">{fa ? 'هنوز داده مقایسه قیمتی ثبت نشده است.' : 'No price comparisons recorded yet.'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-gray-200 overflow-hidden">
        <div className="p-4 border-b bg-gray-50 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-serif text-ariwatch-black">
            {fa ? 'شکاف محصولی با رقبا (مدل‌هایی که رقبا دارند و در AriWatch غایب هستند)' : 'Competitor assortment gaps (missing from AriWatch)'}
          </h2>
          <span className="text-xs text-gray-500">{num(assortmentGaps.length)} {fa ? 'مدل' : 'models'}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-gray-50/70 text-gray-600 border-b">
              <tr>
                {(fa
                  ? ['امتیاز', 'برند / مدل', 'منابع رقیب / ترند', 'قیمت رقیب (تومان / دلار)', 'وضعیت', 'اقدام']
                  : ['Score', 'Brand / Model', 'Sources', 'Competitor Price', 'Status', 'Action']
                ).map(c => <th key={c} className="p-3 text-start font-medium whitespace-nowrap">{c}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y">
              {assortmentGaps.map(gap => {
                const busy = creatingKey === gap.normalizedKey;
                return (
                  <tr key={gap.normalizedKey} className="hover:bg-gray-50/60">
                    <td className="p-3 whitespace-nowrap"><span className="px-2 py-0.5 bg-[#1a1a1a] text-white font-mono text-[11px]">{num(gap.opportunityScore)}</span></td>
                    <td className="p-3 min-w-[200px]">
                      <p className="font-medium text-ariwatch-black">{gap.brand} — {gap.modelName}</p>
                      {gap.referenceCode && <p className="text-[11px] font-mono text-gray-500" dir="ltr">{gap.referenceCode}</p>}
                    </td>
                    <td className="p-3 text-gray-600">{gap.sources.map(s => s.sourceName).join(', ')}</td>
                    <td className="p-3 tabular-nums whitespace-nowrap">
                      {gap.avgCompetitorPriceToman ? `${num(gap.avgCompetitorPriceToman)} ${fa ? 'تومان' : 'IRT'}` : ''}
                      {gap.avgCompetitorPriceUsd ? <span className="block text-[11px] text-gray-500" dir="ltr">~${gap.avgCompetitorPriceUsd.toLocaleString('en-US')}</span> : (!gap.avgCompetitorPriceToman ? '—' : null)}
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      <span className={`px-2 py-0.5 text-[10px] border ${gap.catalogStatus === 'draft' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                        {gap.catalogStatus === 'draft' ? (fa ? 'پیش‌نویس' : 'Draft') : (fa ? 'غایب' : 'Missing')}
                      </span>
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      {gap.matchedWatchId ? (
                        <Link href={`/${lang}/admin/watches/new?id=${encodeURIComponent(gap.matchedWatchId)}`} className="underline">
                          {fa ? 'تکمیل پیش‌نویس' : 'Edit draft'}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onCreateDraft(gap.normalizedKey, {
                            brand: gap.brand,
                            modelQuery: gap.modelName,
                            referenceCode: gap.referenceCode,
                            approxUsdMsrp: gap.avgCompetitorPriceUsd,
                            normalizedKey: gap.normalizedKey,
                          })}
                          className="px-3 py-1.5 text-[11px] bg-ariwatch-black text-white hover:bg-ariwatch-red transition-colors disabled:opacity-50"
                        >
                          {busy ? '…' : (fa ? '+ ساخت پیش‌نویس اورجینال' : '+ Create original draft')}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!assortmentGaps.length && (
                <tr><td colSpan={6} className="p-8 text-center text-gray-500">{fa ? 'هنوز شکاف محصولی از منابع رقیب ثبت نشده است.' : 'No competitor assortment gaps recorded yet.'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
