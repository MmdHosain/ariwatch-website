"use client";

import { useState } from 'react';
import { submitOriginalWatchRequest } from '../../services/demand';

const QUICK_BRANDS = ['Omega', 'Rolex', 'Tissot', 'Longines', 'Tudor', 'Cartier', 'Seiko', 'Citizen', 'Casio'];

export function OriginalRequestWidget({
  variant,
  lang,
  initialQuery = '',
  source,
}: {
  variant: 'empty' | 'banner';
  lang: string;
  initialQuery?: string;
  source: 'zero_search' | 'catalog_form' | 'pdp_banner';
}) {
  const fa = lang === 'fa';
  const [expanded, setExpanded] = useState(variant === 'empty');
  const [brand, setBrand] = useState('');
  const [modelQuery, setModelQuery] = useState(initialQuery);
  const [budget, setBudget] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [contact, setContact] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const budgetClean = budget.replace(/[^\d]/g, '');
      const res = await submitOriginalWatchRequest({
        brand: brand.trim(),
        modelQuery: modelQuery.trim(),
        budgetToman: budgetClean ? Number(budgetClean) : null,
        customerName: customerName.trim(),
        contact: contact.trim(),
        notes: notes.trim(),
        source,
        lang: fa ? 'fa' : 'en',
      });
      setSubmittedRef(res.id.slice(0, 8).toUpperCase());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : fa ? 'ثبت درخواست انجام نشد.' : 'Could not submit your request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRef) {
    return (
      <div role="status" className="max-w-2xl mx-auto mt-8 border border-emerald-200 bg-emerald-50/70 p-6 text-center">
        <p className="font-serif text-lg text-emerald-900">
          {fa ? 'درخواست تامین ساعت اورجینال شما ثبت شد' : 'Your original watch request has been recorded'}
        </p>
        <p className="text-xs text-emerald-800 mt-2">
          {fa ? 'تیم تامین AriWatch این مدل را بررسی و برای اضافه‌شدن به کاتالوگ اولویت‌بندی می‌کند.' : 'Our sourcing team will review this model for our original catalog.'}
        </p>
        <p className="text-xs font-mono text-emerald-900 mt-3" dir="ltr">REF: {submittedRef}</p>
        <button
          type="button"
          onClick={() => { setSubmittedRef(''); setModelQuery(''); setNotes(''); }}
          className="mt-4 text-xs underline text-emerald-900"
        >
          {fa ? 'ثبت درخواست دیگر' : 'Request another model'}
        </button>
      </div>
    );
  }

  if (variant === 'banner' && !expanded) {
    return (
      <div className="mt-16 border border-gray-200 bg-[#faf9f6] p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="text-center md:text-start">
          <h2 className="font-serif text-lg md:text-xl text-ariwatch-black">
            {fa ? 'دنبال مدل اورجینال خاصی هستید؟' : 'Looking for a specific original watch?'}
          </h2>
          <p className="text-xs md:text-sm text-gray-600 mt-1">
            {fa ? 'برند یا شماره رفرنس مورد نظر را ثبت کنید تا تامین آن را در اولویت قرار دهیم.' : 'Share the brand or reference number so we can prioritize sourcing it.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => { if (!modelQuery && initialQuery) setModelQuery(initialQuery); setExpanded(true); }}
          className="shrink-0 bg-ariwatch-black text-white px-6 py-3 text-xs font-bold tracking-wide hover:bg-ariwatch-red transition-colors"
        >
          {fa ? 'ثبت درخواست تامین اورجینال' : 'Request original watch'}
        </button>
      </div>
    );
  }

  const inputCls = 'w-full border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-ariwatch-black';

  return (
    <div className={`${variant === 'empty' ? 'max-w-2xl mx-auto mt-8 text-start' : 'mt-16'} border border-gray-200 bg-[#faf9f6] p-5 md:p-8`}>
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>
          <h2 className="font-serif text-lg md:text-xl text-ariwatch-black">
            {fa ? 'درخواست تامین ساعت اورجینال' : 'Request an Original Watch'}
          </h2>
          <p className="text-xs text-gray-600 mt-1">
            {fa ? 'مدل‌های درخواستی مستقیماً در گزارش اولویت تامین کاتالوگ AriWatch ثبت می‌شوند.' : 'Requested models are logged directly into our original sourcing queue.'}
          </p>
        </div>
        {variant === 'banner' && (
          <button type="button" onClick={() => setExpanded(false)} className="text-xs text-gray-500 underline">
            {fa ? 'بستن' : 'Close'}
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2 mb-5">
        {QUICK_BRANDS.map(b => (
          <button
            key={b}
            type="button"
            onClick={() => setBrand(b)}
            className={`px-3 py-1 text-xs border transition-colors ${brand === b ? 'bg-ariwatch-black text-white border-ariwatch-black' : 'bg-white text-gray-700 border-gray-300 hover:border-ariwatch-black'}`}
          >
            {b}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <p role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs">{error}</p>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block text-xs font-medium text-gray-700 space-y-1.5">
            <span>{fa ? 'برند (اختیاری اگر در نام مدل باشد)' : 'Brand (optional if in model)'}</span>
            <input value={brand} onChange={e => setBrand(e.target.value)} maxLength={80} placeholder={fa ? 'مثلاً Omega یا تیسوت' : 'e.g. Omega'} className={inputCls} />
          </label>
          <label className="block text-xs font-medium text-gray-700 space-y-1.5">
            <span>{fa ? 'نام مدل یا شماره رفرنس *' : 'Model name or reference *'}</span>
            <input value={modelQuery} onChange={e => setModelQuery(e.target.value)} required minLength={2} maxLength={200} placeholder={fa ? 'مثلاً Speedmaster 310.30.42.50.01.001' : 'e.g. PRX Powermatic 80'} className={inputCls} />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="block text-xs font-medium text-gray-700 space-y-1.5">
            <span>{fa ? 'بودجه تقریبی (تومان)' : 'Approx. budget (Toman)'}</span>
            <input value={budget} onChange={e => setBudget(e.target.value)} inputMode="numeric" placeholder={fa ? 'اختیاری' : 'Optional'} className={inputCls} dir="ltr" />
          </label>
          <label className="block text-xs font-medium text-gray-700 space-y-1.5">
            <span>{fa ? 'نام شما (اختیاری)' : 'Your name (optional)'}</span>
            <input value={customerName} onChange={e => setCustomerName(e.target.value)} maxLength={120} className={inputCls} />
          </label>
          <label className="block text-xs font-medium text-gray-700 space-y-1.5">
            <span>{fa ? 'شماره موبایل یا ایمیل (اختیاری)' : 'Mobile or email (optional)'}</span>
            <input value={contact} onChange={e => setContact(e.target.value)} maxLength={254} placeholder="0912... / email" dir="ltr" className={inputCls} />
          </label>
        </div>

        <label className="block text-xs font-medium text-gray-700 space-y-1.5">
          <span>{fa ? 'توضیحات تکمیلی (رنگ صفحه، نوع بند، ...)' : 'Extra notes (dial color, strap, etc.)'}</span>
          <textarea value={notes} onChange={e => setNotes(e.target.value)} maxLength={1500} rows={2} className={inputCls} />
        </label>

        <div className="flex justify-end">
          <button type="submit" disabled={submitting} className="bg-ariwatch-black text-white px-7 py-3 text-xs font-bold hover:bg-ariwatch-red transition-colors disabled:opacity-50">
            {submitting ? (fa ? 'در حال ثبت…' : 'Submitting…') : (fa ? 'ثبت درخواست ساعت اورجینال' : 'Submit request')}
          </button>
        </div>
      </form>
    </div>
  );
}
