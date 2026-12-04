"use client";
import Link from "next/link";
import type { HeaderConfig } from "../../../services/store-settings";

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
  sections,
  isFa,
  textColor,
  showDropdown,
}: {
  sections: MegaSection[];
  isFa: boolean;
  textColor: string;
  showDropdown: boolean;
}) {
  if (!sections.length) return null;
  return (
    <nav
      aria-label="Primary"
      dir={isFa ? "rtl" : "ltr"}
      className="hidden md:flex items-center justify-center gap-7 lg:gap-9 pb-3 pt-0.5"
    >
      {sections.map(sec => (
        <div key={sec.key} className="relative group py-1">
          <Link
            href={sec.href}
            className={`text-[11px] font-medium tracking-[0.16em] uppercase transition-colors ${textColor}`}
          >
            {sec.label}
          </Link>
          {showDropdown && sec.items.length > 0 && (
            <div className="invisible opacity-0 translate-y-1 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:visible group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-200 absolute top-full start-0 pt-2.5 z-50 min-w-56">
              <ul className="bg-white border border-gray-100 shadow-2xl py-3.5 px-5 space-y-2.5">
                {sec.items.map(item => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className="block text-[11px] tracking-[0.12em] uppercase text-gray-600 hover:text-ariwatch-red transition-colors whitespace-nowrap"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ))}
    </nav>
  );
}
