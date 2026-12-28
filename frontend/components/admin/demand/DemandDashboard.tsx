"use client";

import { useState } from 'react';
import Link from 'next/link';
import { useAdminData } from '../../../hooks/useAdminData';
import { createOriginalDraftFromDemand, type CreateDraftFromDemandPayload } from '../../../services/demand';
import { buildDemandMarkdownReport, buildSourcingSeedJson, triggerTextDownload } from '../../../services/demandExport';
import { DemandMissingTable } from './DemandMissingTable';
import { DemandMarketPanel } from './DemandMarketPanel';
import { DemandRestockAndBrands } from './DemandRestockAndBrands';
import { DemandRequestsTable } from './DemandRequestsTable';
import type { DemandReport } from './types';

type TabKey = 'missing' | 'market' | 'restock' | 'requests';

const RANGE_OPTIONS = [
  { days: 7, fa: '۷ روز', en: '7 days' },
  { days: 30, fa: '۳۰ روز', en: '30 days' },
  { days: 90, fa: '۹۰ روز', en: '90 days' },
  { days: 365, fa: '۱ سال', en: '1 year' },
];

export function DemandDashboard({ lang }: { lang: string }) {
  const fa = lang === 'fa';
  const [days, setDays] = useState(30);
  const [tab, setTab] = useState<TabKey>('missing');
  const [refreshTick, setRefreshTick] = useState(0);
  const [creatingKey, setCreatingKey] = useState('');
  const [actionError, setActionError] = useState('');
  const [createdDraft, setCreatedDraft] = useState<{ id: string; name: string; linkedRequestCount: number } | null>(null);

  const { data, error, loading } = useAdminData<DemandReport>(`/api/admin/demand/report?days=${days}&r=${refreshTick}`);
  const num = (n: number) => n.toLocaleString(fa ? 'fa-IR' : 'en-US');

  const handleCreateDraft = async (key: string, payload: CreateDraftFromDemandPayload) => {
    setCreatingKey(key);
    setActionError('');
    setCreatedDraft(null);
    try {
      const res = await createOriginalDraftFromDemand(payload);
      setCreatedDraft({ id: res.watch.id, name: res.watch.name, linkedRequestCount: res.linkedRequestCount });
      setRefreshTick(prev => prev + 1);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : fa ? 'ساخت پیش‌نویس انجام نشد.' : 'Could not create draft.');
    } finally {
      setCreatingKey('');
    }
  };

  const handleExportMarkdown = () => {
    if (!data) return;
    const stamp = new Date().toISOString().slice(0, 10);
    triggerTextDownload(`ariwatch-original-demand-${stamp}.md`, buildDemandMarkdownReport(data, fa), 'text/markdown;charset=utf-8');
  };

  const handleExportSeed = () => {
    if (!data) return;
    const stamp = new Date().toISOString().slice(0, 10);
    triggerTextDownload(`original-demand-seed-${stamp}.json`, buildSourcingSeedJson(data), 'application/json;charset=utf-8');
  };

  const tabs: { id: TabKey; label: string; count?: number }[] = [
    { id: 'missing', label: fa ? 'مدل‌های غایب (تقاضای مشتری)' : 'Missing Watches', count: data?.missingWatches.length },
    { id: 'market', label: fa ? 'فرصت‌های بازار' : 'Market Opportunities', count: data?.summary.marketGapCount },
    { id: 'restock', label: fa ? 'تامین مجدد و شکاف برندها' : 'Restock & Brands', count: data?.restockPriorities.length },
    { id: 'requests', label: fa ? 'درخواست‌های مستقیم' : 'Direct Requests', count: data?.requests.length },
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-serif text-ariwatch-black">
            {fa ? 'گزارش تقاضا و تامین ساعت‌های اورجینال' : 'Original Watch Demand & Sourcing'}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            {fa ? 'شناسایی خودکار مدل‌های پرتقاضای غایب، شکاف برندها، اولویت شارژ موجودی و ساخت پیش‌نویس اورجینال با یک کلیک.' : 'Track missing original models, brand gaps, restock priorities, and create original drafts in one click.'}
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
            className="px-3 py-2 text-xs border bg-white border-gray-200 hover:border-ariwatch-black"
          >
            {fa ? 'به‌روزرسانی' : 'Refresh'}
          </button>
        </div>
      </div>

      {data && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleExportMarkdown} className="px-4 py-2 text-xs border border-gray-300 bg-white hover:border-ariwatch-black">
            {fa ? 'دانلود گزارش Markdown (.md)' : 'Export Markdown (.md)'}
          </button>
          <button type="button" onClick={handleExportSeed} className="px-4 py-2 text-xs bg-[#1a1a1a] text-white hover:bg-ariwatch-red transition-colors">
            {fa ? 'دانلود فایل Seed تامین (Spec 005)' : 'Export Sourcing Seed (.json)'}
          </button>
        </div>
      )}

      {createdDraft && (
        <div role="status" className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex flex-wrap items-center justify-between gap-3">
          <span>
            {fa
              ? `پیش‌نویس اورجینال «${createdDraft.name}» ساخته شد${createdDraft.linkedRequestCount ? ` و ${num(createdDraft.linkedRequestCount)} درخواست مرتبط به آن متصل شد` : ''}.`
              : `Original draft “${createdDraft.name}” created${createdDraft.linkedRequestCount ? ` and linked to ${createdDraft.linkedRequestCount} request(s)` : ''}.`}
          </span>
          <Link href={`/${lang}/admin/watches/new?id=${encodeURIComponent(createdDraft.id)}`} className="underline font-bold">
            {fa ? 'تکمیل و انتشار پیش‌نویس ←' : 'Edit & complete draft →'}
          </Link>
        </div>
      )}

      {(error || actionError) && (
        <p role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs">{actionError || error}</p>
      )}

      {loading && !data && <p role="status" className="text-sm text-gray-500">{fa ? 'در حال تحلیل تقاضا…' : 'Analyzing demand…'}</p>}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              [fa ? 'جست‌وجوهای بدون نتیجه اورجینال' : 'Zero-original searches', `${num(data.summary.unmetSearchCount)} (${data.summary.zeroResultRate}%)`],
              [fa ? 'درخواست‌های باز مشتریان' : 'Open customer requests', num(data.summary.openRequestCount)],
              [fa ? 'کاتالوگ اورجینال (منتشر / پیش‌نویس)' : 'Original catalog (live / draft)', `${num(data.summary.originalCatalogCount)} / ${num(data.summary.originalDraftCount)}`],
              [fa ? 'فرصت‌های غایب بازار' : 'Missing market opportunities', num(data.summary.marketGapCount)],
            ].map(([label, value]) => (
              <article key={String(label)} className="border bg-white p-4">
                <h2 className="text-[11px] text-gray-500">{label}</h2>
                <p className="text-xl font-serif tabular-nums mt-2">{value}</p>
              </article>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 border-b border-gray-200" role="tablist">
            {tabs.map(t => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${tab === t.id ? 'border-ariwatch-red text-ariwatch-red' : 'border-transparent text-gray-600 hover:text-ariwatch-black'}`}
              >
                {t.label}
                {t.count !== undefined && <span className="ms-1.5 text-[10px] opacity-75">({num(t.count)})</span>}
              </button>
            ))}
          </div>

          {tab === 'missing' && (
            <DemandMissingTable items={data.missingWatches} lang={lang} creatingKey={creatingKey} onCreateDraft={(k, p) => void handleCreateDraft(k, p)} />
          )}
          {tab === 'market' && (
            <DemandMarketPanel items={data.marketOpportunities} lang={lang} creatingKey={creatingKey} onCreateDraft={(k, p) => void handleCreateDraft(k, p)} />
          )}
          {tab === 'restock' && (
            <DemandRestockAndBrands restock={data.restockPriorities} brands={data.brandGaps} lang={lang} />
          )}
          {tab === 'requests' && (
            <DemandRequestsTable
              items={data.requests}
              lang={lang}
              creatingKey={creatingKey}
              onCreateDraft={(k, p) => void handleCreateDraft(k, p)}
              onUpdated={() => setRefreshTick(prev => prev + 1)}
            />
          )}
        </>
      )}
    </section>
  );
}
