"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import type { HeaderConfig } from "../../../services/store-settings";
import { buildMegaPanelData } from "./megaMenuData";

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
        { label: m.men || "MEN", href: `/${lang}/watches?q=men` },
        { label: m.women || "WOMEN", href: `/${lang}/watches?q=women` },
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
        { label: m.originalMen || "ORIGINAL MEN", href: `/${lang}/watches?category=original&q=men` },
        { label: m.originalWomen || "ORIGINAL WOMEN", href: `/${lang}/watches?category=original&q=women` },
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

  useEffect(() => {
    setSelectedCollectionKey(null);
  }, [openKey]);

  useEffect(() => {
    if (!openKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenKeyChange(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openKey, onOpenKeyChange]);

  if (!sections.length) return null;

  const baseUnderline =
    "relative inline-block py-3 text-[11px] font-medium tracking-[0.16em] uppercase transition-colors duration-200 after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:block after:h-0.5 after:origin-left rtl:after:origin-right after:transition-transform after:duration-[320ms] after:ease-in-out";

  return (
    <>
      <nav
        aria-label="Primary"
        dir={isFa ? "rtl" : "ltr"}
        className="hidden md:flex items-center justify-center gap-7 lg:gap-9 pt-0.5"
      >
        {sections.map(sec => {
          const isActive = openKey === sec.key;
          const stateClasses = isOverlay
            ? "after:bg-white after:scale-x-0 hover:after:scale-x-100 focus-visible:after:scale-x-100"
            : isActive
              ? "text-ariwatch-red after:bg-ariwatch-red after:scale-x-100"
              : "hover:text-ariwatch-red focus-visible:text-ariwatch-red after:bg-ariwatch-red after:scale-x-0 hover:after:scale-x-100 focus-visible:after:scale-x-100";

          if (!showDropdown) {
            return (
              <Link
                key={sec.key}
                href={sec.href}
                className={`${baseUnderline} ${textColor} ${stateClasses}`}
              >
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
              className={`${baseUnderline} cursor-pointer ${textColor} ${stateClasses}`}
            >
              {sec.label}
            </button>
          );
        })}
      </nav>

      {activePanel && activeCollection && (
        <>
          <div
            className="hidden md:block fixed inset-0 top-full bg-black/15 z-40"
            aria-hidden="true"
            onClick={() => onOpenKeyChange(null)}
          />
          <div
            dir={isFa ? "rtl" : "ltr"}
            className="hidden md:block absolute top-full left-0 right-0 bg-white border-t border-gray-200 shadow-[0_24px_48px_rgba(0,0,0,0.12)] z-50 animate-page-enter"
          >
            <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-8 lg:py-10 flex gap-8 lg:gap-12">
              <aside className="w-56 lg:w-64 shrink-0 border-e border-gray-200 pe-6 lg:pe-8 flex flex-col gap-7">
                <div>
                  <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-gray-500 mb-3.5">
                    {activePanel.primaryGroupTitle}
                  </p>
                  <ul className="space-y-2.5">
                    {activePanel.collections.map(col => {
                      const isColActive = col.key === activeCollection.key;
                      return (
                        <li key={col.key}>
                          <button
                            type="button"
                            onMouseEnter={() => setSelectedCollectionKey(col.key)}
                            onClick={() => setSelectedCollectionKey(col.key)}
                            className={`w-full text-start text-[13px] flex items-center justify-between transition-colors ${
                              isColActive
                                ? "text-ariwatch-red font-medium"
                                : "text-ariwatch-black hover:text-ariwatch-red"
                            }`}
                          >
                            <span>{col.label}</span>
                            {isColActive && (
                              <span aria-hidden="true" className="text-sm leading-none">
                                {isFa ? "‹" : "›"}
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <Link
                    href={activePanel.allPrimaryHref}
                    onClick={() => onOpenKeyChange(null)}
                    className="inline-block mt-4 text-[12px] text-ariwatch-black underline underline-offset-4 decoration-gray-400 hover:text-ariwatch-red hover:decoration-ariwatch-red transition-colors"
                  >
                    {activePanel.allPrimaryLabel}
                  </Link>
                </div>

                {activePanel.secondaryGroupTitle && activePanel.secondaryLinks && (
                  <div>
                    <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-gray-500 mb-3.5">
                      {activePanel.secondaryGroupTitle}
                    </p>
                    <ul className="space-y-2.5">
                      {activePanel.secondaryLinks.map(link => (
                        <li key={link.label}>
                          <Link
                            href={link.href}
                            onClick={() => onOpenKeyChange(null)}
                            className="block text-[13px] text-ariwatch-black hover:text-ariwatch-red transition-colors"
                          >
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {activePanel.allSecondaryLabel && activePanel.allSecondaryHref && (
                      <Link
                        href={activePanel.allSecondaryHref}
                        onClick={() => onOpenKeyChange(null)}
                        className="inline-block mt-4 text-[12px] text-ariwatch-black underline underline-offset-4 decoration-gray-400 hover:text-ariwatch-red hover:decoration-ariwatch-red transition-colors"
                      >
                        {activePanel.allSecondaryLabel}
                      </Link>
                    )}
                  </div>
                )}
              </aside>

              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-gray-500 mb-5">
                  {activeCollection.label}
                </p>
                <div className="grid grid-cols-3 lg:grid-cols-5 gap-4">
                  {activeCollection.cards.map(card => (
                    <Link
                      key={card.label}
                      href={card.href}
                      onClick={() => onOpenKeyChange(null)}
                      className="group/card block"
                    >
                      <div className="aspect-square bg-[#f6f6f6] overflow-hidden flex items-center justify-center">
                        <img
                          src={card.image}
                          alt={card.label}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <span className="block mt-2.5 text-[11px] font-medium tracking-[0.12em] uppercase text-ariwatch-black group-hover/card:text-ariwatch-red transition-colors">
                        {card.label}
                      </span>
                    </Link>
                  ))}
                </div>
                <Link
                  href={activeCollection.href}
                  onClick={() => onOpenKeyChange(null)}
                  className="inline-block mt-7 border border-gray-300 px-6 py-2.5 text-[11px] font-medium tracking-[0.16em] uppercase text-ariwatch-black hover:border-ariwatch-black transition-colors"
                >
                  {activeCollection.ctaLabel}
                </Link>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
