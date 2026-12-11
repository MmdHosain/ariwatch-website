"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Watch } from "../../types";
import { watchService } from "../../services/watch.service";
import { formatPrice } from "../../services/format";
import { productStock, saleActive } from "../../services/catalog/pricing";
import { localMediaUrl } from "../../services/media";
import {
  CatalogIssueFilter,
  evaluateWatchHealth,
  isValidImageReference,
  summarizeCatalogHealth,
  WatchHealthReport,
  watchMatchesIssueFilter,
} from "../../services/catalog/productHealth";

function ProductThumb({ watch, isFa }: { watch: Watch; isFa: boolean }) {
  const [broken, setBroken] = useState(false);
  const validRef = isValidImageReference(watch.imageUrl);
  const src = validRef ? localMediaUrl(watch.imageUrl) : "";

  if (!src || broken) {
    return (
      <div
        className="w-12 h-12 rounded-md border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center shrink-0 text-[10px] text-gray-400 text-center px-1"
        title={isFa ? "بدون تصویر معتبر" : "No valid image"}
      >
        {isFa ? "بی‌تصویر" : "No img"}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={watch.name}
      onError={() => setBroken(true)}
      className="w-12 h-12 rounded-md object-cover border border-gray-200 bg-gray-50 shrink-0"
    />
  );
}

export function AdminCatalog({ lang, dict }: { lang: string; dict: any }) {
  const isFa = lang === "fa";
  const locale = isFa ? "fa-IR" : "en-US";
  const [watches, setWatches] = useState<Watch[]>([]);
  const [issueFilter, setIssueFilter] = useState<CatalogIssueFilter>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "draft" | "published">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setWatches(await watchService.getAllAdmin());
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : isFa
            ? "بارگذاری محصولات انجام نشد."
            : "Could not load products.",
      );
    } finally {
      setLoading(false);
    }
  }, [isFa]);

  useEffect(() => {
    void load();
  }, [load]);

  const deleteWatch = async (watch: Watch) => {
    if (
      !window.confirm(
        isFa
          ? `«${watch.name}» از فروشگاه حذف شود؟`
          : `Delete “${watch.name}” from the catalog?`,
      )
    ) {
      return;
    }
    setDeleting(watch.id);
    setError("");
    try {
      await watchService.delete(watch.id);
      setWatches((current) => current.filter((item) => item.id !== watch.id));
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : isFa
            ? "حذف محصول انجام نشد."
            : "Could not delete the product.",
      );
    } finally {
      setDeleting(null);
    }
  };

  const summary = useMemo(() => summarizeCatalogHealth(watches, now), [watches, now]);

  const reportsById = useMemo(() => {
    const map = new Map<string, WatchHealthReport>();
    for (const watch of watches) {
      map.set(watch.id, evaluateWatchHealth(watch, now));
    }
    return map;
  }, [watches, now]);

  const visible = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return watches.filter((watch) => {
      if (statusFilter !== "all" && (watch.status || "published") !== statusFilter) return false;
      if (categoryFilter !== "all" && (watch.category || "original") !== categoryFilter) return false;
      if (!watchMatchesIssueFilter(watch, issueFilter, now)) return false;
      if (!query) return true;
      const inName = watch.name.toLowerCase().includes(query);
      const inId = watch.id.toLowerCase().includes(query);
      const inSku = (watch.sku || "").toLowerCase().includes(query);
      const inVariants = (watch.variants || []).some(
        (v) =>
          v.sku.toLowerCase().includes(query) ||
          v.label.toLowerCase().includes(query) ||
          (v.color || "").toLowerCase().includes(query),
      );
      return inName || inId || inSku || inVariants;
    });
  }, [watches, statusFilter, categoryFilter, issueFilter, searchQuery, now]);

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

  const toggleIssueFilter = (key: CatalogIssueFilter) => {
    setIssueFilter((current) => (current === key ? "all" : key));
  };

  const resetAllFilters = () => {
    setIssueFilter("all");
    setStatusFilter("all");
    setCategoryFilter("all");
    setSearchQuery("");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-serif text-ariwatch-black">
            {dict.admin.products}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            {loading
              ? isFa
                ? "در حال بررسی وضعیت کاتالوگ…"
                : "Checking catalog status…"
              : isFa
                ? `${summary.total.toLocaleString(locale)} محصول · ${summary.needsAttention.toLocaleString(locale)} مورد نیازمند اصلاح یا تکمیل`
                : `${summary.total.toLocaleString(locale)} products · ${summary.needsAttention.toLocaleString(locale)} need attention`}
          </p>
        </div>
        <Link
          href={`/${lang}/admin/watches/new`}
          className="bg-ariwatch-black text-white px-5 py-2.5 rounded text-xs font-bold hover:bg-black transition"
        >
          {isFa ? `+ ${dict.admin.addNew}` : `+ ${dict.admin.addNew}`}
        </Link>
      </div>

      {/* Overview KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => {
            setIssueFilter("all");
            setStatusFilter("all");
          }}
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
          onClick={() => toggleIssueFilter("needs_attention")}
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
              ? isFa
                ? "کلیک برای مشاهده موارد ناقص"
                : "Click to view items needing fixes"
              : isFa
                ? "همه محصولات مرتب هستند"
                : "All products look complete"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => toggleIssueFilter("stock_alert")}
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
          onClick={() => toggleIssueFilter("healthy")}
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
            <div
              className="h-full bg-emerald-600 transition-all"
              style={{ width: `${healthyPct}%` }}
            />
          </div>
        </button>
      </div>

      {/* Needs-Fixing Quick Chips */}
      {activeIssueChips.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg p-3.5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-gray-600 me-1">
            {isFa ? "موارد نیازمند بررسی:" : "Quick issue filters:"}
          </span>
          {activeIssueChips.map((chip) => {
            const active = issueFilter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => toggleIssueFilter(chip.key)}
                className={`px-3 py-1.5 rounded-full text-xs border transition flex items-center gap-1.5 ${
                  active
                    ? "bg-ariwatch-black text-white border-ariwatch-black"
                    : "bg-gray-50 text-gray-700 border-gray-200 hover:border-gray-400"
                }`}
              >
                <span>{chip.label}</span>
                <span
                  className={`text-[11px] font-semibold px-1.5 py-0.2 rounded-full ${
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
              onClick={() => setIssueFilter("all")}
              className="text-xs text-ariwatch-red hover:underline ms-auto"
            >
              {isFa ? "نمایش همه" : "Show all"}
            </button>
          )}
        </div>
      )}

      {/* Search & Status Toolbar */}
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
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-1.5 rounded text-xs border transition ${
                statusFilter === key
                  ? "bg-ariwatch-black text-white border-ariwatch-black"
                  : "bg-white text-gray-700 border-gray-200 hover:border-gray-400"
              }`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => toggleIssueFilter("needs_attention")}
            className={`px-3 py-1.5 rounded text-xs border transition ${
              issueFilter === "needs_attention"
                ? "bg-amber-600 text-white border-amber-600"
                : "bg-amber-50 text-amber-800 border-amber-200 hover:border-amber-400"
            }`}
          >
            {isFa
              ? `فقط نیازمند اصلاح (${summary.needsAttention.toLocaleString(locale)})`
              : `Needs fix (${summary.needsAttention.toLocaleString(locale)})`}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 flex-1 sm:flex-initial justify-end">
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={isFa ? "جستجو نام، SKU یا شناسه…" : "Search name, SKU or ID…"}
            className="border border-gray-200 rounded px-3 py-1.5 text-xs w-full sm:w-56 focus:outline-none focus:border-ariwatch-black"
          />
          <select
            aria-label={dict.admin.category}
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="border border-gray-200 rounded px-3 py-1.5 text-xs bg-white focus:outline-none focus:border-ariwatch-black"
          >
            <option value="all">{isFa ? "همه دسته‌ها" : "All categories"}</option>
            <option value="original">{isFa ? "اصل" : "Original"}</option>
            <option value="highcopy">{isFa ? "های‌کپی" : "High copy"}</option>
            <option value="custom">{isFa ? "سفارش اختصاصی" : "Custom"}</option>
          </select>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
          <button type="button" onClick={() => void load()} className="ms-3 underline font-semibold">
            {isFa ? "تلاش دوباره" : "Retry"}
          </button>
        </div>
      )}

      {loading ? (
        <p role="status" className="p-8 bg-white border border-gray-200 rounded-lg text-gray-500 text-sm">
          {isFa ? "در حال بارگذاری…" : "Loading products…"}
        </p>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-xs text-gray-500">
                <th scope="col" className="p-4 text-start">{dict.admin.name}</th>
                <th scope="col" className="p-4 text-start">{isFa ? "وضعیت و قیمت" : "Status & Price"}</th>
                <th scope="col" className="p-4 text-start">{isFa ? "موجودی" : "Stock"}</th>
                <th scope="col" className="p-4 text-start">{isFa ? "موارد نیازمند اصلاح" : "Catalog Health"}</th>
                <th scope="col" className="p-4 text-end">{dict.admin.actions}</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((watch) => {
                const isDraft = watch.status === "draft";
                const isCustom = watch.category === "custom";
                const stock = productStock(watch);
                const onSale = saleActive(watch, now);
                const report = reportsById.get(watch.id) || evaluateWatchHealth(watch, now);
                const actionIssues = report.issues.filter((issue) => issue.severity !== "info");
                const visibleIssues = actionIssues.slice(0, 3);
                const extraIssues = actionIssues.length - visibleIssues.length;

                const categoryLabel =
                  watch.category === "highcopy"
                    ? isFa ? "های‌کپی" : "High copy"
                    : watch.category === "custom"
                      ? isFa ? "سفارش اختصاصی" : "Custom"
                      : isFa ? "اصل" : "Original";

                return (
                  <tr key={watch.id} className="border-b border-gray-100 hover:bg-gray-50/70 align-top">
                    <td className="p-4">
                      <div className="flex items-start gap-3">
                        <ProductThumb watch={watch} isFa={isFa} />
                        <div className="min-w-0">
                          <Link
                            href={`/${lang}/admin/watches/new?id=${encodeURIComponent(watch.id)}`}
                            className="text-sm font-bold text-ariwatch-black hover:text-ariwatch-red transition-colors line-clamp-1"
                          >
                            {watch.name}
                          </Link>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-gray-500">
                            <span>{categoryLabel}</span>
                            <span>·</span>
                            <span className="font-mono" dir="ltr">
                              {watch.sku || watch.id.slice(0, 8)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="p-4 whitespace-nowrap">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                              isDraft ? "bg-amber-100 text-amber-800" : "bg-emerald-50 text-emerald-800"
                            }`}
                          >
                            {isDraft ? (isFa ? "پیش‌نویس" : "Draft") : (isFa ? "منتشرشده" : "Published")}
                          </span>
                          {onSale && (
                            <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-red-50 text-ariwatch-red">
                              {isFa ? "تخفیف فعال" : "On sale"}
                            </span>
                          )}
                        </div>
                        {watch.price ? (
                          onSale && watch.salePrice ? (
                            <div className="text-xs">
                              <span className="font-bold text-ariwatch-red">{formatPrice(watch.salePrice, lang)}</span>
                              <del className="text-gray-400 ms-1.5">{formatPrice(watch.price, lang)}</del>
                            </div>
                          ) : (
                            <span className="text-xs font-medium text-ariwatch-black">
                              {formatPrice(watch.price, lang)}
                            </span>
                          )
                        ) : (
                          <span className="text-xs font-medium text-red-700">
                            {isFa ? "بدون قیمت" : "No price"}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="p-4 whitespace-nowrap">
                      {isCustom ? (
                        <span className="text-xs text-gray-600">{isFa ? "تامین اختصاصی" : "Bespoke"}</span>
                      ) : isDraft && watch.stockQuantity === 0 && !watch.variants?.length ? (
                        <span className="text-xs text-gray-400">{isFa ? "نامشخص" : "TBD"}</span>
                      ) : (
                        <div className="flex flex-col gap-1">
                          <span
                            className={`text-xs font-semibold ${
                              stock <= 0
                                ? "text-red-700"
                                : stock <= 3
                                  ? "text-amber-700"
                                  : "text-ariwatch-black"
                            }`}
                          >
                            {stock <= 0
                              ? isFa ? "ناموجود (۰)" : "Out of stock (0)"
                              : `${stock.toLocaleString(locale)} ${isFa ? "عدد" : "units"}`}
                          </span>
                          {!!watch.variants?.length && (
                            <span className="text-[11px] text-gray-500">
                              {watch.variants.length.toLocaleString(locale)}{" "}
                              {isFa ? "مدل/رنگ" : "variants"}
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="p-4">
                      {actionIssues.length === 0 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {isFa ? "کامل ✓" : "Ready ✓"}
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5 max-w-xs">
                          {visibleIssues.map((issue) => (
                            <Link
                              key={issue.code}
                              href={`/${lang}/admin/watches/new?id=${encodeURIComponent(watch.id)}&section=${issue.section}`}
                              title={isFa ? issue.detailFa : issue.detailEn}
                              className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border transition ${
                                issue.severity === "error"
                                  ? "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                                  : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                              }`}
                            >
                              {isFa ? issue.labelFa : issue.labelEn}
                            </Link>
                          ))}
                          {extraIssues > 0 && (
                            <Link
                              href={`/${lang}/admin/watches/new?id=${encodeURIComponent(watch.id)}`}
                              className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-gray-100 text-gray-700 hover:bg-gray-200"
                            >
                              +{extraIssues.toLocaleString(locale)}
                            </Link>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="p-4 whitespace-nowrap">
                      <div className="flex justify-end items-center gap-3">
                        <Link
                          href={`/${lang}/admin/watches/new?id=${encodeURIComponent(watch.id)}`}
                          className="text-xs font-bold text-ariwatch-black border border-gray-300 rounded px-3 py-1.5 hover:border-ariwatch-black transition"
                        >
                          {dict.admin.edit}
                        </Link>
                        {!isDraft && (
                          <Link
                            href={`/${lang}/watches/${encodeURIComponent(watch.id)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-gray-600 hover:text-ariwatch-black underline"
                          >
                            {isFa ? "نمایش" : "View"}
                          </Link>
                        )}
                        <button
                          type="button"
                          disabled={deleting !== null}
                          onClick={() => void deleteWatch(watch)}
                          className="text-xs font-medium text-red-700 hover:underline disabled:opacity-50"
                        >
                          {deleting === watch.id ? (isFa ? "حذف…" : "Deleting…") : dict.admin.delete}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {!error && visible.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-gray-500 text-sm">
                    {watches.length === 0 ? (
                      isFa ? "محصولی ثبت نشده است." : "No products yet."
                    ) : (
                      <div className="space-y-2">
                        <p>{isFa ? "هیچ محصولی با این فیلتر پیدا نشد." : "No products match these filters."}</p>
                        <button
                          type="button"
                          onClick={resetAllFilters}
                          className="text-xs text-ariwatch-red underline font-semibold"
                        >
                          {isFa ? "پاک کردن فیلترها" : "Reset filters"}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
