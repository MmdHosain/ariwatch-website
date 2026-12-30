"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import type { HeaderConfig } from "../../../services/store-settings";
import { buildMegaPanelData } from "./megaMenuData";
import { MegaMenuPanel } from "./MegaMenuPanel";

export interface MegaSection {
  key: string;
  enabled: boolean;
  label: string;
  href: string;
  items: { label: string; href: string }[];
}

export function buildMegaSections(lang: string, dict: any, config: HeaderConfig): MegaSection[] {
  const m = dict.header.mega || {};
  const h = dict.header || {};
  return [
    {
      key: "watches",
      enabled: config.showWatchesMenu,
      label: h.watches || (lang === "fa" ? "ساعت‌ها" : "WATCHES"),
      href: `/${lang}/watches`,
      items: [
        { label: m.allWatches || "ALL WATCHES", href: `/${lang}/watches` },
        { label: lang === "fa" ? "همه برندها" : "ALL BRANDS", href: `/${lang}/brands` },
        { label: lang === "fa" ? "امگا" : "OMEGA", href: `/${lang}/brands/omega` },
        { label: m.compareWatches || "COMPARE WATCHES", href: `/${lang}/compare` },
      ],
    },
    {
      key: "highcopy",
      enabled: config.showHighCopyMenu,
      label: h.highCopy || (lang === "fa" ? "های‌کپی" : "HIGH COPY"),
      href: `/${lang}/watches?category=highcopy`,
      items: [
        { label: m.allHighCopy || "ALL HIGH COPY WATCHES", href: `/${lang}/watches?category=highcopy` },
        { label: m.highCopyMen || "HIGH COPY MEN", href: `/${lang}/watches?category=highcopy&q=men` },
        { label: m.highCopyWomen || "HIGH COPY WOMEN", href: `/${lang}/watches?category=highcopy&q=women` },
        { label: m.highCopyOrder || "CUSTOM HIGH COPY", href: `/${lang}/concierge` },
      ],
    },
    {
      key: "original",
      enabled: config.showOriginalMenu,
      label: h.original || (lang === "fa" ? "اورجینال" : "ORIGINAL"),
      href: `/${lang}/watches?category=original`,
      items: [
        { label: m.allOriginal || "ALL ORIGINAL WATCHES", href: `/${lang}/watches?category=original` },
        { label: lang === "fa" ? "همه برندها" : "ALL BRANDS", href: `/${lang}/brands` },
        { label: lang === "fa" ? "امگا" : "OMEGA", href: `/${lang}/brands/omega` },
        { label: lang === "fa" ? "رولکس" : "ROLEX", href: `/${lang}/brands/rolex` },
        { label: m.originalOrder || "CUSTOM ORIGINAL", href: `/${lang}/concierge` },
      ],
    },
    {
      key: "guide",
      enabled: config.showBuyingGuideMenu,
      label: h.buyingGuide || (lang === "fa" ? "راهنمای خرید" : "BUYING GUIDE"),
      href: `/${lang}/support`,
      items: [
        { label: m.originalVsHighCopy || "ORIGINAL VS HIGH COPY", href: `/${lang}/support` },
        { label: m.purchaseGuide || "PURCHASE GUIDE", href: `/${lang}/support` },
        { label: m.shippingPayment || "SHIPPING & PAYMENT", href: `/${lang}/support` },
        { label: m.faq || "FAQ", href: `/${lang}/support` },
      ],
    },
    {
      key: "world",
      enabled: config.showJournalMenu,
      label: h.worldOfAriwatch || (lang === "fa" ? "دنیای آری‌واچ" : "WORLD OF ARIWATCH"),
      href: `/${lang}/story`,
      items: [
        { label: m.brandStory || "BRAND STORY", href: `/${lang}/story` },
        { label: m.journal || "JOURNAL & REVIEWS", href: `/${lang}/blog` },
        { label: m.arashCompany || "ARASH ARIA RAD CO.", href: `/${lang}/story/company` },
        { label: m.behindTheScenes || "BEHIND THE SCENES", href: `/${lang}/story/behind-the-scenes` },
      ],
    },
  ].filter(section => section.enabled);
}

export function DesktopMegaBar({
  lang,
  dict,
  sections,
  isFa,
  textColor,
  showDropdown,
  isOverlay = false,
  openKey,
  onOpenKeyChange,
}: {
  lang: string;
  dict: any;
  sections: MegaSection[];
  isFa: boolean;
  textColor: string;
  showDropdown: boolean;
  isOverlay?: boolean;
  openKey: string | null;
  onOpenKeyChange: (key: string | null) => void;
}) {
  const [selectedCollectionKey, setSelectedCollectionKey] = useState<string | null>(null);
  const panelData = buildMegaPanelData(lang, dict);
  const activePanel = openKey && showDropdown ? panelData[openKey] : null;
  const activeCollection =
    activePanel?.collections.find(c => c.key === selectedCollectionKey) ||
    activePanel?.collections[0] ||
    null;

  useEffect(() => { setSelectedCollectionKey(null); }, [openKey]);

  useEffect(() => {
    if (!openKey) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") onOpenKeyChange(null); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openKey, onOpenKeyChange]);

  if (!sections.length) return null;

  const baseUnderline =
    "relative inline-block py-3 text-[11px] font-medium tracking-[0.16em] uppercase transition-colors duration-[380ms] ease-[cubic-bezier(0.42,0,0.58,1)] after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:block after:h-0.5 after:origin-left rtl:after:origin-right after:transition-transform after:duration-[320ms] after:ease-in-out";

  return (
    <>
      <nav aria-label="Primary" dir={isFa ? "rtl" : "ltr"} className="hidden md:flex items-center justify-center gap-7 lg:gap-9 pt-0.5">
        {sections.map(sec => {
          const isActive = openKey === sec.key;
          const stateClasses = isOverlay
            ? `${textColor} after:bg-white after:scale-x-0 hover:after:scale-x-100 focus-visible:after:scale-x-100`
            : isActive
              ? "text-ariwatch-red after:bg-ariwatch-red after:scale-x-100"
              : "text-ariwatch-black hover:text-ariwatch-red focus-visible:text-ariwatch-red after:bg-ariwatch-red after:scale-x-0 hover:after:scale-x-100 focus-visible:after:scale-x-100";

          if (!showDropdown) {
            return (
              <Link key={sec.key} href={sec.href} className={`${baseUnderline} ${stateClasses}`}>
                {sec.label}
              </Link>
            );
          }

          return (
            <button
              key={sec.key}
              type="button"
              aria-expanded={isActive}
              onClick={() => onOpenKeyChange(isActive ? null : sec.key)}
              className={`${baseUnderline} cursor-pointer ${stateClasses}`}
            >
              {sec.label}
            </button>
          );
        })}
      </nav>

      {activePanel && activeCollection && (
        <MegaMenuPanel
          isFa={isFa}
          activePanel={activePanel}
          activeCollection={activeCollection}
          onSelectCollection={setSelectedCollectionKey}
          onClose={() => onOpenKeyChange(null)}
        />
      )}
    </>
  );
}
