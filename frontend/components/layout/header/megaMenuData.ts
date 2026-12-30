import { buildSecondaryPanels, type MegaTabPanelData } from "./megaMenuSecondaryData";

export type { MegaShowcaseCard, MegaCollectionGroup, MegaTabPanelData } from "./megaMenuSecondaryData";

export function buildMegaPanelData(lang: string, dict: any): Record<string, MegaTabPanelData> {
  const isFa = lang === "fa";
  const m = dict?.header?.mega || {};

  return {
    watches: {
      primaryGroupTitle: isFa ? "کالکشن‌ها" : "COLLECTIONS",
      allPrimaryLabel: m.allWatches || (isFa ? "همه ساعت‌ها" : "All Watches"),
      allPrimaryHref: `/${lang}/watches`,
      collections: [
        {
          key: "original",
          label: isFa ? "برندهای شاخص اورجینال" : "Flagship Originals",
          href: `/${lang}/watches?category=original`,
          ctaLabel: isFa ? "مشاهده همه اورجینال‌ها" : "ALL ORIGINAL",
          cards: [
            { label: isFa ? "امگا" : "OMEGA", href: `/${lang}/brands/omega`, image: "/resourses/editorial-omega-2.jpg" },
            { label: isFa ? "رولکس" : "ROLEX", href: `/${lang}/brands/rolex`, image: "/resourses/editorial-rolex-2.jpg" },
            { label: isFa ? "کارتیه سانتوس" : "CARTIER", href: `/${lang}/brands/cartier`, image: "/resourses/hero-santos.png" },
            { label: isFa ? "لونژین" : "LONGINES", href: `/${lang}/brands/longines`, image: "/resourses/photo-1547996160-81dfa63595aa.jpg" },
            { label: isFa ? "تودور بلک بی" : "TUDOR", href: `/${lang}/brands/tudor`, image: "/resourses/photo-1522312346375-d1a52e2b99b3.jpg" },
          ],
        },
        {
          key: "featured-brands",
          label: isFa ? "برندهای منتخب" : "Featured Brands",
          href: `/${lang}/brands`,
          ctaLabel: isFa ? "مشاهده همه برندها" : "ALL BRANDS",
          cards: [
            { label: isFa ? "برایتلینگ" : "BREITLING", href: `/${lang}/brands/breitling`, image: "/resourses/photo-1585123334904-845d60e97b29.jpg" },
            { label: isFa ? "تگ هویر" : "TAG HEUER", href: `/${lang}/brands/tag-heuer`, image: "/resourses/photo-1523170335258-f5ed11844a49.jpg" },
            { label: isFa ? "تیسوت PRX" : "TISSOT", href: `/${lang}/brands/tissot`, image: "/resourses/photo-1614164185128-e4ec99c436d7.jpg" },
            { label: isFa ? "سیکو" : "SEIKO", href: `/${lang}/brands/seiko`, image: "/resourses/photo-1612817159949-195b6eb9e31a.jpg" },
            { label: isFa ? "کاسیو جی‌شاک" : "CASIO", href: `/${lang}/brands/casio`, image: "/resourses/lifestyle-watch-2.jpg" },
          ],
        },
        {
          key: "sport",
          label: isFa ? "اسپرت و غواصی" : "Sport & Diver",
          href: `/${lang}/watches?q=diver`,
          ctaLabel: isFa ? "همه ساعت‌های اسپرت" : "ALL SPORT WATCHES",
          cards: [
            { label: isFa ? "امگا اسپیدمستر" : "SPEEDMASTER", href: `/${lang}/watches?q=speedmaster`, image: "/resourses/editorial-omega-3.jpg" },
            { label: isFa ? "امگا سی‌مستر" : "SEAMASTER", href: `/${lang}/watches?q=seamaster`, image: "/resourses/editorial-omega-2.jpg" },
            { label: isFa ? "رولکس سابمارینر" : "SUBMARINER", href: `/${lang}/watches?q=submariner`, image: "/resourses/editorial-rolex-2.jpg" },
            { label: isFa ? "برایتلینگ کرنوگراف" : "CHRONOGRAPH", href: `/${lang}/watches?q=chronograph`, image: "/resourses/photo-1522312346375-d1a52e2b99b3.jpg" },
            { label: isFa ? "لونژین هایدروکانکوئست" : "HYDROCONQUEST", href: `/${lang}/watches?q=hydroconquest`, image: "/resourses/photo-1547996160-81dfa63595aa.jpg" },
          ],
        },
        {
          key: "classic",
          label: isFa ? "کلاسیک و رسمی" : "Classic & Dress",
          href: `/${lang}/watches?q=classic`,
          ctaLabel: isFa ? "همه ساعت‌های کلاسیک" : "ALL CLASSIC WATCHES",
          cards: [
            { label: isFa ? "رولکس دیت‌جاست" : "DATEJUST", href: `/${lang}/watches?q=datejust`, image: "/resourses/editorial-rolex-3.jpg" },
            { label: isFa ? "کارتیه سانتوس" : "SANTOS", href: `/${lang}/watches?q=santos`, image: "/resourses/hero-santos.png" },
            { label: isFa ? "امگا دویل" : "DE VILLE", href: `/${lang}/watches?q=ville`, image: "/resourses/photo-1524592094714-0f0654e20314.jpg" },
            { label: isFa ? "اورینت بامبینو" : "BAMBINO", href: `/${lang}/watches?q=bambino`, image: "/resourses/photo-1612817159949-195b6eb9e31a.jpg" },
            { label: isFa ? "سیکو پریساژ" : "PRESAGE", href: `/${lang}/watches?q=presage`, image: "/resourses/photo-1523170335258-f5ed11844a49.jpg" },
          ],
        },
      ],
      secondaryGroupTitle: isFa ? "پیشنهادها" : "SUGGESTIONS",
      secondaryLinks: [
        { label: isFa ? "همه برندها" : "All Brands", href: `/${lang}/brands` },
        { label: isFa ? "ساعت‌های امگا" : "Omega Collection", href: `/${lang}/brands/omega` },
        { label: m.compareWatches || (isFa ? "مقایسه ساعت‌ها" : "Compare Watches"), href: `/${lang}/compare` },
        { label: isFa ? "سفارش اختصاصی" : "Custom Order", href: `/${lang}/concierge` },
      ],
      allSecondaryLabel: isFa ? "مشاهده همه ساعت‌ها" : "All Suggestions",
      allSecondaryHref: `/${lang}/watches`,
    },
    ...buildSecondaryPanels(lang, m),
  };
}
