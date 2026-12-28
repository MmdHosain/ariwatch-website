"use client";

import { useState } from 'react';
import Link from 'next/link';
import { useAdminData } from '../../../hooks/useAdminData';
import { createOriginalDraftFromDemand, type CreateDraftFromDemandPayload } from '../../../services/demand';
import { triggerTextDownload } from '../../../services/demandExport';
import { buildMarketingMarkdownReport } from '../../../services/marketingExport';
import { CompetitorPanel } from './CompetitorPanel';
import { ChannelsAndLeaksPanel } from './ChannelsAndLeaksPanel';
import { ContentAndSeoPanel } from './ContentAndSeoPanel';
import { SignalIntakeForm } from './SignalIntakeForm';
import type { MarketingIntelligenceReport } from './types';

type TabKey = 'competitors' | 'channels' | 'content' | 'signals';

const RANGE_OPTIONS = [
  { days: 7, fa: '۷ روز', en: '7d' },
  { days: 30, fa: '۳۰ روز', en: '30d' },
  { days: 90, fa: '۹۰ روز', en: '90d' },
  { days: 365, fa: '۱ سال', en: '1y' },
];

export function MarketingDashboard({ lang }: { lang: string }) {
  const fa = lang === 'fa';
  const [days, setDays] = useState(30);
  const [tab, setTab] = useState<TabKey>('competitors');
  const [refreshTick, setRefreshTick] = useState(0);
  const [creatingKey, setCreatingKey] = useState('');
  const [actionError, setActionError] = useState('');
  const [createdDraft, setCreatedDraft] = useState<{ id: string; name: string } | null>(null);

  const { data, error, loading } = useAdminData<MarketingIntelligenceReport>(`/api/admin/marketing/report?days=${days}&r=${refreshTick}`);
  const num = (n: number) => n.toLocaleString(fa ? 'fa-IR' : 'en-US');

  const handleCreateDraft = async (key: string, payload: CreateDraftFromDemandPayload) => {
    setCreatingKey(key); setActionError(''); setCreatedDraft(null);
    try {
      const res = await createOriginalDraftFromDemand(payload);
      setCreatedDraft({ id: res.watch.id, name: res.watch.name });
      setRefreshTick(prev => prev + 1);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : fa ? 'ساخت پیش‌نویس انجام نشد.' : 'Could not create draft.');
    } finally {
      setCreatingKey('');
    }
  };

  const handleExport = () => {
    if (!data) return;
    const stamp = new Date().toISOString().slice(0, 10);
    triggerTextDownload(`ariwatch-marketing-report-${stamp}.md`, buildMarketingMarkdownReport(data, fa), 'text/markdown;charset=utf-8');
  };

  const tabs: { id: TabKey; label: string; count?: number }[] = [
    { id: 'competitors', label: fa ? 'تحلیل رقبا و قیمت' : 'Competitors & Pricing', count: data?.summary.assortmentGapCount },
    { id: 'channels', label: fa ? 'کانال‌ها، کمپین‌ها و نشت تبدیل' : 'Channels & Leaks', count: data?.summary.conversionLeakCount },
    { id: 'content', label: fa ? 'محتوا، سئو و تبلیغ' : 'Content & SEO', count: data?.summary.contentGapCount },
    { id: 'signals', label: fa ? 'ثبت و مدیریت سیگنال‌ها' : 'Signals Manager', count: data?.summary.trackedSignalsCount },
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-serif text-ariwatch-black">
            {fa ? 'هوش بازاریابی چندمنبعی و تحلیل رقبا' : 'Marketing Intelligence & Competitor Hub'}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            {fa ? 'تحلیل قیمت و شکاف محصولی رقبا، کانال‌ها و کمپین‌های UTM، نشت تبدیل و برنامه اقدام هفتگی برای ساعت‌های اورجینال.' : 'Competitor pricing, assortment gaps, UTM channels, conversion leaks, SEO audit, and weekly action plan.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {RANGE_OPTIONS.map(opt => (
            <button key={opt.days} type="button" onClick={() => setDays(opt.days)} className={`px-3 py-2 text-xs border ${days === opt.days ? 'bg-[#1a1a1a] text-white border-[#1a1a1a]' : 'bg-white text-gray-700 border-gray-200'}`}>
              {fa ? opt.fa : opt.en}
            </button>
          ))}
          <button type="button" onClick={() => setRefreshTick(p => p + 1)} className="px-3 py-2 text-xs border bg-white border-gray-200 hover:border-ariwatch-black">
            {fa ? 'به‌روزرسانی' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {data && (
          <button type="button" onClick={handleExport} className="px-4 py-2 text-xs bg-[#1a1a1a] text-white hover:bg-ariwatch-red transition-colors">
            {fa ? 'دانلود گزارش مدیریتی Markdown (.md)' : 'Export Executive Report (.md)'}
          </button>
        )}
        <Link href={`/${lang}/admin/demand`} className="px-4 py-2 text-xs border border-gray-300 bg-white hover:border-ariwatch-black">
          {fa ? 'رفتن به گزارش تقاضای مشتریان ←' : 'Customer Demand Report →'}
        </Link>
      </div>

      {createdDraft && (
        <div role="status" className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex flex-wrap items-center justify-between gap-3">
          <span>{fa ? `پیش‌نویس اورجینال «${createdDraft.name}» ساخته شد.` : `Original draft “${createdDraft.name}” created.`}</span>
          <Link href={`/${lang}/admin/watches/new?id=${encodeURIComponent(createdDraft.id)}`} className="underline font-bold">{fa ? 'تکمیل پیش‌نویس ←' : 'Edit draft →'}</Link>
        </div>
      )}

      {(error || actionError) && <p role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs">{actionError || error}</p>}
      {loading && !data && <p role="status" className="text-sm text-gray-500">{fa ? 'در حال تحلیل داده‌های بازاریابی…' : 'Loading marketing intelligence…'}</p>}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              [fa ? 'گران‌تر از رقبا' : 'Overpriced vs competitors', num(data.summary.overpricedCount)],
              [fa ? 'شکاف محصولی با رقبا' : 'Competitor assortment gaps', num(data.summary.assortmentGapCount)],
              [fa ? 'نشت تبدیل اورجینال' : 'Original conversion leaks', num(data.summary.conversionLeakCount)],
              [fa ? 'فرصت محتوا و سئو' : 'Content & SEO opportunities', num(data.summary.contentGapCount)],
            ].map(([label, val]) => (
              <article key={String(label)} className="border bg-white p-4">
                <h2 className="text-[11px] text-gray-500">{label}</h2>
                <p className="text-xl font-serif tabular-nums mt-2">{val}</p>
              </article>
            ))}
          </div>

          {data.actionPlan.length > 0 && (
            <div className="bg-[#111111] text-white p-5 space-y-3">
              <h2 className="text-sm font-serif">{fa ? 'برنامه اقدام هفتگی بازاریابی' : 'Weekly Marketing Action Plan'}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data.actionPlan.map((act, idx) => (
                  <Link key={idx} href={`/${lang}${act.href}`} className="border border-white/15 bg-white/5 hover:bg-white/10 p-3 transition-colors block">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] px-1.5 py-0.5 ${act.priority === 'high' ? 'bg-ariwatch-red text-white' : 'bg-white/20 text-gray-200'}`}>
                        {act.priority === 'high' ? (fa ? 'فوری' : 'HIGH') : (fa ? 'متوسط' : 'MED')}
                      </span>
                      <span className="text-xs font-medium">{fa ? act.titleFa : act.titleEn}</span>
                    </div>
                    <p className="text-[11px] text-gray-300 mt-1">{fa ? act.detailFa : act.detailEn}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2 border-b border-gray-200" role="tablist">
            {tabs.map(t => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${tab === t.id ? 'border-ariwatch-red text-ariwatch-red' : 'border-transparent text-gray-600 hover:text-ariwatch-black'}`}>
                {t.label}
                {t.count !== undefined && <span className="ms-1.5 text-[10px] opacity-75">({num(t.count)})</span>}
              </button>
            ))}
          </div>

          {tab === 'competitors' && (
            <CompetitorPanel pricePositioning={data.competitors.pricePositioning} assortmentGaps={data.competitors.assortmentGaps} scorecards={data.competitors.scorecards} lang={lang} creatingKey={creatingKey} onCreateDraft={(k, p) => void handleCreateDraft(k, p)} />
          )}
          {tab === 'channels' && (
            <ChannelsAndLeaksPanel channels={data.channels} campaigns={data.campaigns} leaks={data.conversionLeaks} winners={data.promoteWinners} lang={lang} />
          )}
          {tab === 'content' && (
            <ContentAndSeoPanel contentOpportunities={data.contentOpportunities} seoAudit={data.seoAudit} audienceReadiness={data.audienceReadiness} lang={lang} />
          )}
          {tab === 'signals' && (
            <SignalIntakeForm signals={data.signals} lang={lang} onChanged={() => setRefreshTick(p => p + 1)} />
          )}
        </>
      )}
    </section>
  );
}
