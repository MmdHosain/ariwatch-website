"use client";

import { useState } from 'react';
import { createCompetitorSignal, deleteCompetitorSignal } from '../../../services/marketing';
import type { CompetitorSignalItem, CompetitorSignalKind, CompetitorSourceType } from './types';

export function SignalIntakeForm({
  signals,
  lang,
  onChanged,
}: {
  signals: CompetitorSignalItem[];
  lang: string;
  onChanged: () => void;
}) {
  const fa = lang === 'fa';
  const num = (n: number) => n.toLocaleString(fa ? 'fa-IR' : 'en-US');
  const [sourceName, setSourceName] = useState('');
  const [sourceType, setSourceType] = useState<CompetitorSourceType>('competitor_store');
  const [signalKind, setSignalKind] = useState<CompetitorSignalKind>('competitor_bestseller');
  const [brand, setBrand] = useState('');
  const [modelName, setModelName] = useState('');
  const [referenceCode, setReferenceCode] = useState('');
  const [priceToman, setPriceToman] = useState('');
  const [priceUsd, setPriceUsd] = useState('');
  const [popularityScore, setPopularityScore] = useState('75');
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(''); setMessage('');
    try {
      await createCompetitorSignal({
        sourceName: sourceName.trim(),
        sourceType,
        signalKind,
        brand: brand.trim(),
        modelName: modelName.trim(),
        referenceCode: referenceCode.trim(),
        priceToman: priceToman.trim() ? Number(priceToman.replace(/[^\d]/g, '')) : null,
        priceUsd: priceUsd.trim() ? Number(priceUsd) : null,
        popularityScore: Number(popularityScore) || 60,
        url: url.trim(),
        notes: notes.trim(),
      });
      setModelName(''); setReferenceCode(''); setPriceToman(''); setPriceUsd(''); setUrl(''); setNotes('');
      setMessage(fa ? 'سیگنال با موفقیت ثبت شد.' : 'Signal saved.');
      onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : fa ? 'ثبت سیگنال انجام نشد.' : 'Could not save signal.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    setError('');
    try {
      await deleteCompetitorSignal(id);
      onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : fa ? 'حذف انجام نشد.' : 'Could not delete signal.');
    }
  };

  const inputCls = 'w-full border border-gray-300 bg-white px-3 py-2 text-xs outline-none focus:border-ariwatch-black';

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="bg-white border border-gray-200 p-5 space-y-4">
        <h2 className="text-sm font-serif text-ariwatch-black">{fa ? 'ثبت سیگنال جدید از رقیب، مارکت‌پلیس یا ترند بازار' : 'Log competitor or market trend signal'}</h2>
        {error && <p role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs">{error}</p>}
        {message && <p role="status" className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">{message}</p>}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="block text-xs space-y-1"><span>{fa ? 'نام منبع / رقیب *' : 'Source name *'}</span><input required value={sourceName} onChange={e => setSourceName(e.target.value)} placeholder="IranTimer / Torob / Google" className={inputCls} /></label>
          <label className="block text-xs space-y-1"><span>{fa ? 'نوع منبع' : 'Source type'}</span>
            <select value={sourceType} onChange={e => setSourceType(e.target.value as CompetitorSourceType)} className={inputCls}>
              <option value="competitor_store">{fa ? 'فروشگاه رقیب' : 'Competitor store'}</option>
              <option value="marketplace">{fa ? 'مارکت‌پلیس (ترب/دیجی‌کالا)' : 'Marketplace'}</option>
              <option value="search_trend">{fa ? 'ترند جست‌وجو (گوگل)' : 'Search trend'}</option>
              <option value="social_trend">{fa ? 'شبکه اجتماعی (اینستاگرام)' : 'Social trend'}</option>
              <option value="global_dealer">{fa ? 'دیلر جهانی' : 'Global dealer'}</option>
            </select>
          </label>
          <label className="block text-xs space-y-1"><span>{fa ? 'نوع سیگنال' : 'Signal kind'}</span>
            <select value={signalKind} onChange={e => setSignalKind(e.target.value as CompetitorSignalKind)} className={inputCls}>
              <option value="competitor_bestseller">{fa ? 'پرفروش رقیب' : 'Competitor bestseller'}</option>
              <option value="competitor_price">{fa ? 'قیمت رقیب' : 'Competitor price'}</option>
              <option value="trending_keyword">{fa ? 'کلمه کلیدی داغ' : 'Trending keyword'}</option>
              <option value="social_buzz">{fa ? 'بازخورد اجتماعی' : 'Social buzz'}</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="block text-xs space-y-1"><span>{fa ? 'برند *' : 'Brand *'}</span><input value={brand} onChange={e => setBrand(e.target.value)} placeholder="Rolex / Omega / Tissot" className={inputCls} /></label>
          <label className="block text-xs space-y-1"><span>{fa ? 'نام مدل یا عبارت ترند *' : 'Model or keyword *'}</span><input required value={modelName} onChange={e => setModelName(e.target.value)} className={inputCls} /></label>
          <label className="block text-xs space-y-1"><span>{fa ? 'شماره رفرنس' : 'Reference code'}</span><input value={referenceCode} onChange={e => setReferenceCode(e.target.value)} dir="ltr" className={inputCls} /></label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <label className="block text-xs space-y-1"><span>{fa ? 'قیمت تومان' : 'Price (Toman)'}</span><input value={priceToman} onChange={e => setPriceToman(e.target.value)} inputMode="numeric" dir="ltr" className={inputCls} /></label>
          <label className="block text-xs space-y-1"><span>{fa ? 'قیمت دلار' : 'Price (USD)'}</span><input value={priceUsd} onChange={e => setPriceUsd(e.target.value)} inputMode="decimal" dir="ltr" className={inputCls} /></label>
          <label className="block text-xs space-y-1"><span>{fa ? 'امتیاز محبوبیت (۱ تا ۱۰۰)' : 'Popularity (1-100)'}</span><input type="number" min={1} max={100} value={popularityScore} onChange={e => setPopularityScore(e.target.value)} className={inputCls} /></label>
          <label className="block text-xs space-y-1"><span>{fa ? 'لینک HTTPS' : 'HTTPS URL'}</span><input type="url" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://" dir="ltr" className={inputCls} /></label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <input value={notes} onChange={e => setNotes(e.target.value)} placeholder={fa ? 'یادداشت اختیاری…' : 'Optional notes…'} className={`${inputCls} md:flex-1`} />
          <button type="submit" disabled={busy} className="bg-ariwatch-black text-white px-6 py-2 text-xs font-bold hover:bg-ariwatch-red transition-colors disabled:opacity-50">
            {busy ? '…' : (fa ? 'ثبت سیگنال' : 'Save signal')}
          </button>
        </div>
      </form>

      <div className="bg-white border border-gray-200 overflow-hidden">
        <div className="p-4 border-b bg-gray-50">
          <h3 className="text-sm font-serif text-ariwatch-black">{fa ? 'سیگنال‌های اخیر ثبت‌شده' : 'Recent tracked signals'}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-gray-50/70 text-gray-600 border-b">
              <tr>{(fa ? ['منبع', 'برند / مدل', 'قیمت', 'امتیاز', 'حذف'] : ['Source', 'Brand / Model', 'Price', 'Score', 'Delete']).map(c => <th key={c} className="p-3 text-start font-medium">{c}</th>)}</tr>
            </thead>
            <tbody className="divide-y">
              {signals.map(s => (
                <tr key={s.id} className="hover:bg-gray-50/60">
                  <td className="p-3 whitespace-nowrap">{s.sourceName}<span className="block text-[10px] text-gray-400">{s.signalKind}</span></td>
                  <td className="p-3"><strong>{s.brand}</strong> — {s.modelName}{s.referenceCode && <span className="block font-mono text-[10px] text-gray-500" dir="ltr">{s.referenceCode}</span>}</td>
                  <td className="p-3 tabular-nums whitespace-nowrap">{s.priceToman ? `${num(s.priceToman)} ${fa ? 'تومان' : 'IRT'}` : s.priceUsd ? `$${s.priceUsd}` : '—'}</td>
                  <td className="p-3 font-mono">{s.popularityScore}</td>
                  <td className="p-3"><button type="button" onClick={() => void remove(s.id)} className="text-red-700 hover:underline">{fa ? 'حذف' : 'Delete'}</button></td>
                </tr>
              ))}
              {!signals.length && <tr><td colSpan={5} className="p-6 text-center text-gray-500">{fa ? 'هنوز سیگنالی ثبت نشده است.' : 'No signals recorded yet.'}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
