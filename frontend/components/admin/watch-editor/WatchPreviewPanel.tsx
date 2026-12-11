"use client";

import { useState } from 'react';
import {
  draftToPreviewWatch,
  WatchEditorSection,
  WatchHealthReport,
} from '../../../services/catalog/productHealth';
import { WatchDraft } from '../watchFormModel';
import { CardPreview } from './previews/CardPreview';
import { PdpPreview } from './previews/PdpPreview';
import { SalePreview } from './previews/SalePreview';
import { ComparePreview } from './previews/ComparePreview';
import { BlogEmbedPreview } from './previews/BlogEmbedPreview';
import { SeoPreview } from './previews/SeoPreview';
import { WatchReadinessCard } from './WatchReadinessCard';

export type PreviewMode = 'card' | 'pdp' | 'sale' | 'compare' | 'blog' | 'seo';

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
    Number.isFinite(startMs) && Number.isFinite(endMs) && startMs < endMs && startMs > Date.now();
  const previewNow = simulateActiveSale && hasFutureWindow ? startMs + 1000 : Date.now();

  const modes: { id: PreviewMode; label: string }[] = [
    { id: 'card', label: isFa ? 'کارت فروشگاه' : 'Store Card' },
    { id: 'pdp', label: isFa ? 'صفحه محصول' : 'Product Page' },
    { id: 'sale', label: isFa ? 'پیشنهاد ویژه' : 'Limited Offer' },
    { id: 'compare', label: isFa ? 'مقایسه' : 'Compare' },
    { id: 'blog', label: isFa ? 'کارت مجله' : 'Blog Card' },
    { id: 'seo', label: isFa ? 'گوگل و سئو' : 'Google & SEO' },
  ];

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

        <div
          className="flex flex-wrap gap-1.5"
          role="tablist"
          aria-label={isFa ? 'حالت‌های پیش‌نمایش' : 'Preview modes'}
        >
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
            <CardPreview watch={previewWatch} lang={lang} dict={dict} isFa={isFa} previewNow={previewNow} />
          )}
          {mode === 'pdp' && (
            <PdpPreview watch={previewWatch} lang={lang} dict={dict} isFa={isFa} previewNow={previewNow} />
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
            <ComparePreview watch={previewWatch} lang={lang} dict={dict} isFa={isFa} previewNow={previewNow} />
          )}
          {mode === 'blog' && (
            <BlogEmbedPreview watch={previewWatch} lang={lang} isFa={isFa} previewNow={previewNow} />
          )}
          {mode === 'seo' && (
            <SeoPreview watch={previewWatch} lang={lang} isFa={isFa} />
          )}
        </div>
      </div>

      <WatchReadinessCard
        health={health}
        isFa={isFa}
        locale={locale}
        onSelectSection={onSelectSection}
      />
    </div>
  );
}
