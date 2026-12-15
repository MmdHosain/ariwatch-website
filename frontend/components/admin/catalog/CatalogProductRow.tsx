"use client";

import Link from "next/link";
import { Watch } from "../../../types";
import { formatPrice } from "../../../services/format";
import { productStock, saleActive } from "../../../services/catalog/pricing";
import { WatchHealthReport } from "../../../services/catalog/productHealth";
import { CatalogProductThumb } from "./CatalogProductThumb";

export function CatalogProductRow({
  watch,
  report,
  lang,
  dict,
  now,
  deletingId,
  onDelete,
}: {
  watch: Watch;
  report: WatchHealthReport;
  lang: string;
  dict: any;
  now: number;
  deletingId: string | null;
  onDelete: (watch: Watch) => void;
}) {
  const isFa = lang === "fa";
  const locale = isFa ? "fa-IR" : "en-US";
  const isDraft = watch.status === "draft";
  const isCustom = watch.category === "custom";
  const stock = productStock(watch);
  const onSale = saleActive(watch, now);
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
    <tr className="border-b border-gray-100 hover:bg-gray-50/70 align-top">
      <td className="p-4">
        <div className="flex items-start gap-3">
          <CatalogProductThumb watch={watch} isFa={isFa} />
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
              <span className="font-mono" dir="ltr">{watch.sku || watch.id.slice(0, 8)}</span>
            </div>
          </div>
        </div>
      </td>

      <td className="p-4 whitespace-nowrap">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${isDraft ? "bg-amber-100 text-amber-800" : "bg-emerald-50 text-emerald-800"}`}>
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
              <span className="text-xs font-medium text-ariwatch-black">{formatPrice(watch.price, lang)}</span>
            )
          ) : (
            <span className="text-xs font-medium text-red-700">{isFa ? "بدون قیمت" : "No price"}</span>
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
            <span className={`text-xs font-semibold ${stock <= 0 ? "text-red-700" : stock <= 3 ? "text-amber-700" : "text-ariwatch-black"}`}>
              {stock <= 0 ? (isFa ? "ناموجود (۰)" : "Out of stock (0)") : `${stock.toLocaleString(locale)} ${isFa ? "عدد" : "units"}`}
            </span>
            {!!watch.variants?.length && (
              <span className="text-[11px] text-gray-500">
                {watch.variants.length.toLocaleString(locale)} {isFa ? "مدل/رنگ" : "variants"}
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
            disabled={deletingId !== null}
            onClick={() => onDelete(watch)}
            className="text-xs font-medium text-red-700 hover:underline disabled:opacity-50"
          >
            {deletingId === watch.id ? (isFa ? "حذف…" : "Deleting…") : dict.admin.delete}
          </button>
        </div>
      </td>
    </tr>
  );
}
