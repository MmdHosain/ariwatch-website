"use client";

import { useState } from 'react';
import {
  draftToPreviewWatch,
  WatchEditorSection,
  WatchHealthReport,
} from '../../../services/catalog/productHealth';
import { WatchDraft } from '../watchFormModel';
import {
  CardPreview,
  ComparePreview,
  PdpPreview,
  SalePreview,
  SeoPreview,
} from './PreviewViews';

export type PreviewMode = 'card' | 'pdp' | 'sale' | 'compare' | 'seo';

export function WatchPreviewPanel({
  draft,
  watchId,
  lang,
  dict,
  health,
  onSelectSection,
}: {
  draft: WatchDraft;
  watchId?: string;
  lang: string;
  dict: any;
  health: WatchHealthReport;
  onSelectSection: (section: WatchEditorSection) => void;
}) {
  const isFa = lang === 'fa';
  const locale = isFa ? 'fa-IR' : 'en-US';
  const [mode, setMode] = useState<PreviewMode>('card');
  const [simulateActiveSale, setSimulateActiveSale] = useState(false);

  const previewWatch = draftToPreviewWatch(draft, watchId || 'preview-watch');
  const startMs = previewWatch.saleStartsAt ? Date.parse(previewWatch.saleStartsAt) : Number.NaN;
  const endMs = previewWatch.saleEndsAt ? Date.parse(previewWatch.saleEndsAt) : Number.NaN;
  const hasFutureWindow =
    Number.isFinite(startMs) &&
    Number.isFinite(endMs) &&
    startMs < endMs &&
    startMs > Date.now();
  const previewNow = simulateActiveSale && hasFutureWindow ? startMs + 1000 : Date.now();

  const modes: { id: PreviewMode; label: string }[] = [
    { id: 'card', label: isFa ? 'کارت فروشگاه' : 'Store Card' },
    { id: 'pdp', label: isFa ? 'صفحه محصول' : 'Product Page' },
    { id: 'sale', label: isFa ? 'پیشنهاد ویژه' : 'Limited Offer' },
    { id: 'compare', label: isFa ? 'مقایسه' : 'Compare' },
    { id: 'seo', label: isFa ? 'گوگل و سئو' : 'Google & SEO' },
  ];

  const actionableIssues = health.issues.filter((issue) => issue.severity !== 'info');

  return (
    <div className="space-y-4">
      <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-ariwatch-black">
              {isFa ? 'پیش‌نمایش زنده در سایت' : 'Live storefront preview'}
            </h2>
            <p className="text-[11px] text-gray-500">
              {isFa
                ? 'نمای مشتری در بخش‌های مختلف سایت همزمان با ویرایش به‌روز می‌شود.'
                : 'Updates live as you edit across all customer views.'}
            </p>
          </div>
          {hasFutureWindow && (
            <label className="inline-flex items-center gap-1.5 text-[11px] text-gray-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={simulateActiveSale}
                onChange={(event) => setSimulateActiveSale(event.target.checked)}
                className="accent-ariwatch-red"
              />
              <span>{isFa ? 'شبیه‌سازی تخفیف' : 'Simulate sale'}</span>
            </label>
          )}
        </div>

        {draft.status === 'draft' && (
          <div className="bg-amber-50 border border-amber-200 rounded px-3 py-2 text-[11px] text-amber-800">
            {isFa
              ? 'حالت پیش‌نویس: این نما فقط برای بررسی شماست و هنوز در فروشگاه عمومی نمایش داده نمی‌شود.'
              : 'Draft mode: previewing only — hidden from public storefront until published.'}
          </div>
        )}

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={isFa ? 'حالت‌های پیش‌نمایش' : 'Preview modes'}>
          {modes.map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(tab.id)}
                className={`px-2.5 py-1.5 rounded text-xs transition ${
                  active
                    ? 'bg-ariwatch-black text-white font-semibold'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="bg-gray-50 border border-gray-200/80 rounded-lg p-3">
          {mode === 'card' && (
            <CardPreview
              watch={previewWatch}
              lang={lang}
              dict={dict}
              isFa={isFa}
              previewNow={previewNow}
            />
          )}
          {mode === 'pdp' && (
            <PdpPreview
              watch={previewWatch}
              lang={lang}
              dict={dict}
              isFa={isFa}
              previewNow={previewNow}
            />
          )}
          {mode === 'sale' && (
            <SalePreview
              watch={previewWatch}
              lang={lang}
              dict={dict}
              isFa={isFa}
              previewNow={previewNow}
              onJumpToSection={onSelectSection}
            />
          )}
          {mode === 'compare' && (
            <ComparePreview
              watch={previewWatch}
              lang={lang}
              dict={dict}
              isFa={isFa}
              previewNow={previewNow}
            />
          )}
          {mode === 'seo' && (
            <SeoPreview watch={previewWatch} lang={lang} isFa={isFa} />
          )}
        </div>
      </div>

      {/* Live Health Checklist */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-ariwatch-black">
            {isFa ? 'وضعیت تکمیل و اصلاح محصول' : 'Product readiness check'}
          </h3>
          <span
            className={`text-xs font-bold ${
              health.score === 100
                ? 'text-emerald-700'
                : health.errorCount > 0
                  ? 'text-red-700'
                  : 'text-amber-700'
            }`}
          >
            {health.score.toLocaleString(locale)}%
          </span>
        </div>

        <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all ${
              health.errorCount > 0
                ? 'bg-ariwatch-red'
                : health.warningCount > 0
                  ? 'bg-amber-500'
                  : 'bg-emerald-600'
            }`}
            style={{ width: `${health.score}%` }}
          />
        </div>

        {actionableIssues.length === 0 ? (
          <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-3 py-2">
            {isFa
              ? 'تمام اطلاعات ضروری و تکمیلی آماده انتشار است ✓'
              : 'All essential and recommended details look ready ✓'}
          </p>
        ) : (
          <div className="space-y-1.5">
            <p className="text-[11px] text-gray-500">
              {isFa
                ? 'برای اصلاح هر مورد، روی آن کلیک کنید تا مستقیم به بخش مربوطه بروید:'
                : 'Click any item to jump straight to that section:'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {actionableIssues.map((issue) => (
                <button
                  key={issue.code}
                  type="button"
                  onClick={() => onSelectSection(issue.section)}
                  title={isFa ? issue.detailFa : issue.detailEn}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium border transition ${
                    issue.severity === 'error'
                      ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                      : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                  }`}
                >
                  {isFa ? issue.labelFa : issue.labelEn}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
