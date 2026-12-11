"use client";

import {
  CatalogHealthSummary,
  CatalogIssueFilter,
} from "../../../services/catalog/productHealth";

export function CatalogOverviewBar({
  summary,
  issueFilter,
  statusFilter,
  isFa,
  locale,
  onResetAll,
  onSelectIssue,
}: {
  summary: CatalogHealthSummary;
  issueFilter: CatalogIssueFilter;
  statusFilter: "all" | "draft" | "published";
  isFa: boolean;
  locale: string;
  onResetAll: () => void;
  onSelectIssue: (key: CatalogIssueFilter) => void;
}) {
  const issueChips: { key: CatalogIssueFilter; count: number; label: string }[] = [
    { key: "missing_image", count: summary.missingImage, label: isFa ? "بدون تصویر" : "Missing image" },
    { key: "missing_price", count: summary.missingPrice, label: isFa ? "بدون قیمت" : "Missing price" },
    { key: "out_of_stock", count: summary.outOfStock, label: isFa ? "ناموجود" : "Out of stock" },
    { key: "low_stock", count: summary.lowStock, label: isFa ? "موجودی کم" : "Low stock" },
    { key: "incomplete_details", count: summary.incompleteDetails, label: isFa ? "توضیحات یا ویژگی ناقص" : "Incomplete details" },
    { key: "missing_seo", count: summary.missingSeo, label: isFa ? "بدون سئو" : "Missing SEO" },
    { key: "sale_issue", count: summary.expiredSales, label: isFa ? "تخفیف منقضی یا ناقص" : "Sale needs review" },
    { key: "draft", count: summary.drafts, label: isFa ? "پیش‌نویس" : "Drafts" },
  ];
  const activeIssueChips = issueChips.filter((chip) => chip.count > 0);
  const healthyPct = summary.total > 0 ? Math.round((summary.healthy / summary.total) * 100) : 0;
  const stockAlertsCount = summary.outOfStock + summary.lowStock;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={onResetAll}
          className={`text-start bg-white border rounded-lg p-4 transition ${
            issueFilter === "all" && statusFilter === "all"
              ? "border-ariwatch-black ring-1 ring-ariwatch-black"
              : "border-gray-200 hover:border-gray-300"
          }`}
        >
          <p className="text-xs text-gray-500">{isFa ? "کل محصولات" : "Total products"}</p>
          <p className="text-2xl font-bold text-ariwatch-black mt-1">
            {summary.total.toLocaleString(locale)}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            {isFa
              ? `${summary.published.toLocaleString(locale)} منتشرشده · ${summary.drafts.toLocaleString(locale)} پیش‌نویس`
              : `${summary.published.toLocaleString(locale)} published · ${summary.drafts.toLocaleString(locale)} drafts`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSelectIssue("needs_attention")}
          className={`text-start bg-white border rounded-lg p-4 transition ${
            issueFilter === "needs_attention"
              ? "border-ariwatch-red ring-1 ring-ariwatch-red"
              : "border-gray-200 hover:border-gray-300"
          }`}
        >
          <p className="text-xs text-gray-500">{isFa ? "نیازمند اصلاح" : "Needs fixing"}</p>
          <p
            className={`text-2xl font-bold mt-1 ${
              summary.needsAttention > 0 ? "text-amber-700" : "text-emerald-700"
            }`}
          >
            {summary.needsAttention.toLocaleString(locale)}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            {summary.needsAttention > 0
              ? isFa ? "کلیک برای مشاهده موارد ناقص" : "Click to inspect incomplete items"
              : isFa ? "همه محصولات مرتب هستند" : "All products look complete"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSelectIssue("stock_alert")}
          className={`text-start bg-white border rounded-lg p-4 transition ${
            issueFilter === "stock_alert"
              ? "border-ariwatch-black ring-1 ring-ariwatch-black"
              : "border-gray-200 hover:border-gray-300"
          }`}
        >
          <p className="text-xs text-gray-500">{isFa ? "هشدار موجودی" : "Stock alerts"}</p>
          <p
            className={`text-2xl font-bold mt-1 ${
              summary.outOfStock > 0
                ? "text-ariwatch-red"
                : stockAlertsCount > 0
                  ? "text-amber-700"
                  : "text-ariwatch-black"
            }`}
          >
            {stockAlertsCount.toLocaleString(locale)}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            {isFa
              ? `${summary.outOfStock.toLocaleString(locale)} ناموجود · ${summary.lowStock.toLocaleString(locale)} موجودی کم`
              : `${summary.outOfStock.toLocaleString(locale)} out · ${summary.lowStock.toLocaleString(locale)} low`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSelectIssue("healthy")}
          className={`text-start bg-white border rounded-lg p-4 transition ${
            issueFilter === "healthy"
              ? "border-emerald-700 ring-1 ring-emerald-700"
              : "border-gray-200 hover:border-gray-300"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-gray-500">{isFa ? "سالم و کامل" : "Ready & complete"}</p>
            <span className="text-[11px] font-semibold text-emerald-700">
              {healthyPct.toLocaleString(locale)}%
            </span>
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-1">
            {summary.healthy.toLocaleString(locale)}
          </p>
          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden mt-2">
            <div className="h-full bg-emerald-600 transition-all" style={{ width: `${healthyPct}%` }} />
          </div>
        </button>
      </div>

      {activeIssueChips.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg px-3.5 py-2.5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-gray-600 me-1">
            {isFa ? "موارد نیازمند بررسی:" : "Needs attention:"}
          </span>
          {activeIssueChips.map((chip) => {
            const active = issueFilter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => onSelectIssue(chip.key)}
                className={`px-3 py-1 rounded-full text-xs border transition flex items-center gap-1.5 ${
                  active
                    ? "bg-ariwatch-black text-white border-ariwatch-black"
                    : "bg-gray-50 text-gray-700 border-gray-200 hover:border-gray-400"
                }`}
              >
                <span>{chip.label}</span>
                <span
                  className={`text-[11px] font-semibold px-1.5 rounded-full ${
                    active ? "bg-white/20 text-white" : "bg-white text-gray-600 border border-gray-200"
                  }`}
                >
                  {chip.count.toLocaleString(locale)}
                </span>
              </button>
            );
          })}
          {issueFilter !== "all" && (
            <button
              type="button"
              onClick={() => onSelectIssue("all")}
              className="text-xs text-ariwatch-red hover:underline ms-auto"
            >
              {isFa ? "نمایش همه" : "Show all"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
