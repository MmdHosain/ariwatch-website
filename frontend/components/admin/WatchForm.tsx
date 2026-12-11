"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useWatchForm } from "../../hooks/useWatchForm";
import { Watch } from "../../types";
import {
  evaluateDraftHealth,
  WatchEditorSection,
} from "../../services/catalog/productHealth";
import {
  BasicsSection,
  InventorySection,
  MediaSection,
  PricingSection,
  SeoSection,
} from "./watch-editor/EditorSections";
import { WatchPreviewPanel } from "./watch-editor/WatchPreviewPanel";

const SECTION_ORDER: WatchEditorSection[] = [
  "basics",
  "media",
  "pricing",
  "inventory",
  "seo",
];

export function WatchForm({
  lang,
  dict,
  initialData,
  initialSection = "basics",
}: {
  lang: string;
  dict: any;
  initialData?: Watch | null;
  initialSection?: WatchEditorSection;
}) {
  const isFa = lang === "fa";
  const {
    formData,
    loading,
    error,
    errorSection,
    isDirty,
    handleChange,
    setField,
    patchForm,
    handleSubmit,
    handleDelete,
    setVariants,
  } = useWatchForm(lang, initialData);

  const [activeSection, setActiveSection] = useState<WatchEditorSection>(initialSection);
  const [showMobilePreview, setShowMobilePreview] = useState(false);

  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (errorSection) {
      setActiveSection(errorSection);
    }
  }, [errorSection]);

  const health = useMemo(() => evaluateDraftHealth(formData), [formData]);

  const sections: { id: WatchEditorSection; label: string }[] = [
    { id: "basics", label: isFa ? "اطلاعات پایه" : "Basics" },
    { id: "media", label: isFa ? "تصویر" : "Media" },
    { id: "pricing", label: isFa ? "قیمت و تخفیف" : "Pricing" },
    { id: "inventory", label: isFa ? "موجودی و مدل‌ها" : "Inventory" },
    { id: "seo", label: isFa ? "سئو" : "SEO" },
  ];

  const activeIndex = SECTION_ORDER.indexOf(activeSection);
  const prevSection = activeIndex > 0 ? SECTION_ORDER[activeIndex - 1] : null;
  const nextSection =
    activeIndex >= 0 && activeIndex < SECTION_ORDER.length - 1
      ? SECTION_ORDER[activeIndex + 1]
      : null;

  const statusDotClass = (status: "ok" | "warning" | "error") => {
    if (status === "error") return "bg-ariwatch-red";
    if (status === "warning") return "bg-amber-500";
    return "bg-emerald-600";
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-6" aria-busy={loading}>
      {/* Sticky Top Action Bar */}
      <div className="bg-white border border-gray-200 rounded-lg px-4 py-3.5 md:px-6 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
            <Link href={`/${lang}/admin`} className="hover:text-ariwatch-black underline">
              {isFa ? "← بازگشت به محصولات" : "← Back to products"}
            </Link>
            <span>·</span>
            <span
              className={`inline-block px-2 py-0.5 rounded font-medium ${
                formData.status === "draft"
                  ? "bg-amber-100 text-amber-800"
                  : "bg-emerald-50 text-emerald-800"
              }`}
            >
              {formData.status === "draft"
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
            {formData.name.trim() || (initialData?.id ? dict.admin.edit : dict.admin.addNew)}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {initialData?.id && formData.status !== "draft" && (
            <Link
              href={`/${lang}/watches/${encodeURIComponent(initialData.id)}`}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-medium text-gray-700 border border-gray-200 rounded px-3 py-2 hover:border-ariwatch-black transition"
            >
              {isFa ? "مشاهده در سایت ↗" : "View live ↗"}
            </Link>
          )}
          {initialData?.id && (
            <button
              type="button"
              onClick={() => void handleDelete()}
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

      {error && (
        <div
          id="watch-form-error"
          role="alert"
          className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex flex-wrap items-center justify-between gap-2"
        >
          <span>{error}</span>
          {errorSection && errorSection !== activeSection && (
            <button
              type="button"
              onClick={() => setActiveSection(errorSection)}
              className="text-xs font-bold underline"
            >
              {isFa ? "رفتن به بخش مربوطه" : "Go to section"}
            </button>
          )}
        </div>
      )}

      {/* Main 2-column Editor + Live Preview Studio */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Sectioned Editor Column */}
        <div className="xl:col-span-7 space-y-4">
          {/* Section Navigation Tabs */}
          <div className="bg-white border border-gray-200 rounded-lg p-2 flex flex-wrap items-center gap-1.5" role="tablist" aria-label={isFa ? "بخش‌های ویرایش محصول" : "Product editor sections"}>
            {sections.map((section) => {
              const active = activeSection === section.id;
              const status = health.sectionStatus[section.id];
              return (
                <button
                  key={section.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveSection(section.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded text-xs font-medium transition ${
                    active
                      ? "bg-ariwatch-black text-white font-bold"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <span
                    className={`inline-block w-2 h-2 rounded-full ${statusDotClass(status)}`}
                    aria-hidden="true"
                  />
                  <span>{section.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setShowMobilePreview((prev) => !prev)}
              className="xl:hidden ms-auto px-3 py-2 rounded text-xs font-semibold border border-gray-200 text-ariwatch-black hover:border-ariwatch-black"
            >
              {showMobilePreview
                ? isFa ? "بستن پیش‌نمایش" : "Hide preview"
                : isFa ? "نمایش پیش‌نمایش" : "Show preview"}
            </button>
          </div>

          {/* Active Section Fields */}
          <fieldset
            disabled={loading}
            className="bg-white border border-gray-200 rounded-lg p-5 md:p-6 space-y-6"
          >
            {activeSection === "basics" && (
              <BasicsSection
                draft={formData}
                lang={lang}
                dict={dict}
                onChange={handleChange}
                setField={setField}
                patchForm={patchForm}
              />
            )}
            {activeSection === "media" && (
              <MediaSection
                draft={formData}
                lang={lang}
                dict={dict}
                onChange={handleChange}
                setField={setField}
                patchForm={patchForm}
              />
            )}
            {activeSection === "pricing" && (
              <PricingSection
                draft={formData}
                lang={lang}
                dict={dict}
                onChange={handleChange}
                setField={setField}
                patchForm={patchForm}
              />
            )}
            {activeSection === "inventory" && (
              <InventorySection
                draft={formData}
                lang={lang}
                dict={dict}
                onChange={handleChange}
                setField={setField}
                patchForm={patchForm}
                setVariants={setVariants}
              />
            )}
            {activeSection === "seo" && (
              <SeoSection
                draft={formData}
                lang={lang}
                dict={dict}
                onChange={handleChange}
                setField={setField}
                patchForm={patchForm}
              />
            )}

            {/* Section Step Navigation */}
            <div className="pt-5 border-t border-gray-100 flex items-center justify-between gap-3">
              <div>
                {prevSection && (
                  <button
                    type="button"
                    onClick={() => setActiveSection(prevSection)}
                    className="text-xs font-medium text-gray-600 border border-gray-200 rounded px-4 py-2 hover:border-gray-400 transition"
                  >
                    {isFa ? "← بخش قبلی" : "← Previous"}
                  </button>
                )}
              </div>
              <div className="flex items-center gap-3">
                {nextSection ? (
                  <button
                    type="button"
                    onClick={() => setActiveSection(nextSection)}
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
                    {loading ? (isFa ? "در حال ذخیره…" : "Saving…") : dict.admin.save}
                  </button>
                )}
              </div>
            </div>
          </fieldset>
        </div>

        {/* Live Storefront Preview Column */}
        <div
          className={`xl:col-span-5 xl:sticky xl:top-24 ${
            showMobilePreview ? "block" : "hidden xl:block"
          }`}
        >
          <WatchPreviewPanel
            draft={formData}
            watchId={initialData?.id}
            lang={lang}
            dict={dict}
            health={health}
            onSelectSection={(section) => setActiveSection(section)}
          />
        </div>
      </div>
    </form>
  );
}
