export interface MegaShowcaseCard {
  label: string;
  href: string;
  image: string;
}

export interface MegaCollectionGroup {
  key: string;
  label: string;
  href: string;
  ctaLabel: string;
  cards: MegaShowcaseCard[];
}

export interface MegaTabPanelData {
  primaryGroupTitle: string;
  allPrimaryLabel: string;
  allPrimaryHref: string;
  collections: MegaCollectionGroup[];
  secondaryGroupTitle?: string;
  secondaryLinks?: { label: string; href: string }[];
  allSecondaryLabel?: string;
  allSecondaryHref?: string;
}

export function buildSecondaryPanels(lang: string, m: Record<string, string>): Record<string, MegaTabPanelData> {
  const isFa = lang === "fa";
  return {
    highcopy: {
      primaryGroupTitle: isFa ? "کالکشن های‌کپی" : "HIGH COPY",
      allPrimaryLabel: m.allHighCopy || (isFa ? "همه ساعت‌های های‌کپی" : "All High Copy"),
      allPrimaryHref: `/${lang}/watches?category=highcopy`,
      collections: [
        {
          key: "hc-all",
          label: m.allHighCopy || (isFa ? "های‌کپی مستر" : "Master Grade"),
          href: `/${lang}/watches?category=highcopy`,
          ctaLabel: isFa ? "همه ساعت‌های های‌کپی" : "ALL HIGH COPY WATCHES",
          cards: [
            { label: isFa ? "مشاهده کالکشن" : "VIEW COLLECTION", href: `/${lang}/watches?category=highcopy`, image: "/resourses/photo-1614164185128-e4ec99c436d7.jpg" },
            { label: isFa ? "سفارش مدل خاص" : "CUSTOM REQUEST", href: `/${lang}/concierge`, image: "/resourses/lifestyle-watch-2.jpg" },
          ],
        },
      ],
      secondaryGroupTitle: isFa ? "خدمات" : "SERVICES",
      secondaryLinks: [
        { label: m.highCopyOrder || (isFa ? "سفارش اختصاصی های‌کپی" : "Custom High Copy"), href: `/${lang}/concierge` },
        { label: m.originalVsHighCopy || (isFa ? "تفاوت اورجینال و های‌کپی" : "Original vs High Copy"), href: `/${lang}/support#authenticity` },
      ],
    },
    original: {
      primaryGroupTitle: isFa ? "کالکشن اورجینال" : "ORIGINAL",
      allPrimaryLabel: m.allOriginal || (isFa ? "همه ساعت‌های اورجینال" : "All Original"),
      allPrimaryHref: `/${lang}/watches?category=original`,
      collections: [
        {
          key: "orig-luxury",
          label: isFa ? "برندهای لوکس سوئیسی" : "Swiss Luxury",
          href: `/${lang}/brands`,
          ctaLabel: isFa ? "مشاهده همه برندها" : "ALL BRANDS",
          cards: [
            { label: isFa ? "امگا" : "OMEGA", href: `/${lang}/brands/omega`, image: "/resourses/editorial-omega-2.jpg" },
            { label: isFa ? "رولکس" : "ROLEX", href: `/${lang}/brands/rolex`, image: "/resourses/editorial-rolex-2.jpg" },
            { label: isFa ? "کارتیه" : "CARTIER", href: `/${lang}/brands/cartier`, image: "/resourses/hero-santos.png" },
            { label: isFa ? "تودور" : "TUDOR", href: `/${lang}/brands/tudor`, image: "/resourses/photo-1522312346375-d1a52e2b99b3.jpg" },
            { label: isFa ? "برایتلینگ" : "BREITLING", href: `/${lang}/brands/breitling`, image: "/resourses/photo-1585123334904-845d60e97b29.jpg" },
          ],
        },
        {
          key: "orig-swiss",
          label: isFa ? "سوئیسی میان‌رده و محبوب" : "Swiss Classics",
          href: `/${lang}/brands`,
          ctaLabel: isFa ? "مشاهده همه برندها" : "ALL BRANDS",
          cards: [
            { label: isFa ? "لونژین" : "LONGINES", href: `/${lang}/brands/longines`, image: "/resourses/photo-1547996160-81dfa63595aa.jpg" },
            { label: isFa ? "آی‌دبلیوسی" : "IWC", href: `/${lang}/brands/iwc`, image: "/resourses/editorial-rolex-3.jpg" },
            { label: isFa ? "تگ هویر" : "TAG HEUER", href: `/${lang}/brands/tag-heuer`, image: "/resourses/photo-1523170335258-f5ed11844a49.jpg" },
            { label: isFa ? "رادو" : "RADO", href: `/${lang}/brands/rado`, image: "/resourses/editorial-omega-3.jpg" },
            { label: isFa ? "تیسوت" : "TISSOT", href: `/${lang}/brands/tissot`, image: "/resourses/photo-1614164185128-e4ec99c436d7.jpg" },
          ],
        },
        {
          key: "orig-accessible",
          label: isFa ? "انتخاب‌های روزمره و ژاپنی" : "Everyday & Japanese",
          href: `/${lang}/brands`,
          ctaLabel: isFa ? "مشاهده همه برندها" : "ALL BRANDS",
          cards: [
            { label: isFa ? "همیلتون" : "HAMILTON", href: `/${lang}/brands/hamilton`, image: "/resourses/photo-1524592094714-0f0654e20314.jpg" },
            { label: isFa ? "سیکو" : "SEIKO", href: `/${lang}/brands/seiko`, image: "/resourses/photo-1612817159949-195b6eb9e31a.jpg" },
            { label: isFa ? "سیتیزن" : "CITIZEN", href: `/${lang}/brands/citizen`, image: "/resourses/lifestyle-watch-1.jpg" },
            { label: isFa ? "اورینت" : "ORIENT", href: `/${lang}/brands/orient`, image: "/resourses/editorial-cartier-1.jpg" },
            { label: isFa ? "کاسیو جی‌شاک" : "CASIO", href: `/${lang}/brands/casio`, image: "/resourses/lifestyle-watch-2.jpg" },
          ],
        },
      ],
      secondaryGroupTitle: isFa ? "تضمین اصالت" : "AUTHENTICITY",
      secondaryLinks: [
        { label: isFa ? "همه برندهای اورجینال" : "All Original Brands", href: `/${lang}/brands` },
        { label: m.originalOrder || (isFa ? "سفارش اختصاصی اورجینال" : "Custom Original"), href: `/${lang}/concierge` },
        { label: m.compareWatches || (isFa ? "مقایسه مدل‌ها" : "Compare Watches"), href: `/${lang}/compare` },
      ],
    },
    guide: {
      primaryGroupTitle: isFa ? "راهنمای خرید" : "BUYING GUIDE",
      allPrimaryLabel: isFa ? "مرکز پشتیبانی" : "Support Center",
      allPrimaryHref: `/${lang}/support`,
      collections: [
        {
          key: "guide-overview",
          label: m.purchaseGuide || (isFa ? "راهنمای انتخاب و خرید" : "Purchase Guide"),
          href: `/${lang}/support`,
          ctaLabel: isFa ? "مشاهده راهنمای کامل" : "VIEW FULL GUIDE",
          cards: [
            { label: m.originalVsHighCopy || (isFa ? "اورجینال یا های‌کپی؟" : "ORIGINAL VS HIGH COPY"), href: `/${lang}/support#authenticity`, image: "/resourses/photo-1612817159949-195b6eb9e31a.jpg" },
            { label: m.shippingPayment || (isFa ? "ارسال و پرداخت" : "SHIPPING & PAYMENT"), href: `/${lang}/support#shipping-payment`, image: "/resourses/lifestyle-watch-2.jpg" },
            { label: m.faq || (isFa ? "سوالات متداول" : "FAQ"), href: `/${lang}/support#faq`, image: "/resourses/photo-1585123334904-845d60e97b29.jpg" },
          ],
        },
      ],
      secondaryGroupTitle: isFa ? "مشاوره" : "CONCIERGE",
      secondaryLinks: [
        { label: isFa ? "درخواست مشاوره اختصاصی" : "Request Expert Advice", href: `/${lang}/concierge` },
        { label: m.compareWatches || (isFa ? "مقایسه ساعت‌ها" : "Compare Watches"), href: `/${lang}/compare` },
      ],
    },
    world: {
      primaryGroupTitle: isFa ? "دنیای آری‌واچ" : "WORLD OF ARIWATCH",
      allPrimaryLabel: m.brandStory || (isFa ? "داستان برند" : "Brand Story"),
      allPrimaryHref: `/${lang}/story`,
      collections: [
        {
          key: "world-stories",
          label: m.brandStory || (isFa ? "داستان آری‌واچ" : "Brand Story"),
          href: `/${lang}/story`,
          ctaLabel: isFa ? "کشف داستان آری‌واچ" : "DISCOVER OUR STORY",
          cards: [
            { label: m.brandStory || (isFa ? "داستان برند" : "BRAND STORY"), href: `/${lang}/story`, image: "/images/editorial-portrait.jpg" },
            { label: m.journal || (isFa ? "مجله و بررسی‌ها" : "JOURNAL & REVIEWS"), href: `/${lang}/blog`, image: "/resourses/lifestyle-watch-1.jpg" },
            { label: m.arashCompany || (isFa ? "شرکت آرش آریا راد" : "ARASH ARIA RAD CO."), href: `/${lang}/story/company`, image: "/resourses/lifestyle-watch-3.jpg" },
            { label: m.behindTheScenes || (isFa ? "پشت صحنه" : "BEHIND THE SCENES"), href: `/${lang}/story/behind-the-scenes`, image: "/resourses/editorial-patek-2.jpg" },
          ],
        },
      ],
    },
  };
}
