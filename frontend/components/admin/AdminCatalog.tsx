"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Watch } from "../../types";
import { watchService } from "../../services/watch.service";
import {
  CatalogIssueFilter,
  evaluateWatchHealth,
  summarizeCatalogHealth,
  WatchHealthReport,
  watchMatchesIssueFilter,
} from "../../services/catalog/productHealth";
import { CatalogOverviewBar } from "./catalog/CatalogOverviewBar";
import { CatalogToolbar } from "./catalog/CatalogToolbar";
import { CatalogProductRow } from "./catalog/CatalogProductRow";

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
      setError(cause instanceof Error ? cause.message : isFa ? "بارگذاری محصولات انجام نشد." : "Could not load products.");
    } finally {
      setLoading(false);
    }
  }, [isFa]);

  useEffect(() => {
    void load();
  }, [load]);

  const deleteWatch = async (watch: Watch) => {
    if (!window.confirm(isFa ? `«${watch.name}» از فروشگاه حذف شود؟` : `Delete “${watch.name}” from the catalog?`)) return;
    setDeleting(watch.id);
    setError("");
    try {
      await watchService.delete(watch.id);
      setWatches((current) => current.filter((item) => item.id !== watch.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : isFa ? "حذف محصول انجام نشد." : "Could not delete the product.");
    } finally {
      setDeleting(null);
    }
  };

  const summary = useMemo(() => summarizeCatalogHealth(watches, now), [watches, now]);
  const reportsById = useMemo(() => {
    const map = new Map<string, WatchHealthReport>();
    for (const watch of watches) map.set(watch.id, evaluateWatchHealth(watch, now));
    return map;
  }, [watches, now]);

  const visible = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return watches.filter((w) => {
      if (statusFilter !== "all" && (w.status || "published") !== statusFilter) return false;
      if (categoryFilter !== "all" && (w.category || "original") !== categoryFilter) return false;
      if (!watchMatchesIssueFilter(w, issueFilter, now)) return false;
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.id.toLowerCase().includes(q) ||
        (w.sku || "").toLowerCase().includes(q) ||
        (w.variants || []).some((v) => v.sku.toLowerCase().includes(q) || v.label.toLowerCase().includes(q) || (v.color || "").toLowerCase().includes(q))
      );
    });
  }, [watches, statusFilter, categoryFilter, issueFilter, searchQuery, now]);

  const resetAllFilters = () => {
    setIssueFilter("all");
    setStatusFilter("all");
    setCategoryFilter("all");
    setSearchQuery("");
  };

  const toggleIssue = (key: CatalogIssueFilter) => {
    setIssueFilter((current) => (key === "all" || current === key ? "all" : key));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-serif text-ariwatch-black">{dict.admin.products}</h1>
          <p className="text-xs text-gray-500 mt-1">
            {loading
              ? isFa ? "در حال بررسی وضعیت کاتالوگ…" : "Checking catalog status…"
              : isFa
                ? `${summary.total.toLocaleString(locale)} محصول · ${summary.needsAttention.toLocaleString(locale)} مورد نیازمند اصلاح یا تکمیل`
                : `${summary.total.toLocaleString(locale)} products · ${summary.needsAttention.toLocaleString(locale)} need attention`}
          </p>
        </div>
        <Link href={`/${lang}/admin/watches/new`} className="bg-ariwatch-black text-white px-5 py-2.5 rounded text-xs font-bold hover:bg-black transition">
          {`+ ${dict.admin.addNew}`}
        </Link>
      </div>

      <CatalogOverviewBar
        summary={summary}
        issueFilter={issueFilter}
        statusFilter={statusFilter}
        isFa={isFa}
        locale={locale}
        onResetAll={() => {
          setIssueFilter("all");
          setStatusFilter("all");
        }}
        onSelectIssue={toggleIssue}
      />

      <CatalogToolbar
        statusFilter={statusFilter}
        categoryFilter={categoryFilter}
        searchQuery={searchQuery}
        issueFilter={issueFilter}
        isFa={isFa}
        categoryAriaLabel={dict.admin.category}
        onStatusChange={setStatusFilter}
        onCategoryChange={setCategoryFilter}
        onSearchChange={setSearchQuery}
        onResetAll={resetAllFilters}
      />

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
              {visible.map((watch) => (
                <CatalogProductRow
                  key={watch.id}
                  watch={watch}
                  report={reportsById.get(watch.id) || evaluateWatchHealth(watch, now)}
                  lang={lang}
                  dict={dict}
                  now={now}
                  deletingId={deleting}
                  onDelete={(item) => void deleteWatch(item)}
                />
              ))}
              {!error && visible.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-gray-500 text-sm">
                    {watches.length === 0 ? (
                      isFa ? "محصولی ثبت نشده است." : "No products yet."
                    ) : (
                      <div className="space-y-2">
                        <p>{isFa ? "هیچ محصولی با این فیلتر پیدا نشد." : "No products match these filters."}</p>
                        <button type="button" onClick={resetAllFilters} className="text-xs text-ariwatch-red underline font-semibold">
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
