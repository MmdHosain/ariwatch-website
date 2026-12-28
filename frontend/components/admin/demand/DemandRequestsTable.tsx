"use client";

import { useState } from 'react';
import Link from 'next/link';
import type { DemandRequestItem, DemandStatus } from './types';
import { updateDemandRequest, type CreateDraftFromDemandPayload } from '../../../services/demand';

const STATUS_OPTIONS: { value: DemandStatus; fa: string; en: string }[] = [
  { value: 'new', fa: 'جدید', en: 'New' },
  { value: 'reviewing', fa: 'در حال بررسی', en: 'Reviewing' },
  { value: 'sourcing', fa: 'در حال تامین', en: 'Sourcing' },
  { value: 'added', fa: 'اضافه‌شده', en: 'Added' },
  { value: 'archived', fa: 'آرشیو', en: 'Archived' },
];

const SOURCE_LABELS: Record<string, { fa: string; en: string }> = {
  zero_search: { fa: 'جست‌وجوی بی‌نتیجه', en: 'Zero search' },
  catalog_form: { fa: 'بنر کاتالوگ', en: 'Catalog form' },
  pdp_banner: { fa: 'صفحه محصول', en: 'PDP banner' },
};

export function DemandRequestsTable({
  items,
  lang,
  creatingKey,
  onCreateDraft,
  onUpdated,
}: {
  items: DemandRequestItem[];
  lang: string;
  creatingKey: string;
  onCreateDraft: (key: string, payload: CreateDraftFromDemandPayload) => void;
  onUpdated: () => void;
}) {
  const fa = lang === 'fa';
  const num = (n: number) => n.toLocaleString(fa ? 'fa-IR' : 'en-US');
  const [updatingId, setUpdatingId] = useState('');
  const [error, setError] = useState('');

  const handleStatusChange = async (id: string, status: DemandStatus) => {
    setUpdatingId(id);
    setError('');
    try {
      await updateDemandRequest(id, { status });
      onUpdated();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : fa ? 'تغییر وضعیت انجام نشد.' : 'Could not update status.');
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <div className="bg-white border border-gray-200 overflow-hidden">
      <div className="p-4 border-b bg-gray-50 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-serif text-ariwatch-black">
          {fa ? 'مدیریت درخواست‌های مستقیم مشتریان' : 'Direct customer sourcing requests'}
        </h2>
        <span className="text-xs text-gray-500">{num(items.length)} {fa ? 'درخواست' : 'requests'}</span>
      </div>
      {error && <p role="alert" className="m-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs">{error}</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-gray-50/70 text-gray-600 border-b">
            <tr>
              {(fa
                ? ['تاریخ', 'برند / مدل', 'بودجه', 'مشتری / تماس', 'منبع', 'وضعیت', 'اقدام']
                : ['Date', 'Brand / Model', 'Budget', 'Customer / Contact', 'Source', 'Status', 'Action']
              ).map(col => (
                <th key={col} className="p-3 text-start font-medium whitespace-nowrap">{col}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.map(item => {
              const src = SOURCE_LABELS[item.source] || { fa: item.source, en: item.source };
              const busyKey = `req:${item.id}`;
              const busy = creatingKey === busyKey;
              return (
                <tr key={item.id} className="hover:bg-gray-50/60 align-top">
                  <td className="p-3 whitespace-nowrap text-gray-500">
                    {new Date(item.createdAt).toLocaleDateString(fa ? 'fa-IR' : 'en-US')}
                  </td>
                  <td className="p-3 min-w-[210px]">
                    <p className="font-medium text-ariwatch-black">{item.brand} — {item.modelQuery}</p>
                    {item.referenceCode && <p className="text-[11px] font-mono text-gray-500 mt-0.5" dir="ltr">{item.referenceCode}</p>}
                    {item.notes && <p className="text-[11px] text-gray-600 mt-1 whitespace-pre-wrap">{item.notes}</p>}
                  </td>
                  <td className="p-3 whitespace-nowrap tabular-nums">
                    {item.budgetToman ? `${num(item.budgetToman)} ${fa ? 'تومان' : 'IRT'}` : '—'}
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    {item.customerName && <p className="text-gray-800">{item.customerName}</p>}
                    {item.contact ? <p className="font-mono text-[11px] text-gray-600" dir="ltr">{item.contact}</p> : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="p-3 whitespace-nowrap text-gray-600">{fa ? src.fa : src.en}</td>
                  <td className="p-3 whitespace-nowrap">
                    <select
                      aria-label={fa ? 'وضعیت درخواست' : 'Request status'}
                      value={item.status}
                      disabled={updatingId === item.id}
                      onChange={e => void handleStatusChange(item.id, e.target.value as DemandStatus)}
                      className="border border-gray-300 bg-white px-2 py-1 text-xs outline-none focus:border-ariwatch-black disabled:opacity-50"
                    >
                      {STATUS_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{fa ? opt.fa : opt.en}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    {item.linkedWatchId ? (
                      <Link href={`/${lang}/admin/watches/new?id=${encodeURIComponent(item.linkedWatchId)}`} className="underline text-ariwatch-black hover:text-ariwatch-red">
                        {fa ? 'ویرایش پیش‌نویس' : 'Edit draft'}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onCreateDraft(busyKey, {
                          brand: item.brand,
                          modelQuery: item.modelQuery,
                          referenceCode: item.referenceCode,
                          requestIds: [item.id],
                          normalizedKey: item.normalizedKey,
                        })}
                        className="px-2.5 py-1 text-[11px] bg-ariwatch-black text-white hover:bg-ariwatch-red transition-colors disabled:opacity-50"
                      >
                        {busy ? '…' : (fa ? '+ پیش‌نویس' : '+ Draft')}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {!items.length && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-gray-500">
                  {fa ? 'هنوز درخواست مستقیمی ثبت نشده است.' : 'No direct sourcing requests yet.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
