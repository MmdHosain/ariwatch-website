export interface BrandEntry {
  canonical: string;
  aliases: string[];
}

export const ORIGINAL_BRANDS: BrandEntry[] = [
  { canonical: 'Audemars Piguet', aliases: ['audemars piguet', 'audemars', 'ap royal oak', 'اودمار پیگه', 'اودمار پیگت', 'اودمار', 'ادمار'] },
  { canonical: 'Patek Philippe', aliases: ['patek philippe', 'patek', 'پاتک فیلیپ', 'پتک فیلیپ', 'پاتک', 'پتک'] },
  { canonical: 'Vacheron Constantin', aliases: ['vacheron constantin', 'vacheron', 'واشرون کنستانتین', 'واشرون'] },
  { canonical: 'Jaeger-LeCoultre', aliases: ['jaeger lecoultre', 'jaeger-lecoultre', 'jlc', 'ژاژر لکولتر', 'جگر لکولتر'] },
  { canonical: 'Frederique Constant', aliases: ['frederique constant', 'فردریک کنستانت'] },
  { canonical: 'Grand Seiko', aliases: ['grand seiko', 'گرند سیکو', 'گرند سایکو'] },
  { canonical: 'TAG Heuer', aliases: ['tag heuer', 'tagheuer', 'تگ هویر', 'تگ‌هویر', 'تگ هیر'] },
  { canonical: 'Rolex', aliases: ['rolex', 'رولکس'] },
  { canonical: 'Omega', aliases: ['omega', 'امگا', 'اومگا'] },
  { canonical: 'Tudor', aliases: ['tudor', 'تودور'] },
  { canonical: 'Longines', aliases: ['longines', 'لونژین', 'لانژین'] },
  { canonical: 'Cartier', aliases: ['cartier', 'کارتیه', 'کارتیر'] },
  { canonical: 'Tissot', aliases: ['tissot', 'تیسوت'] },
  { canonical: 'Breitling', aliases: ['breitling', 'برایتلینگ'] },
  { canonical: 'IWC', aliases: ['iwc', 'آی دبلیو سی', 'آی‌دبلیو‌سی'] },
  { canonical: 'Hamilton', aliases: ['hamilton', 'همیلتون'] },
  { canonical: 'Rado', aliases: ['rado', 'رادو'] },
  { canonical: 'Oris', aliases: ['oris', 'اوریس'] },
  { canonical: 'Hublot', aliases: ['hublot', 'هابلوت', 'اوبلو'] },
  { canonical: 'Panerai', aliases: ['panerai', 'پنرای'] },
  { canonical: 'Zenith', aliases: ['zenith', 'زنیت'] },
  { canonical: 'Swatch', aliases: ['swatch', 'سواچ', 'سواتچ'] },
  { canonical: 'Mido', aliases: ['mido', 'میدو'] },
  { canonical: 'Certina', aliases: ['certina', 'سرتینا'] },
  { canonical: 'Seiko', aliases: ['seiko', 'سیکو', 'سایکو'] },
  { canonical: 'Citizen', aliases: ['citizen', 'سیتیزن', 'سیتی زن'] },
  { canonical: 'Casio', aliases: ['casio', 'g shock', 'g-shock', 'کاسیو', 'جی شاک'] },
  { canonical: 'Orient', aliases: ['orient', 'اورینت'] },
];

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function normalizeDemandText(value: string): string {
  let s = String(value || '').normalize('NFKC').toLowerCase();
  s = s.replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u064B-\u065F\u0670]/g, '').replace(/[\u200c\u200d]/g, ' ');
  s = s.replace(/[۰-۹]/g, ch => String(PERSIAN_DIGITS.indexOf(ch)));
  s = s.replace(/[٠-٩]/g, ch => String(ARABIC_DIGITS.indexOf(ch)));
  return s.replace(/[^\p{L}\p{N}.\- ]+/gu, ' ').replace(/\s+/g, ' ').trim();
}

const SORTED_ALIASES = ORIGINAL_BRANDS.flatMap(entry =>
  entry.aliases.map(alias => ({ canonical: entry.canonical, norm: normalizeDemandText(alias) }))
).sort((a, b) => b.norm.length - a.norm.length);

function matchesWordBoundary(haystack: string, needle: string): boolean {
  const padded = ` ${haystack} `;
  return padded.includes(` ${needle} `);
}

export function detectBrand(text: string): string {
  const norm = normalizeDemandText(text).replace(/[.\-]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!norm) return '';
  for (const item of SORTED_ALIASES) {
    const clean = item.norm.replace(/[.\-]/g, ' ').replace(/\s+/g, ' ').trim();
    if (clean.length <= 3 ? matchesWordBoundary(norm, clean) : matchesWordBoundary(norm, clean) || norm.includes(clean)) {
      return item.canonical;
    }
  }
  return '';
}

export function canonicalizeBrand(input: string): string {
  const trimmed = String(input || '').trim();
  if (!trimmed) return '';
  return detectBrand(trimmed) || trimmed.slice(0, 80);
}

const REFERENCE_PATTERNS = [
  /\b\d{3}\.\d{2}\.\d{2}\.\d{2}\.\d{2}\.\d{3}\b/i,
  /\b[A-Z]\d{2,3}\.\d{3}\.\d{2}\.\d{3}\.\d{2}\b/i,
  /\bL\d\.\d{3}\.\d\.\d{2}\.\d\b/i,
  /\bM\d{5}[A-Z]?-\d{4}\b/i,
  /\b[A-Z]{2,4}\d{3,4}(?:[.\-][A-Z0-9]{2,6})?\b/i,
  /\b[A-Z]{1,3}-\d{3,4}(?:-[A-Z0-9]{1,5})?\b/i,
  /\b\d{5,6}[A-Z]{0,4}\b/i,
];

export function detectReference(text: string): string {
  const cleaned = normalizeDemandText(text).toUpperCase();
  if (!cleaned) return '';
  for (const pattern of REFERENCE_PATTERNS) {
    const match = cleaned.match(pattern);
    if (match && match[0]) return match[0].slice(0, 80);
  }
  return '';
}

export function buildNormalizedKey(brand: string, model: string, reference?: string): string {
  const ref = (reference || '').trim() || detectReference(model);
  if (ref) {
    const compact = ref.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (compact.length >= 4) return `ref:${compact}`.slice(0, 160);
  }
  const canonical = canonicalizeBrand(brand) || detectBrand(model);
  let text = normalizeDemandText(`${canonical} ${model}`.trim()).replace(/[.\-]/g, ' ').replace(/\s+/g, ' ').trim();
  for (const item of SORTED_ALIASES) {
    const clean = item.norm.replace(/[.\-]/g, ' ').replace(/\s+/g, ' ').trim();
    if (clean.length >= 3 && text.includes(clean)) {
      text = text.split(clean).join(item.canonical.toLowerCase());
    }
  }
  const tokens = Array.from(new Set(text.split(/\s+/).filter(Boolean)));
  return tokens.join(' ').slice(0, 160);
}
