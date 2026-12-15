"use client";

import { useEffect, useMemo, useState } from "react";
import { useWatchForm } from "../../hooks/useWatchForm";
import { Watch } from "../../types";
import {
  evaluateDraftHealth,
  WatchEditorSection,
} from "../../services/catalog/productHealth";
import { BasicsSection } from "./watch-editor/BasicsSection";
import { MediaSection } from "./watch-editor/MediaSection";
import { PricingSection } from "./watch-editor/PricingSection";
import { InventorySection } from "./watch-editor/InventorySection";
import { SeoSection } from "./watch-editor/SeoSection";
import { WatchEditorHeader } from "./watch-editor/WatchEditorHeader";
import { WatchSectionFooter, WatchSectionTabs } from "./watch-editor/WatchSectionTabs";
import { WatchPreviewPanel } from "./watch-editor/WatchPreviewPanel";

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
    if (errorSection) setActiveSection(errorSection);
  }, [errorSection]);

  const health = useMemo(() => evaluateDraftHealth(formData), [formData]);

  const commonProps = {
    draft: formData,
    lang,
    dict,
    onChange: handleChange,
    setField,
    patchForm,
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-6" aria-busy={loading}>
      <WatchEditorHeader
        lang={lang}
        dict={dict}
        watchId={initialData?.id}
        name={formData.name}
        status={formData.status}
        isDirty={isDirty}
        loading={loading}
        onDelete={() => void handleDelete()}
      />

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

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 space-y-4">
          <WatchSectionTabs
            activeSection={activeSection}
            sectionStatus={health.sectionStatus}
            isFa={isFa}
            showMobilePreview={showMobilePreview}
            onSelectSection={setActiveSection}
            onToggleMobilePreview={() => setShowMobilePreview((prev) => !prev)}
          />

          <fieldset
            disabled={loading}
            className="bg-white border border-gray-200 rounded-lg p-5 md:p-6 space-y-6"
          >
            {activeSection === "basics" && (
              <BasicsSection {...commonProps} status={health.sectionStatus.basics} />
            )}
            {activeSection === "media" && (
              <MediaSection {...commonProps} status={health.sectionStatus.media} />
            )}
            {activeSection === "pricing" && (
              <PricingSection {...commonProps} status={health.sectionStatus.pricing} />
            )}
            {activeSection === "inventory" && (
              <InventorySection
                {...commonProps}
                setVariants={setVariants}
                status={health.sectionStatus.inventory}
              />
            )}
            {activeSection === "seo" && (
              <SeoSection {...commonProps} status={health.sectionStatus.seo} />
            )}

            <WatchSectionFooter
              activeSection={activeSection}
              isFa={isFa}
              loading={loading}
              saveLabel={dict.admin.save}
              onSelectSection={setActiveSection}
            />
          </fieldset>
        </div>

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
            onSelectSection={setActiveSection}
          />
        </div>
      </div>
    </form>
  );
}
