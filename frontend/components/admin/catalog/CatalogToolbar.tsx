"use client";

import { CatalogIssueFilter } from "../../../services/catalog/productHealth";

export function CatalogToolbar({
  statusFilter,
  categoryFilter,
  searchQuery,
  issueFilter,
  isFa,
  categoryAriaLabel,
  onStatusChange,
  onCategoryChange,
  onSearchChange,
  onResetAll,
}: {
  statusFilter: "all" | "draft" | "published";
  categoryFilter: string;
  searchQuery: string;
  issueFilter: CatalogIssueFilter;
  isFa: boolean;
  categoryAriaLabel: string;
  onStatusChange: (status: "all" | "draft" | "published") => void;
  onCategoryChange: (category: string) => void;
  onSearchChange: (query: string) => void;
  onResetAll: () => void;
}) {
  const hasActiveFilter =
    statusFilter !== "all" ||
    categoryFilter !== "all" ||
    issueFilter !== "all" ||
    Boolean(searchQuery.trim());

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {([
          ["all", isFa ? "همه" : "All"],
          ["published", isFa ? "منتشرشده" : "Published"],
          ["draft", isFa ? "پیش‌نویس" : "Draft"],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => onStatusChange(key)}
            className={`px-3 py-1.5 rounded text-xs border transition ${
              statusFilter === key
                ? "bg-ariwatch-black text-white border-ariwatch-black"
                : "bg-white text-gray-700 border-gray-200 hover:border-gray-400"
            }`}
          >
            {label}
          </button>
        ))}

        {hasActiveFilter && (
          <button
            type="button"
            onClick={onResetAll}
            className="px-2.5 py-1.5 rounded text-xs text-ariwatch-red bg-red-50/70 border border-red-200 hover:bg-red-100 transition"
          >
            {isFa ? "پاک کردن فیلترها" : "Reset filters"}
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 flex-1 sm:flex-initial justify-end">
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={isFa ? "جستجو نام، SKU یا شناسه…" : "Search name, SKU or ID…"}
          className="border border-gray-200 rounded px-3 py-1.5 text-xs w-full sm:w-56 focus:outline-none focus:border-ariwatch-black"
        />
        <select
          aria-label={categoryAriaLabel}
          value={categoryFilter}
          onChange={(event) => onCategoryChange(event.target.value)}
          className="border border-gray-200 rounded px-3 py-1.5 text-xs bg-white focus:outline-none focus:border-ariwatch-black"
        >
          <option value="all">{isFa ? "همه دسته‌ها" : "All categories"}</option>
          <option value="original">{isFa ? "اصل" : "Original"}</option>
          <option value="highcopy">{isFa ? "های‌کپی" : "High copy"}</option>
          <option value="custom">{isFa ? "سفارش اختصاصی" : "Custom"}</option>
        </select>
      </div>
    </div>
  );
}
