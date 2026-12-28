"use client";

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../../services/api';
import { DEFAULT_STOREFRONT_CONFIG, mergeStorefrontConfig, type AnalyticsConfig } from '../../../services/store-settings';
import { useAdminRole } from '../AdminAccess';
import { canManage } from '../permissions';

function StatusBadge({ active, fa }: { active: boolean; fa: boolean }) {
  return (
    <span className={`px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase ${active ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-gray-100 text-gray-500 border border-gray-200'}`}>
      {active ? (fa ? 'فعال' : 'Active') : (fa ? 'غیرفعال' : 'Off')}
    </span>
  );
}

export function AnalyticsProvidersPanel({ fa }: { fa: boolean }) {
  const role = useAdminRole();
  const canEdit = canManage(role, 'settings');
  const [form, setForm] = useState<AnalyticsConfig>(DEFAULT_STOREFRONT_CONFIG.analytics);
  const [loading, setLoading] = useState(canEdit);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!canEdit) return;
    setLoading(true); setError('');
    try {
      const res = await apiRequest<{ storefront?: Record<string, unknown> }>('/api/admin/settings', { authenticated: true });
      setForm(mergeStorefrontConfig(res.storefront as any).analytics);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : fa ? 'خواندن تنظیمات آنالیتیکس انجام نشد.' : 'Could not load analytics settings.');
    } finally {
      setLoading(false);
    }
  }, [canEdit, fa]);

  useEffect(() => { void load(); }, [load]);

  if (!canEdit) return null;

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true); setNotice(''); setError('');
    try {
      const res = await apiRequest<{ storefront?: Record<string, unknown> }>('/api/admin/settings', {
        method: 'PUT',
        authenticated: true,
        body: { storefront: { analytics: form } },
      });
      setForm(mergeStorefrontConfig(res.storefront as any).analytics);
      setNotice(fa ? 'تنظیمات سرویس‌های مانیتورینگ ذخیره شد.' : 'Analytics provider settings saved.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : fa ? 'ذخیره تنظیمات انجام نشد.' : 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  }

  const umamiActive = Boolean(form.umamiWebsiteId && form.umamiScriptUrl);
  const extActive = Boolean(form.gaMeasurementId || form.clarityProjectId);
  const safeDashUrl = /^https?:\/\//i.test(form.umamiDashboardUrl) ? form.umamiDashboardUrl : '';

  return (
    <section className="border bg-white p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-serif">{fa ? 'مدیریت هر سه سیستم مانیتورینگ' : 'Monitoring providers'}</h2>
          <p className="text-xs text-gray-500 mt-1">
            {fa ? 'بدون نیاز به بیلد مجدد، شناسه‌های Umami، گوگل آنالیتیکس (GA4) و Clarity را اینجا تنظیم کنید.' : 'Configure internal tracking, Umami, GA4, and Clarity live without rebuilding.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5">{fa ? 'داخلی' : 'Internal'} <StatusBadge active={form.internalEnabled} fa={fa} /></span>
          <span className="inline-flex items-center gap-1.5">Umami <StatusBadge active={umamiActive} fa={fa} /></span>
          <span className="inline-flex items-center gap-1.5">GA4/Clarity <StatusBadge active={extActive} fa={fa} /></span>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">{fa ? 'در حال بارگذاری…' : 'Loading…'}</p>
      ) : (
        <form onSubmit={e => void save(e)} className="space-y-4">
          {error && <p role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs">{error}</p>}
          {notice && <p role="status" className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">{notice}</p>}

          <label className="flex items-center gap-3 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.internalEnabled}
              onChange={e => setForm(prev => ({ ...prev, internalEnabled: e.target.checked }))}
              className="w-4 h-4 accent-[#c8102e]"
            />
            <span>{fa ? 'فعال بودن آنالیتیکس داخلی آری‌واچ (توصیه‌شده برای ترافیک ایران)' : 'Enable first-party AriWatch analytics'}</span>
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <label className="block space-y-1">
              <span className="font-medium text-gray-700">{fa ? 'Umami Website ID (UUID)' : 'Umami Website ID (UUID)'}</span>
              <input dir="ltr" value={form.umamiWebsiteId} onChange={e => setForm(prev => ({ ...prev, umamiWebsiteId: e.target.value }))} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" className="w-full border p-2.5 font-mono" />
            </label>
            <label className="block space-y-1">
              <span className="font-medium text-gray-700">{fa ? 'آدرس اسکریپت Umami' : 'Umami Script URL'}</span>
              <input dir="ltr" value={form.umamiScriptUrl} onChange={e => setForm(prev => ({ ...prev, umamiScriptUrl: e.target.value }))} placeholder="https://analytics.ariwatch.ir/script.js" className="w-full border p-2.5 font-mono" />
            </label>
            <label className="block space-y-1 md:col-span-2">
              <span className="font-medium text-gray-700">{fa ? 'لینک داشبورد Umami (برای دکمه باز کردن مستقیم)' : 'Umami Dashboard URL'}</span>
              <input dir="ltr" value={form.umamiDashboardUrl} onChange={e => setForm(prev => ({ ...prev, umamiDashboardUrl: e.target.value }))} placeholder="https://analytics.ariwatch.ir" className="w-full border p-2.5 font-mono" />
            </label>
            <label className="block space-y-1">
              <span className="font-medium text-gray-700">{fa ? 'شناسه Google Analytics 4' : 'GA4 Measurement ID'}</span>
              <input dir="ltr" value={form.gaMeasurementId} onChange={e => setForm(prev => ({ ...prev, gaMeasurementId: e.target.value }))} placeholder="G-XXXXXXXXXX" className="w-full border p-2.5 font-mono" />
            </label>
            <label className="block space-y-1">
              <span className="font-medium text-gray-700">{fa ? 'شناسه Microsoft Clarity' : 'Microsoft Clarity Project ID'}</span>
              <input dir="ltr" value={form.clarityProjectId} onChange={e => setForm(prev => ({ ...prev, clarityProjectId: e.target.value }))} placeholder="abc123def4" className="w-full border p-2.5 font-mono" />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button type="submit" disabled={saving} className="bg-[#1a1a1a] hover:bg-[#c8102e] text-white px-5 py-2.5 text-xs font-bold tracking-wider uppercase transition-colors disabled:opacity-50">
              {saving ? (fa ? 'در حال ذخیره…' : 'Saving…') : (fa ? 'ذخیره تنظیمات آنالیتیکس' : 'Save Analytics Settings')}
            </button>
            {safeDashUrl && (
              <a href={safeDashUrl} target="_blank" rel="noopener noreferrer" className="border border-[#1a1a1a] px-4 py-2.5 text-xs font-bold tracking-wider uppercase hover:bg-gray-50">
                {fa ? 'باز کردن داشبورد Umami ↗' : 'Open Umami Dashboard ↗'}
              </a>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
