"use client";

import Link from "next/link";
import { WatchStatus } from "../../../types";

export function WatchEditorHeader({
  lang,
  dict,
  watchId,
  name,
  status,
  isDirty,
  loading,
  onDelete,
}: {
  lang: string;
  dict: any;
  watchId?: string;
  name: string;
  status: WatchStatus;
  isDirty: boolean;
  loading: boolean;
  onDelete: () => void;
}) {
  const isFa = lang === "fa";

  return (
    <div className="bg-white border border-gray-200 rounded-lg px-4 py-3.5 md:px-6 flex flex-wrap items-center justify-between gap-4 md:sticky md:top-4 md:z-20 shadow-sm">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
          <Link href={`/${lang}/admin`} className="hover:text-ariwatch-black underline">
            {isFa ? "← بازگشت به محصولات" : "← Back to products"}
          </Link>
          <span>·</span>
          <span
            className={`inline-block px-2 py-0.5 rounded font-medium ${
              status === "draft"
                ? "bg-amber-100 text-amber-800"
                : "bg-emerald-50 text-emerald-800"
            }`}
          >
            {status === "draft"
              ? isFa ? "پیش‌نویس" : "Draft"
              : isFa ? "منتشرشده" : "Published"}
          </span>
          {isDirty && (
            <span className="inline-block px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-medium">
              {isFa ? "تغییرات ذخیره‌نشده" : "Unsaved changes"}
            </span>
          )}
        </div>
        <h1 className="text-xl md:text-2xl font-serif text-ariwatch-black truncate">
          {name.trim() || (watchId ? dict.admin.edit : dict.admin.addNew)}
        </h1>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {watchId && status !== "draft" && (
          <Link
            href={`/${lang}/watches/${encodeURIComponent(watchId)}`}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-medium text-gray-700 border border-gray-200 rounded px-3 py-2 hover:border-ariwatch-black transition"
          >
            {isFa ? "مشاهده در سایت ↗" : "View live ↗"}
          </Link>
        )}
        {watchId && (
          <button
            type="button"
            onClick={onDelete}
            disabled={loading}
            className="text-xs font-medium text-red-700 hover:underline px-2 py-2 disabled:opacity-50"
          >
            {dict.admin.delete}
          </button>
        )}
        <button
          type="submit"
          disabled={loading}
          className="bg-ariwatch-black text-white px-6 py-2.5 rounded text-xs font-bold hover:bg-black transition disabled:opacity-50"
        >
          {loading ? (isFa ? "در حال ذخیره…" : "Saving…") : dict.admin.save}
        </button>
      </div>
    </div>
  );
}
