"use client";

import { useState } from 'react';
import Link from 'next/link';
import type { MarketOpportunityItem, MarketTier } from './types';
import type { CreateDraftFromDemandPayload } from '../../../services/demand';

const TIER_LABELS: Record<'all' | MarketTier, { fa: string; en: string }> = {
  all: { fa: 'همه رده‌ها', en: 'All tiers' },
  entry_swiss: { fa: 'سوئیسی اقتصادی', en: 'Entry Swiss' },
  japanese_icons: { fa: 'ژاپنی محبوب', en: 'Japanese Icons' },
  luxury_swiss: { fa: 'لوکس سوئیسی', en: 'Luxury Swiss' },
};

const CATALOG_BADGE: Record<MarketOpportunityItem['catalogStatus'], { fa: string; en: string; cls: string }> = {
  missing: { fa: 'غایب', en: 'Missing', cls: 'bg-red-50 text-red-700 border-red-200' },
  draft: { fa: 'پیش‌نویس', en: 'Draft', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  published: { fa: 'منتشرشده', en: 'Published', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

export function DemandMarketPanel({
  items,
  lang,
  creatingKey,
  onCreateDraft,
}: {
  items: MarketOpportunityItem[];
  lang: string;
  creatingKey: string;
  onCreateDraft: (key: string, payload: CreateDraftFromDemandPayload) => void;
}) {
  const fa = lang === 'fa';
  const num = (n: number) => n.toLocaleString(fa ? 'fa-IR' : 'en-US');
  const [tier, setTier] = useState<'all' | MarketTier>('all');
  const [missingOnly, setMissingOnly] = useState(false);

  const visible = items.filter(item => {
    if (tier !== 'all' && item.tier !== tier) return false;
    if (missingOnly && item.catalogStatus !== 'missing') return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="bg-white border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['all', 'entry_swiss', 'japanese_icons', 'luxury_swiss'] as const).map(t => (
            <button
              key={t}
              type="button"
              onClick={() => setTier(t)}
              className={`px-3 py-1.5 text-xs border transition-colors ${tier === t ? 'bg-[#1a1a1a] text-white border-[#1a1a1a]' : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'}`}
            >
              {fa ? TIER_LABELS[t].fa : TIER_LABELS[t].en}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
          <input type="checkbox" checked={missingOnly} onChange={e => setMissingOnly(e.target.checked)} />
          <span>{fa ? 'فقط مدل‌های غایب' : 'Missing only'}</span>
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visible.map(item => {
          const badge = CATALOG_BADGE[item.catalogStatus];
          const busy = creatingKey === item.normalizedKey;
          const liveDemand = item.matchingSearches + item.matchingRequests;
          return (
            <article key={item.reference} className="bg-white border border-gray-200 p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-gray-500">
                      {item.brand} · {fa ? TIER_LABELS[item.tier].fa : TIER_LABELS[item.tier].en}
                    </p>
                    <h3 className="font-serif text-base text-ariwatch-black mt-0.5">
                      {fa ? item.modelNameFa : item.modelNameEn}
                    </h3>
                    <p className="text-[11px] font-mono text-gray-500 mt-0.5" dir="ltr">
                      {item.reference} · MSRP ~${item.approxUsdMsrp.toLocaleString('en-US')}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className={`px-2 py-0.5 text-[10px] border ${badge.cls}`}>{fa ? badge.fa : badge.en}</span>
                    <span className="px-2 py-0.5 text-[10px] bg-gray-100 font-mono">{fa ? 'امتیاز' : 'Score'} {num(item.priorityScore)}</span>
                  </div>
                </div>

                <p className="text-xs text-gray-600 mt-3 leading-6">
                  {fa ? item.demandReasonFa : item.demandReasonEn}
                </p>

                {liveDemand > 0 && (
                  <p className="mt-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 inline-block">
                    {fa
                      ? `تقاضای زنده: ${num(item.matchingSearches)} سرچ · ${num(item.matchingRequests)} درخواست`
                      : `Live demand: ${num(item.matchingSearches)} searches · ${num(item.matchingRequests)} requests`}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-gray-100">
                <a
                  href={item.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-gray-500 underline hover:text-ariwatch-black"
                >
                  {fa ? 'سایت رسمی برند' : 'Official site'}
                </a>

                {item.matchedWatchId ? (
                  <Link
                    href={`/${lang}/admin/watches/new?id=${encodeURIComponent(item.matchedWatchId)}`}
                    className="px-3 py-1.5 text-[11px] border border-gray-300 bg-white hover:border-ariwatch-black"
                  >
                    {item.catalogStatus === 'published'
                      ? (fa ? 'مشاهده در کاتالوگ' : 'View in catalog')
                      : (fa ? 'تکمیل پیش‌نویس' : 'Edit draft')}
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onCreateDraft(item.normalizedKey, {
                      brand: item.brand,
                      modelQuery: `${item.modelNameFa} | ${item.brand} ${item.modelNameEn}`,
                      referenceCode: item.reference,
                      approxUsdMsrp: item.approxUsdMsrp,
                      normalizedKey: item.normalizedKey,
                    })}
                    className="px-3 py-1.5 text-[11px] font-medium bg-ariwatch-black text-white hover:bg-ariwatch-red transition-colors disabled:opacity-50"
                  >
                    {busy
                      ? (fa ? 'در حال ساخت…' : 'Creating…')
                      : (fa ? '+ ساخت پیش‌نویس اورجینال' : '+ Create original draft')}
                  </button>
                )}
              </div>
            </article>
          );
        })}
        {!visible.length && (
          <p className="md:col-span-2 p-8 bg-white border border-gray-200 text-center text-xs text-gray-500">
            {fa ? 'موردی با فیلتر انتخاب‌شده یافت نشد.' : 'No market opportunities match this filter.'}
          </p>
        )}
      </div>
    </div>
  );
}
