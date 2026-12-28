import { buildNormalizedKey, canonicalizeBrand, normalizeDemandText } from './brands';

export type MarketTier = 'entry_swiss' | 'japanese_icons' | 'luxury_swiss';

export interface MarketBenchmark {
  brand: string;
  modelNameEn: string;
  modelNameFa: string;
  reference: string;
  tier: MarketTier;
  approxUsdMsrp: number;
  officialUrl: string;
  demandReasonFa: string;
  demandReasonEn: string;
  keywords: string[];
  baseDemandScore: number;
}

export interface WatchCandidate {
  id: string;
  name: string;
  sku: string | null;
  status: string;
  category: string;
}

export interface MarketOpportunity extends MarketBenchmark {
  normalizedKey: string;
  catalogStatus: 'missing' | 'draft' | 'published';
  matchedWatchId: string | null;
  matchingSearches: number;
  matchingRequests: number;
  priorityScore: number;
}

export const ORIGINAL_MARKET_BENCHMARKS: MarketBenchmark[] = [
  { brand: 'Tissot', modelNameEn: 'PRX Powermatic 80', modelNameFa: 'تیسوت PRX پاورماتیک ۸۰', reference: 'T137.407.11.041.00', tier: 'entry_swiss', approxUsdMsrp: 725, officialUrl: 'https://www.tissotwatches.com', demandReasonFa: 'پرجست‌وجوترین ساعت اتوماتیک سوئیسی میان‌رده در ایران و جهان', demandReasonEn: 'Most searched mid-tier Swiss integrated-bracelet automatic', keywords: ['prx', 'powermatic', 't137'], baseDemandScore: 95 },
  { brand: 'Tissot', modelNameEn: 'Gentleman Powermatic 80', modelNameFa: 'تیسوت جنتلمن پاورماتیک ۸۰', reference: 'T127.407.11.041.00', tier: 'entry_swiss', approxUsdMsrp: 850, officialUrl: 'https://www.tissotwatches.com', demandReasonFa: 'انتخاب روزمره و رسمی محبوب با موتور سیلیکون', demandReasonEn: 'Versatile everyday Swiss automatic with Nivachron spring', keywords: ['gentleman', 'جنتلمن', 't127'], baseDemandScore: 82 },
  { brand: 'Hamilton', modelNameEn: 'Khaki Field Automatic 38mm', modelNameFa: 'همیلتون خاکی فیلد اتوماتیک ۳۸', reference: 'H70455133', tier: 'entry_swiss', approxUsdMsrp: 675, officialUrl: 'https://www.hamiltonwatch.com', demandReasonFa: 'کلاسیک نظامی پرطرفدار میان کلکسیونرها', demandReasonEn: 'Iconic 38mm field watch with 80h power reserve', keywords: ['khaki field', 'خاکی فیلد', 'h7045'], baseDemandScore: 80 },
  { brand: 'Longines', modelNameEn: 'HydroConquest 41mm', modelNameFa: 'لونژین هایدروکانکوئست ۴۱', reference: 'L3.781.4.96.6', tier: 'entry_swiss', approxUsdMsrp: 1800, officialUrl: 'https://www.longines.com', demandReasonFa: 'دایور سوئیسی سرامیکی با ارزش خرید بسیار بالا', demandReasonEn: 'Ceramic bezel Swiss diver with strong resale demand', keywords: ['hydroconquest', 'هایدروکانکوئست', 'هایدرو'], baseDemandScore: 89 },
  { brand: 'Longines', modelNameEn: 'Conquest 41mm', modelNameFa: 'لونژین کانکوئست ۴۱', reference: 'L3.830.4.52.6', tier: 'entry_swiss', approxUsdMsrp: 2075, officialUrl: 'https://www.longines.com', demandReasonFa: 'طراحی اسپرت-کلاسیک نسل جدید با تقاضای روبه‌رشد', demandReasonEn: 'Refreshed sporty-classic everyday Swiss watch', keywords: ['conquest', 'کانکوئست', 'l3.830'], baseDemandScore: 78 },
  { brand: 'Rado', modelNameEn: 'Captain Cook Automatic 42mm', modelNameFa: 'رادو کاپیتان کوک ۴۲', reference: 'R32505203', tier: 'entry_swiss', approxUsdMsrp: 2350, officialUrl: 'https://www.rado.com', demandReasonFa: 'اعتبار قدیمی برند رادو در بازار ایران با ظاهر وینتیج', demandReasonEn: 'Heritage diver from a high-trust brand in Iran', keywords: ['captain cook', 'کاپیتان کوک', 'r32505'], baseDemandScore: 84 },
  { brand: 'Seiko', modelNameEn: 'Prospex Alpinist', modelNameFa: 'سیکو پراسپکس آلپینیست', reference: 'SPB121', tier: 'japanese_icons', approxUsdMsrp: 725, officialUrl: 'https://www.seikowatches.com', demandReasonFa: 'صفحه سبز نمادین با تقاضای ثابت میان علاقه‌مندان', demandReasonEn: 'Cult-favorite green dial field watch', keywords: ['alpinist', 'آلپینیست', 'spb121'], baseDemandScore: 88 },
  { brand: 'Seiko', modelNameEn: 'Prospex Diver 62MAS', modelNameFa: 'سیکو پراسپکس دایور SPB143', reference: 'SPB143', tier: 'japanese_icons', approxUsdMsrp: 1200, officialUrl: 'https://www.seikowatches.com', demandReasonFa: 'محبوب‌ترین دایور مدرن سیکو با ابعاد ایده‌آل ۴۰.۵', demandReasonEn: 'Top modern Seiko diver reinterpretation', keywords: ['spb143', '62mas', 'prospex diver'], baseDemandScore: 83 },
  { brand: 'Seiko', modelNameEn: 'Presage Cocktail Time', modelNameFa: 'سیکو پریساژ کوکتل تایم', reference: 'SRPB41', tier: 'japanese_icons', approxUsdMsrp: 450, officialUrl: 'https://www.seikowatches.com', demandReasonFa: 'ساعت رسمی محبوب با صفحه آبی بافت‌دار و قیمت مناسب', demandReasonEn: 'Accessible dress watch with sunburst blue dial', keywords: ['cocktail', 'کوکتل', 'presage', 'srpb41'], baseDemandScore: 86 },
  { brand: 'Citizen', modelNameEn: 'Tsuyosa Automatic', modelNameFa: 'سیتیزن تسویوسا اتوماتیک', reference: 'NJ0150-81L', tier: 'japanese_icons', approxUsdMsrp: 450, officialUrl: 'https://www.citizenwatch.com', demandReasonFa: 'رقیب اقتصادی PRX با فروش بسیار بالا در بازار ایران', demandReasonEn: 'Viral integrated-bracelet automatic under $500', keywords: ['tsuyosa', 'تسویوسا', 'nj0150'], baseDemandScore: 91 },
  { brand: 'Orient', modelNameEn: 'Bambino Gen 2', modelNameFa: 'اورینت بامبینو نسل ۲', reference: 'FAC00009N0', tier: 'japanese_icons', approxUsdMsrp: 280, officialUrl: 'https://www.orient-watch.com', demandReasonFa: 'پرفروش‌ترین ساعت رسمی اقتصادی اتوماتیک', demandReasonEn: 'Benchmark entry-level automatic dress watch', keywords: ['bambino', 'بامبینو', 'fac00009'], baseDemandScore: 85 },
  { brand: 'Casio', modelNameEn: 'G-Shock CasiOak', modelNameFa: 'کاسیو جی‌شاک کاسی‌اوک', reference: 'GA-2100-1A1', tier: 'japanese_icons', approxUsdMsrp: 99, officialUrl: 'https://www.casio.com', demandReasonFa: 'حجم جست‌وجوی بسیار بالا در رده اسپرت و روزمره', demandReasonEn: 'High-volume octagonal G-Shock bestseller', keywords: ['casioak', 'ga2100', 'ga-2100', 'کاسی اوک', 'کاسی‌اوک'], baseDemandScore: 90 },
  { brand: 'Omega', modelNameEn: 'Speedmaster Moonwatch Professional', modelNameFa: 'امگا اسپیدمستر مون‌واچ پروفشنال', reference: '310.30.42.50.01.001', tier: 'luxury_swiss', approxUsdMsrp: 7000, officialUrl: 'https://www.omegawatches.com', demandReasonFa: 'نمادین‌ترین کرنوگراف لوکس با بیشترین سرچ کلکسیونری', demandReasonEn: 'Iconic Moonwatch chronograph anchor product', keywords: ['moonwatch', 'speedmaster', 'مون واچ', 'اسپیدمستر'], baseDemandScore: 94 },
  { brand: 'Omega', modelNameEn: 'Seamaster Diver 300M Blue', modelNameFa: 'امگا سی‌مستر دایور ۳۰۰M آبی', reference: '210.30.42.20.03.001', tier: 'luxury_swiss', approxUsdMsrp: 5900, officialUrl: 'https://www.omegawatches.com', demandReasonFa: 'پرطرفدارترین ساعت غواصی لوکس امگا', demandReasonEn: 'Signature ceramic wave dial dive watch', keywords: ['seamaster', 'diver 300', 'سی مستر'], baseDemandScore: 92 },
  { brand: 'Omega', modelNameEn: 'Seamaster Aqua Terra 150M', modelNameFa: 'امگا آکوا ترا ۱۵۰M مشکی', reference: '220.10.41.21.01.002', tier: 'luxury_swiss', approxUsdMsrp: 6600, officialUrl: 'https://www.omegawatches.com', demandReasonFa: 'گزینه ایده‌آل یک-ساعته لوکس برای استفاده روزمره', demandReasonEn: 'Premier go-anywhere luxury everyday watch', keywords: ['aqua terra', 'آکوا ترا', 'آکواترا'], baseDemandScore: 86 },
  { brand: 'Tudor', modelNameEn: 'Black Bay 58', modelNameFa: 'تودور بلک بی ۵۸', reference: 'M79030N-0001', tier: 'luxury_swiss', approxUsdMsrp: 4000, officialUrl: 'https://www.tudorwatch.com', demandReasonFa: 'محبوب‌ترین ساعت ۳۹ میلی‌متری لوکس سوئیسی', demandReasonEn: 'Leading 39mm heritage Swiss luxury diver', keywords: ['black bay', 'bb58', 'بلک بی', 'm79030'], baseDemandScore: 91 },
  { brand: 'Cartier', modelNameEn: 'Santos de Cartier Medium', modelNameFa: 'کارتیه سانتوس مدیوم', reference: 'WSSA0029', tier: 'luxury_swiss', approxUsdMsrp: 7050, officialUrl: 'https://www.cartier.com', demandReasonFa: 'تقاضای بسیار بالا میان خریداران هدیه و استایل کلاسیک', demandReasonEn: 'Iconic square luxury watch with QuickSwitch bracelet', keywords: ['santos', 'سانتوس', 'wssa0029'], baseDemandScore: 93 },
  { brand: 'Rolex', modelNameEn: 'Submariner Date 41', modelNameFa: 'رولکس سابمارینر دیت ۴۱', reference: '126610LN', tier: 'luxury_swiss', approxUsdMsrp: 10250, officialUrl: 'https://www.rolex.com', demandReasonFa: 'بالاترین جست‌وجوی نام برند و مدل در بازار ساعت لوکس', demandReasonEn: 'Global #1 luxury watch search benchmark', keywords: ['submariner', 'سابمارینر', '126610'], baseDemandScore: 98 },
  { brand: 'Rolex', modelNameEn: 'Datejust 41 Fluted', modelNameFa: 'رولکس دیت‌جاست ۴۱', reference: '126334', tier: 'luxury_swiss', approxUsdMsrp: 10800, officialUrl: 'https://www.rolex.com', demandReasonFa: 'مدل شاخص رسمی-روزمره رولکس با نقدشوندگی بالا', demandReasonEn: 'Flagship dress-sport Rolex with strong demand', keywords: ['datejust', 'دیت جاست', 'دیت‌جاست', '126334'], baseDemandScore: 96 },
  { brand: 'TAG Heuer', modelNameEn: 'Carrera Date 39mm', modelNameFa: 'تگ هویر کاررا دیت ۳۹', reference: 'WBN2110.BA0639', tier: 'luxury_swiss', approxUsdMsrp: 3400, officialUrl: 'https://www.tagheuer.com', demandReasonFa: 'نام شناخته‌شده و پرمخاطب در ایران با طراحی تمیز', demandReasonEn: 'Recognizable heritage line in the Iranian market', keywords: ['carrera', 'کاررا', 'wbn2110'], baseDemandScore: 81 },
];

function compactRef(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function findCatalogMatch(benchmark: MarketBenchmark, originals: WatchCandidate[]): WatchCandidate | null {
  const targetRef = compactRef(benchmark.reference);
  const brandNorm = normalizeDemandText(benchmark.brand);
  for (const watch of originals) {
    const skuNorm = compactRef(watch.sku || '');
    const nameNorm = normalizeDemandText(watch.name);
    const nameCompact = compactRef(watch.name);
    if (targetRef.length >= 5 && (skuNorm.includes(targetRef) || nameCompact.includes(targetRef))) {
      return watch;
    }
    if (nameNorm.includes(brandNorm)) {
      const matched = benchmark.keywords.some(kw => {
        const kwNorm = normalizeDemandText(kw);
        return kwNorm.length >= 3 && (nameNorm.includes(kwNorm) || nameCompact.includes(compactRef(kwNorm)));
      });
      if (matched) return watch;
    }
  }
  return null;
}

function matchesBenchmarkText(benchmark: MarketBenchmark, text: string, brand: string, ref: string): boolean {
  const targetRef = compactRef(benchmark.reference);
  if (ref && compactRef(ref) === targetRef) return true;
  const norm = normalizeDemandText(text);
  const textCompact = compactRef(text);
  if (targetRef.length >= 5 && textCompact.includes(targetRef)) return true;
  const canon = canonicalizeBrand(brand).toLowerCase();
  const brandHit = canon === benchmark.brand.toLowerCase() || norm.includes(normalizeDemandText(benchmark.brand));
  if (!brandHit && !benchmark.keywords.some(kw => kw.length >= 5 && norm.includes(normalizeDemandText(kw)))) {
    return false;
  }
  return benchmark.keywords.some(kw => norm.includes(normalizeDemandText(kw)));
}

export function evaluateMarketOpportunities(
  originals: WatchCandidate[],
  searchEvents: { rawQuery: string; detectedBrand: string; detectedReference: string }[],
  requests: { brand: string; modelQuery: string; referenceCode: string; status: string }[]
): MarketOpportunity[] {
  return ORIGINAL_MARKET_BENCHMARKS.map(benchmark => {
    const match = findCatalogMatch(benchmark, originals);
    const catalogStatus: 'missing' | 'draft' | 'published' = !match
      ? 'missing'
      : match.status === 'draft' ? 'draft' : 'published';
    const matchingSearches = searchEvents.filter(s =>
      matchesBenchmarkText(benchmark, s.rawQuery, s.detectedBrand, s.detectedReference)
    ).length;
    const matchingRequests = requests.filter(r =>
      r.status !== 'archived' && matchesBenchmarkText(benchmark, r.modelQuery, r.brand, r.referenceCode)
    ).length;
    const priorityScore = benchmark.baseDemandScore + matchingSearches * 4 + matchingRequests * 10;
    return {
      ...benchmark,
      normalizedKey: buildNormalizedKey(benchmark.brand, benchmark.modelNameEn, benchmark.reference),
      catalogStatus,
      matchedWatchId: match?.id ?? null,
      matchingSearches,
      matchingRequests,
      priorityScore,
    };
  }).sort((a, b) => {
    const rank = { missing: 0, draft: 1, published: 2 };
    return rank[a.catalogStatus] - rank[b.catalogStatus] || b.priorityScore - a.priorityScore;
  });
}
