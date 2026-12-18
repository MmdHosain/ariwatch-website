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
          label: isFa ? "اورجینال" : "Original",
          href: `/${lang}/watches?category=original`,
          ctaLabel: isFa ? "مشاهده همه اورجینال‌ها" : "ALL ORIGINAL",
          cards: [
            { label: isFa ? "رولکس دیتونا" : "DAYTONA", href: `/${lang}/watches?category=original&q=daytona`, image: "/resourses/hero-daytona.webp" },
            { label: isFa ? "پتک ناتیلوس" : "NAUTILUS", href: `/${lang}/watches?category=original&q=nautilus`, image: "/resourses/hero-nautilus.png" },
            { label: isFa ? "کارتیر سانتوس" : "SANTOS", href: `/${lang}/watches?category=original&q=santos`, image: "/resourses/hero-santos.png" },
            { label: isFa ? "رویال اوک" : "ROYAL OAK", href: `/${lang}/watches?category=original&q=royal`, image: "/resourses/hero-royal-oak.avif" },
            { label: isFa ? "لانگه وان" : "LANGE 1", href: `/${lang}/watches?category=original&q=lange`, image: "/resourses/hero-lange-1.jpg" },
          ],
        },
        {
          key: "highcopy",
          label: isFa ? "های‌کپی" : "High Copy",
          href: `/${lang}/watches?category=highcopy`,
          ctaLabel: isFa ? "مشاهده همه های‌کپی‌ها" : "ALL HIGH COPY",
          cards: [
            { label: isFa ? "امگا سیمستر" : "SEAMASTER", href: `/${lang}/watches?category=highcopy&q=omega`, image: "/resourses/editorial-omega-2.jpg" },
            { label: isFa ? "رولکس ساب‌مارینر" : "SUBMARINER", href: `/${lang}/watches?category=highcopy&q=rolex`, image: "/resourses/editorial-rolex-2.jpg" },
            { label: isFa ? "پتک فیلیپ" : "PATEK PHILIPPE", href: `/${lang}/watches?category=highcopy&q=patek`, image: "/resourses/editorial-patek-1.jpg" },
            { label: isFa ? "کارتیر تانک" : "CARTIER", href: `/${lang}/watches?category=highcopy&q=cartier`, image: "/resourses/editorial-cartier-1.jpg" },
            { label: isFa ? "کلاسیک سوئیسی" : "SWISS CLASSIC", href: `/${lang}/watches?category=highcopy`, image: "/resourses/photo-1614164185128-e4ec99c436d7.jpg" },
          ],
        },
        {
          key: "sport",
          label: isFa ? "اسپرت و غواصی" : "Sport & Diver",
          href: `/${lang}/watches?q=sport`,
          ctaLabel: isFa ? "همه ساعت‌های اسپرت" : "ALL SPORT WATCHES",
          cards: [
            { label: isFa ? "کرنوگراف" : "CHRONOGRAPH", href: `/${lang}/watches?q=chronograph`, image: "/resourses/photo-1522312346375-d1a52e2b99b3.jpg" },
            { label: isFa ? "دایور حرفه‌ای" : "DIVER", href: `/${lang}/watches?q=diver`, image: "/resourses/photo-1547996160-81dfa63595aa.jpg" },
            { label: isFa ? "تاکیمتر" : "TACHYMETER", href: `/${lang}/watches?q=daytona`, image: "/resourses/hero-daytona.webp" },
            { label: isFa ? "استیل اسپرت" : "STEEL SPORT", href: `/${lang}/watches?q=steel`, image: "/resourses/hero-royal-oak.avif" },
            { label: isFa ? "بند رابر" : "RUBBER STRAP", href: `/${lang}/watches?q=rubber`, image: "/resourses/photo-1585123334904-845d60e97b29.jpg" },
          ],
        },
        {
          key: "classic",
          label: isFa ? "کلاسیک و رسمی" : "Classic & Dress",
          href: `/${lang}/watches?q=classic`,
          ctaLabel: isFa ? "همه ساعت‌های کلاسیک" : "ALL CLASSIC WATCHES",
          cards: [
            { label: isFa ? "مینیمال کلاسیک" : "MINIMAL DRESS", href: `/${lang}/watches?q=classic`, image: "/resourses/photo-1524592094714-0f0654e20314.jpg" },
            { label: isFa ? "بند چرمی" : "LEATHER STRAP", href: `/${lang}/watches?q=leather`, image: "/resourses/photo-1612817159949-195b6eb9e31a.jpg" },
            { label: isFa ? "صفحه نقره‌ای" : "SILVER DIAL", href: `/${lang}/watches?q=silver`, image: "/resourses/photo-1523170335258-f5ed11844a49.jpg" },
            { label: isFa ? "طلای رزگلد" : "ROSE GOLD", href: `/${lang}/watches?q=gold`, image: "/resourses/hero-lange-1.jpg" },
            { label: isFa ? "کالکشن مجلسی" : "EVENING EDITION", href: `/${lang}/watches?q=dress`, image: "/resourses/editorial-cartier-1.jpg" },
          ],
        },
      ],
      secondaryGroupTitle: isFa ? "پیشنهادها" : "SUGGESTIONS",
      secondaryLinks: [
        { label: m.men || (isFa ? "انتخاب آقایان" : "Men's Selection"), href: `/${lang}/watches?q=men` },
        { label: m.women || (isFa ? "انتخاب بانوان" : "Women's Selection"), href: `/${lang}/watches?q=women` },
        { label: m.compareWatches || (isFa ? "مقایسه ساعت‌ها" : "Compare Watches"), href: `/${lang}/compare` },
        { label: isFa ? "سفارش اختصاصی" : "Custom Order", href: `/${lang}/concierge` },
      ],
      allSecondaryLabel: isFa ? "مشاهده همه ساعت‌ها" : "All Suggestions",
      allSecondaryHref: `/${lang}/watches`,
    },
    ...buildSecondaryPanels(lang, m),
  };
}
