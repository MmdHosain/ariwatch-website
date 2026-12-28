import { HttpError } from '../errors';
import { object } from '../validation';
import { buildNormalizedKey, canonicalizeBrand, detectBrand, detectReference } from '../demand/brands';

export const SOURCE_TYPES = [
  'competitor_store',
  'marketplace',
  'search_trend',
  'social_trend',
  'global_dealer',
] as const;
export type CompetitorSourceType = typeof SOURCE_TYPES[number];

export const SIGNAL_KINDS = [
  'competitor_bestseller',
  'competitor_price',
  'trending_keyword',
  'social_buzz',
] as const;
export type CompetitorSignalKind = typeof SIGNAL_KINDS[number];

export interface ParsedCompetitorSignal {
  sourceName: string;
  sourceType: CompetitorSourceType;
  signalKind: CompetitorSignalKind;
  brand: string;
  modelName: string;
  referenceCode: string;
  normalizedKey: string;
  priceToman: number | null;
  priceUsd: number | null;
  inStock: boolean;
  popularityScore: number;
  url: string;
  notes: string;
  observedAt: Date;
}

function cleanStr(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function parseOptionalToman(raw: unknown): number | null {
  if (raw === undefined || raw === null || raw === '') return null;
  const num = Number(raw);
  if (!Number.isSafeInteger(num) || num <= 0 || num > 1_000_000_000_000) {
    throw new HttpError(400, 'priceToman must be a positive whole toman amount');
  }
  return num;
}

function parseOptionalUsd(raw: unknown): number | null {
  if (raw === undefined || raw === null || raw === '') return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0 || num > 10_000_000) {
    throw new HttpError(400, 'priceUsd must be a positive USD amount');
  }
  return Math.round(num * 100) / 100;
}

function parseOptionalHttpsUrl(raw: unknown): string {
  const val = cleanStr(raw, 2000);
  if (!val) return '';
  try {
    const parsed = new URL(val);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new Error();
    return val;
  } catch {
    throw new HttpError(400, 'url must be a valid HTTPS link');
  }
}

export function parseCompetitorSignalInput(raw: unknown, now: Date = new Date()): ParsedCompetitorSignal {
  const body = object(raw);
  const sourceName = cleanStr(body.sourceName, 120);
  if (sourceName.length < 2) throw new HttpError(400, 'sourceName must contain at least 2 characters');

  const rawType = cleanStr(body.sourceType, 32) || 'competitor_store';
  if (!SOURCE_TYPES.includes(rawType as CompetitorSourceType)) {
    throw new HttpError(400, 'Invalid sourceType');
  }
  const sourceType = rawType as CompetitorSourceType;

  const rawKind = cleanStr(body.signalKind, 32) || 'competitor_bestseller';
  if (!SIGNAL_KINDS.includes(rawKind as CompetitorSignalKind)) {
    throw new HttpError(400, 'Invalid signalKind');
  }
  const signalKind = rawKind as CompetitorSignalKind;

  const modelName = cleanStr(body.modelName, 200);
  if (modelName.length < 2) throw new HttpError(400, 'modelName must contain at least 2 characters');

  const detectedBrand = detectBrand(modelName);
  let brand = canonicalizeBrand(cleanStr(body.brand, 80)) || detectedBrand;
  if (!brand) {
    if (signalKind === 'trending_keyword') brand = 'Other';
    else throw new HttpError(400, 'brand is required');
  }

  const referenceCode = cleanStr(body.referenceCode, 80) || detectReference(modelName);
  const popularityRaw = body.popularityScore === undefined || body.popularityScore === null || body.popularityScore === ''
    ? 60
    : Number(body.popularityScore);
  if (!Number.isInteger(popularityRaw) || popularityRaw < 1 || popularityRaw > 100) {
    throw new HttpError(400, 'popularityScore must be an integer between 1 and 100');
  }

  let observedAt = now;
  if (body.observedAt !== undefined && body.observedAt !== null && body.observedAt !== '') {
    const parsedDate = new Date(String(body.observedAt));
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.getTime() > now.getTime() + 5 * 60_000) {
      throw new HttpError(400, 'observedAt must be a valid past or current ISO date');
    }
    observedAt = parsedDate;
  }

  return {
    sourceName,
    sourceType,
    signalKind,
    brand,
    modelName,
    referenceCode,
    normalizedKey: buildNormalizedKey(brand, modelName, referenceCode),
    priceToman: parseOptionalToman(body.priceToman),
    priceUsd: parseOptionalUsd(body.priceUsd),
    inStock: typeof body.inStock === 'boolean' ? body.inStock : true,
    popularityScore: popularityRaw,
    url: parseOptionalHttpsUrl(body.url),
    notes: cleanStr(body.notes, 1500),
    observedAt,
  };
}

export function parseBulkSignalsInput(raw: unknown, now: Date = new Date()): ParsedCompetitorSignal[] {
  const body = object(raw);
  if (!Array.isArray(body.signals) || body.signals.length === 0 || body.signals.length > 200) {
    throw new HttpError(400, 'signals must be an array containing 1 to 200 items');
  }
  return body.signals.map(item => parseCompetitorSignalInput(item, now));
}
