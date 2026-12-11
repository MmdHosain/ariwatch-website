"use client";

import { WatchEditorSection } from "../../../services/catalog/productHealth";

export const SECTION_ORDER: WatchEditorSection[] = [
  "basics",
  "media",
  "pricing",
  "inventory",
  "seo",
];

function statusDotClass(status: "ok" | "warning" | "error") {
  if (status === "error") return "bg-ariwatch-red";
  if (status === "warning") return "bg-amber-500";
  return "bg-emerald-600";
}

export function WatchSectionTabs({
  activeSection,
  sectionStatus,
  isFa,
  showMobilePreview,
  onSelectSection,
  onToggleMobilePreview,
}: {
  activeSection: WatchEditorSection;
  sectionStatus: Record<WatchEditorSection, "ok" | "warning" | "error">;
  isFa: boolean;
  showMobilePreview: boolean;
  onSelectSection: (section: WatchEditorSection) => void;
  onToggleMobilePreview: () => void;
}) {
  const sections: { id: WatchEditorSection; label: string }[] = [
    { id: "basics", label: isFa ? "اطلاعات پایه" : "Basics" },
    { id: "media", label: isFa ? "تصویر" : "Media" },
    { id: "pricing", label: isFa ? "قیمت و تخفیف" : "Pricing" },
    { id: "inventory", label: isFa ? "موجودی و مدل‌ها" : "Inventory" },
    { id: "seo", label: isFa ? "سئو" : "SEO" },
  ];

  return (
    <div
      className="bg-white border border-gray-200 rounded-lg p-2 flex flex-wrap items-center gap-1.5"
      role="tablist"
      aria-label={isFa ? "بخش‌های ویرایش محصول" : "Product editor sections"}
    >
      {sections.map((section) => {
        const active = activeSection === section.id;
        return (
          <button
            key={section.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelectSection(section.id)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded text-xs font-medium transition ${
              active
                ? "bg-ariwatch-black text-white font-bold"
                : "text-gray-700 hover:bg-gray-100"
            }`}
          >
            <span
              className={`inline-block w-2 h-2 rounded-full ${statusDotClass(sectionStatus[section.id])}`}
              aria-hidden="true"
            />
            <span>{section.label}</span>
          </button>
        );
      })}

      <button
        type="button"
        onClick={onToggleMobilePreview}
        className="xl:hidden ms-auto px-3 py-2 rounded text-xs font-semibold border border-gray-200 text-ariwatch-black hover:border-ariwatch-black"
      >
        {showMobilePreview
          ? isFa ? "بستن پیش‌نمایش" : "Hide preview"
          : isFa ? "نمایش پیش‌نمایش" : "Show preview"}
      </button>
    </div>
  );
}

export function WatchSectionFooter({
  activeSection,
  isFa,
  loading,
  saveLabel,
  onSelectSection,
}: {
  activeSection: WatchEditorSection;
  isFa: boolean;
  loading: boolean;
  saveLabel: string;
  onSelectSection: (section: WatchEditorSection) => void;
}) {
  const index = SECTION_ORDER.indexOf(activeSection);
  const prevSection = index > 0 ? SECTION_ORDER[index - 1] : null;
  const nextSection = index >= 0 && index < SECTION_ORDER.length - 1 ? SECTION_ORDER[index + 1] : null;

  return (
    <div className="pt-5 border-t border-gray-100 flex items-center justify-between gap-3">
      <div>
        {prevSection && (
          <button
            type="button"
            onClick={() => onSelectSection(prevSection)}
            className="text-xs font-medium text-gray-600 border border-gray-200 rounded px-4 py-2 hover:border-gray-400 transition"
          >
            {isFa ? "← بخش قبلی" : "← Previous"}
          </button>
        )}
      </div>
      <div>
        {nextSection ? (
          <button
            type="button"
            onClick={() => onSelectSection(nextSection)}
            className="text-xs font-bold text-ariwatch-black border border-ariwatch-black rounded px-4 py-2 hover:bg-ariwatch-black hover:text-white transition"
          >
            {isFa ? "بخش بعدی →" : "Next →"}
          </button>
        ) : (
          <button
            type="submit"
            disabled={loading}
            className="bg-ariwatch-black text-white rounded px-5 py-2 text-xs font-bold hover:bg-black transition disabled:opacity-50"
          >
            {loading ? (isFa ? "در حال ذخیره…" : "Saving…") : saveLabel}
          </button>
        )}
      </div>
    </div>
  );
}
