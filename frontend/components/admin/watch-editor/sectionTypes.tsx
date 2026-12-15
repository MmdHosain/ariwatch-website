"use client";

import type { ChangeEvent } from 'react';
import { WatchDraft } from '../watchFormModel';

export interface SectionCommonProps {
  draft: WatchDraft;
  lang: string;
  dict: any;
  onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
  setField: <K extends keyof WatchDraft>(key: K, value: WatchDraft[K]) => void;
  patchForm: (patch: Partial<WatchDraft>) => void;
}

export const fieldClass =
  'w-full border border-gray-200 rounded px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-ariwatch-black disabled:bg-gray-50';
export const labelClass = 'block text-xs font-bold text-ariwatch-black mb-1.5';

export function SectionHeader({
  title,
  subtitle,
  status,
  isFa,
}: {
  title: string;
  subtitle: string;
  status?: 'ok' | 'warning' | 'error';
  isFa?: boolean;
}) {
  const badge =
    status === 'error'
      ? { text: isFa ? 'نیازمند اصلاح' : 'Needs fix', cls: 'bg-red-50 text-red-700 border-red-200' }
      : status === 'warning'
        ? { text: isFa ? 'پیشنهاد تکمیل' : 'Incomplete', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
        : status === 'ok'
          ? { text: isFa ? 'کامل' : 'Complete', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
          : null;

  return (
    <div className="pb-4 border-b border-gray-100 flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="text-base font-bold text-ariwatch-black">{title}</h2>
        <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
      </div>
      {badge && (
        <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${badge.cls}`}>
          {badge.text}
        </span>
      )}
    </div>
  );
}
