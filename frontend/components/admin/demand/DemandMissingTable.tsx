"use client";

import Link from 'next/link';
import type { MissingWatchItem } from './types';
import type { CreateDraftFromDemandPayload } from '../../../services/demand';

const STATUS_BADGE: Record<MissingWatchItem['status'], { fa: string; en: string; cls: string }> = {
  new: { fa: 'جدید', en: 'New', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  sourcing: { fa: 'در حال تامین', en: 'Sourcing', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  added: { fa: 'اضافه‌شده', en: 'Added', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

export function DemandMissingTable({
  items,
  lang,
  creatingKey,
  onCreateDraft,
}: {
  items: MissingWatchItem[];
  lang: string;
  creatingKey: string;
  onCreateDraft: (key: string, payload: CreateDraftFromDemandPayload) => void;
}) {
  const fa = lang === 'fa';
  const num = (n: number) => n.toLocaleString(fa ? 'fa-IR' : 'en-US');

  return (
    <div className="bg-white border border-gray-200 overflow-hidden">
      <div className="p-4 border-b bg-gray-50 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-serif text-ariwatch-black">
          {fa ? 'مدل‌های غایب بر اساس تقاضای واقعی مشتریان' : 'Missing original watches ranked by customer demand'}
        </h2>
        <span className="text-xs text-gray-500">
          {fa ? 'امتیاز = جست‌وجو × ۳ + درخواست مستقیم × ۵ + کانسیرژ × ۴' : 'Score = unique searchers×2 + searches + requests×5 + concierge×4'}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-gray-50/70 text-gray-600 border-b">
            <tr>
              {(fa
                ? ['امتیاز', 'برند', 'مدل / رفرنس', 'سرچ بی‌نتیجه', 'درخواست مستقیم', 'کانسیرژ', 'میانگین بودجه', 'وضعیت', 'اقدام']
                : ['Score', 'Brand', 'Model / Ref', 'Zero Searches', 'Requests', 'Concierge', 'Avg Budget', 'Status', 'Action']
              ).map(col => (
                <th key={col} className="p-3 text-start font-medium whitespace-nowrap">{col}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.map(item => {
              const badge = STATUS_BADGE[item.status];
              const busy = creatingKey === item.normalizedKey;
              return (
                <tr key={item.normalizedKey} className="hover:bg-gray-50/60">
                  <td className="p-3 whitespace-nowrap">
                    <span className="inline-block px-2 py-0.5 bg-[#1a1a1a] text-white font-mono text-[11px]">{num(item.demandScore)}</span>
                  </td>
                  <td className="p-3 font-medium whitespace-nowrap">{item.brand}</td>
                  <td className="p-3 min-w-[200px]">
                    <p className="font-medium text-ariwatch-black">{item.modelLabel}</p>
                    {item.referenceCode && <p className="text-[11px] font-mono text-gray-500 mt-0.5" dir="ltr">{item.referenceCode}</p>}
                  </td>
                  <td className="p-3 tabular-nums whitespace-nowrap">
                    {num(item.zeroResultSearches)}
                    <span className="text-gray-400 ms-1">({num(item.uniqueSearchers)})</span>
                  </td>
                  <td className="p-3 tabular-nums whitespace-nowrap">{num(item.directRequests)}</td>
                  <td className="p-3 tabular-nums whitespace-nowrap">{num(item.conciergeRequests)}</td>
                  <td className="p-3 tabular-nums whitespace-nowrap">
                    {item.avgBudgetToman ? `${num(item.avgBudgetToman)} ${fa ? 'تومان' : 'IRT'}` : '—'}
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <span className={`px-2 py-0.5 text-[10px] border ${badge.cls}`}>{fa ? badge.fa : badge.en}</span>
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    {item.linkedWatchId ? (
                      <Link
                        href={`/${lang}/admin/watches/new?id=${encodeURIComponent(item.linkedWatchId)}`}
                        className="inline-block px-3 py-1.5 text-[11px] border border-gray-300 bg-white hover:border-ariwatch-black"
                      >
                        {item.status === 'added'
                          ? (fa ? 'مشاهده محصول' : 'View product')
                          : (fa ? 'تکمیل پیش‌نویس' : 'Edit draft')}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onCreateDraft(item.normalizedKey, {
                          brand: item.brand,
                          modelQuery: item.modelLabel,
                          referenceCode: item.referenceCode,
                          requestIds: item.requestIds,
                          normalizedKey: item.normalizedKey,
                        })}
                        className="px-3 py-1.5 text-[11px] font-medium bg-ariwatch-black text-white hover:bg-ariwatch-red transition-colors disabled:opacity-50"
                      >
                        {busy
                          ? (fa ? 'در حال ساخت…' : 'Creating…')
                          : (fa ? '+ ساخت پیش‌نویس اورجینال' : '+ Create original draft')}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {!items.length && (
              <tr>
                <td colSpan={9} className="p-8 text-center text-gray-500">
                  {fa ? 'هنوز تقاضای مشتریان برای مدل غایب ثبت نشده است. از تب «فرصت‌های بازار» برای شروع تکمیل کاتالوگ استفاده کنید.' : 'No unmet customer demand recorded yet. Check the Market Opportunities tab to seed your original catalog.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
