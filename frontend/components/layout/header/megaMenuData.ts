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
            { label: isFa ? "امگا" : "OMEGA", href: `/${lang}/watches?category=highcopy&q=omega`, image: "/resourses/editorial-omega-2.jpg" },
            { label: isFa ? "رولکس" : "ROLEX", href: `/${lang}/watches?category=highcopy&q=rolex`, image: "/resourses/editorial-rolex-2.jpg" },
            { label: isFa ? "پتک فیلیپ" : "PATEK", href: `/${lang}/watches?category=highcopy&q=patek`, image: "/resourses/editorial-patek-1.jpg" },
            { label: isFa ? "کارتیر" : "CARTIER", href: `/${lang}/watches?category=highcopy&q=cartier`, image: "/resourses/editorial-cartier-1.jpg" },
            { label: isFa ? "سفارش مدل خاص" : "CUSTOM REQUEST", href: `/${lang}/concierge`, image: "/resourses/photo-1614164185128-e4ec99c436d7.jpg" },
          ],
        },
        {
          key: "hc-men",
          label: m.highCopyMen || (isFa ? "های‌کپی مردانه" : "High Copy Men"),
          href: `/${lang}/watches?category=highcopy&q=men`,
          ctaLabel: isFa ? "همه های‌کپی‌های مردانه" : "ALL HIGH COPY MEN",
          cards: [
            { label: isFa ? "کرنوگراف مردانه" : "CHRONOGRAPH", href: `/${lang}/watches?category=highcopy&q=men`, image: "/resourses/photo-1522312346375-d1a52e2b99b3.jpg" },
            { label: isFa ? "استیل اسپرت" : "STEEL SPORT", href: `/${lang}/watches?category=highcopy&q=men`, image: "/resourses/photo-1547996160-81dfa63595aa.jpg" },
            { label: isFa ? "کلاسیک چرمی" : "LEATHER", href: `/${lang}/watches?category=highcopy&q=men`, image: "/resourses/photo-1612817159949-195b6eb9e31a.jpg" },
          ],
        },
        {
          key: "hc-women",
          label: m.highCopyWomen || (isFa ? "های‌کپی زنانه" : "High Copy Women"),
          href: `/${lang}/watches?category=highcopy&q=women`,
          ctaLabel: isFa ? "همه های‌کپی‌های زنانه" : "ALL HIGH COPY WOMEN",
          cards: [
            { label: isFa ? "ظریف و کلاسیک" : "CLASSIC", href: `/${lang}/watches?category=highcopy&q=women`, image: "/resourses/photo-1524592094714-0f0654e20314.jpg" },
            { label: isFa ? "صفحه مادرپیرل" : "PEARL DIAL", href: `/${lang}/watches?category=highcopy&q=women`, image: "/resourses/editorial-cartier-1.jpg" },
            { label: isFa ? "رزگلد" : "ROSE GOLD", href: `/${lang}/watches?category=highcopy&q=women`, image: "/resourses/photo-1523170335258-f5ed11844a49.jpg" },
          ],
        },
      ],
      secondaryGroupTitle: isFa ? "خدمات" : "SERVICES",
      secondaryLinks: [
        { label: m.highCopyOrder || (isFa ? "سفارش اختصاصی های‌کپی" : "Custom High Copy"), href: `/${lang}/concierge` },
        { label: m.originalVsHighCopy || (isFa ? "تفاوت اورجینال و های‌کپی" : "Original vs High Copy"), href: `/${lang}/support` },
      ],
    },
    original: {
      primaryGroupTitle: isFa ? "کالکشن اورجینال" : "ORIGINAL",
      allPrimaryLabel: m.allOriginal || (isFa ? "همه ساعت‌های اورجینال" : "All Original"),
      allPrimaryHref: `/${lang}/watches?category=original`,
      collections: [
        {
          key: "orig-all",
          label: m.allOriginal || (isFa ? "همه اورجینال‌ها" : "All Original"),
          href: `/${lang}/watches?category=original`,
          ctaLabel: isFa ? "مشاهده همه اورجینال‌ها" : "ALL ORIGINAL WATCHES",
          cards: [
            { label: isFa ? "رولکس" : "ROLEX", href: `/${lang}/watches?category=original&q=rolex`, image: "/resourses/hero-daytona.webp" },
            { label: isFa ? "پتک فیلیپ" : "PATEK PHILIPPE", href: `/${lang}/watches?category=original&q=patek`, image: "/resourses/hero-nautilus.png" },
            { label: isFa ? "کارتیر" : "CARTIER", href: `/${lang}/watches?category=original&q=cartier`, image: "/resourses/hero-santos.png" },
            { label: isFa ? "اودمار پیگه" : "AUDEMARS PIGUET", href: `/${lang}/watches?category=original&q=audemars`, image: "/resourses/hero-royal-oak.avif" },
            { label: isFa ? "لانگه" : "A. LANGE & SÖHNE", href: `/${lang}/watches?category=original&q=lange`, image: "/resourses/hero-lange-1.jpg" },
          ],
        },
        {
          key: "orig-men",
          label: m.originalMen || (isFa ? "اورجینال مردانه" : "Original Men"),
          href: `/${lang}/watches?category=original&q=men`,
          ctaLabel: isFa ? "همه اورجینال‌های مردانه" : "ALL ORIGINAL MEN",
          cards: [
            { label: isFa ? "دیتونا" : "DAYTONA", href: `/${lang}/watches?category=original&q=men`, image: "/resourses/hero-daytona.webp" },
            { label: isFa ? "ناتیلوس" : "NAUTILUS", href: `/${lang}/watches?category=original&q=men`, image: "/resourses/hero-nautilus.png" },
            { label: isFa ? "رویال اوک" : "ROYAL OAK", href: `/${lang}/watches?category=original&q=men`, image: "/resourses/hero-royal-oak.avif" },
          ],
        },
        {
          key: "orig-women",
          label: m.originalWomen || (isFa ? "اورجینال زنانه" : "Original Women"),
          href: `/${lang}/watches?category=original&q=women`,
          ctaLabel: isFa ? "همه اورجینال‌های زنانه" : "ALL ORIGINAL WOMEN",
          cards: [
            { label: isFa ? "سانتوس" : "SANTOS", href: `/${lang}/watches?category=original&q=women`, image: "/resourses/hero-santos.png" },
            { label: isFa ? "کلاسیک زنانه" : "LADIES CLASSIC", href: `/${lang}/watches?category=original&q=women`, image: "/resourses/photo-1524592094714-0f0654e20314.jpg" },
          ],
        },
      ],
      secondaryGroupTitle: isFa ? "تضمین اصالت" : "AUTHENTICITY",
      secondaryLinks: [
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
            { label: m.originalVsHighCopy || (isFa ? "اورجینال یا های‌کپی؟" : "ORIGINAL VS HIGH COPY"), href: `/${lang}/support`, image: "/resourses/photo-1612817159949-195b6eb9e31a.jpg" },
            { label: m.shippingPayment || (isFa ? "ارسال و پرداخت" : "SHIPPING & PAYMENT"), href: `/${lang}/support`, image: "/resourses/lifestyle-watch-2.jpg" },
            { label: m.faq || (isFa ? "سوالات متداول" : "FAQ"), href: `/${lang}/support`, image: "/resourses/photo-1585123334904-845d60e97b29.jpg" },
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
