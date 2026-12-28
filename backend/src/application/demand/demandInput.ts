import { HttpError } from '../errors';
import { email, mobileNumber, object, uuid } from '../validation';
import { hashVisitor, isBotUserAgent } from '../analytics/analyticsInput';
import { buildNormalizedKey, canonicalizeBrand, detectBrand, detectReference, normalizeDemandText } from './brands';

export const DEMAND_STATUSES = ['new', 'reviewing', 'sourcing', 'added', 'archived'] as const;
export type DemandStatus = typeof DEMAND_STATUSES[number];
export const DEMAND_SOURCES = ['zero_search', 'catalog_form', 'pdp_banner'] as const;
export type DemandSource = typeof DEMAND_SOURCES[number];

export interface DemandMeta {
  ip: string;
  userAgent: string;
}

export interface ParsedSearchLog {
  rawQuery: string;
  normalizedQuery: string;
  detectedBrand: string;
  detectedReference: string;
  categoryFilter: string;
  resultCount: number;
  originalResultCount: number;
  visitorHash: string;
  lang: 'fa' | 'en';
}

export interface ParsedDemandRequest {
  brand: string;
  modelQuery: string;
  referenceCode: string;
  normalizedKey: string;
  budgetToman: number | null;
  customerName: string;
  contact: string;
  notes: string;
  source: DemandSource;
  lang: 'fa' | 'en';
  visitorHash: string;
}

export interface ParsedDemandUpdate {
  status?: DemandStatus;
  adminNotes?: string;
  linkedWatchId?: string | null;
}

export interface ParsedCreateDraftInput {
  brand: string;
  modelQuery: string;
  referenceCode: string;
  description: string;
  features: string;
  approxUsdMsrp: number | null;
  requestIds: string[];
  normalizedKey: string;
}

function cleanStr(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function nonNegativeInt(value: unknown, label: string): number {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0 || num > 100_000) {
    throw new HttpError(400, `${label} must be a non-negative integer`);
  }
  return num;
}

function computeVisitorHash(visitorId: unknown, meta: DemandMeta, now: Date): string {
  const rawVisitor = cleanStr(visitorId, 80);
  const seed = rawVisitor.length >= 6 ? rawVisitor : `${meta.ip}|${meta.userAgent.slice(0, 120)}`;
  return hashVisitor(seed, now);
}

export function parseSearchLogInput(raw: unknown, meta: DemandMeta, now: Date = new Date()): ParsedSearchLog | null {
  if (isBotUserAgent(meta.userAgent)) return null;
  const body = object(raw);
  const rawQuery = cleanStr(body.query, 120);
  const normalizedQuery = normalizeDemandText(rawQuery).slice(0, 120);
  if (normalizedQuery.length < 2) return null;

  const rawCategory = cleanStr(body.categoryFilter, 20).toLowerCase() || 'all';
  const categoryFilter = ['all', 'original', 'highcopy', 'custom'].includes(rawCategory) ? rawCategory : 'all';
  const resultCount = nonNegativeInt(body.resultCount ?? 0, 'resultCount');
  const originalResultCount = nonNegativeInt(body.originalResultCount ?? 0, 'originalResultCount');
  const lang: 'fa' | 'en' = body.lang === 'en' ? 'en' : 'fa';

  return {
    rawQuery,
    normalizedQuery,
    detectedBrand: detectBrand(rawQuery),
    detectedReference: detectReference(rawQuery),
    categoryFilter,
    resultCount,
    originalResultCount,
    visitorHash: computeVisitorHash(body.visitorId, meta, now),
    lang,
  };
}

function parseOptionalContact(raw: unknown): string {
  const value = cleanStr(raw, 254);
  if (!value) return '';
  if (value.includes('@')) return email(value);
  return mobileNumber(value);
}

function parseOptionalBudget(raw: unknown): number | null {
  if (raw === undefined || raw === null || raw === '') return null;
  const num = Number(raw);
  if (!Number.isSafeInteger(num) || num <= 0 || num > 1_000_000_000_000) {
    throw new HttpError(400, 'budgetToman must be a positive whole toman amount');
  }
  return num;
}

export function parseDemandRequestInput(raw: unknown, meta: DemandMeta, now: Date = new Date()): ParsedDemandRequest {
  const body = object(raw);
  const modelQuery = cleanStr(body.modelQuery, 200);
  if (modelQuery.length < 2) throw new HttpError(400, 'Model name must contain at least 2 characters');
  const brand = canonicalizeBrand(cleanStr(body.brand, 80)) || detectBrand(modelQuery);
  if (!brand) throw new HttpError(400, 'Brand is required');
  const referenceCode = cleanStr(body.referenceCode, 80) || detectReference(modelQuery);
  const rawSource = cleanStr(body.source, 32);
  const source: DemandSource = DEMAND_SOURCES.includes(rawSource as DemandSource) ? (rawSource as DemandSource) : 'catalog_form';
  const lang: 'fa' | 'en' = body.lang === 'en' ? 'en' : 'fa';
  return {
    brand, modelQuery, referenceCode,
    normalizedKey: buildNormalizedKey(brand, modelQuery, referenceCode),
    budgetToman: parseOptionalBudget(body.budgetToman),
    customerName: cleanStr(body.customerName, 120),
    contact: parseOptionalContact(body.contact),
    notes: cleanStr(body.notes, 1500),
    source, lang, visitorHash: computeVisitorHash(body.visitorId, meta, now),
  };
}

export function parseDemandUpdateInput(raw: unknown): ParsedDemandUpdate {
  const body = object(raw);
  const patch: ParsedDemandUpdate = {};
  if (body.status !== undefined) {
    const s = cleanStr(body.status, 24);
    if (!DEMAND_STATUSES.includes(s as DemandStatus)) throw new HttpError(400, 'Invalid demand request status');
    patch.status = s as DemandStatus;
  }
  if (body.adminNotes !== undefined) {
    if (typeof body.adminNotes !== 'string' || body.adminNotes.trim().length > 1000) {
      throw new HttpError(400, 'adminNotes must contain at most 1000 characters');
    }
    patch.adminNotes = body.adminNotes.trim();
  }
  if (body.linkedWatchId !== undefined) {
    patch.linkedWatchId = body.linkedWatchId === null || body.linkedWatchId === ''
      ? null
      : uuid(body.linkedWatchId, 'linkedWatchId');
  }
  if (!Object.keys(patch).length) throw new HttpError(400, 'At least one field is required');
  return patch;
}

export function parseCreateDraftInput(raw: unknown): ParsedCreateDraftInput {
  const body = object(raw);
  const modelQuery = cleanStr(body.modelQuery ?? body.name, 200);
  if (modelQuery.length < 2) throw new HttpError(400, 'modelQuery is required');
  const brand = canonicalizeBrand(cleanStr(body.brand, 80)) || detectBrand(modelQuery) || 'Original';
  const referenceCode = cleanStr(body.referenceCode, 80) || detectReference(modelQuery);
  const approxRaw = body.approxUsdMsrp;
  const approxUsdMsrp = approxRaw === undefined || approxRaw === null || approxRaw === ''
    ? null
    : Number.isFinite(Number(approxRaw)) && Number(approxRaw) > 0 && Number(approxRaw) <= 10_000_000
      ? Math.round(Number(approxRaw))
      : null;
  let requestIds: string[] = [];
  if (Array.isArray(body.requestIds)) {
    requestIds = Array.from(new Set(body.requestIds.slice(0, 50).map(id => uuid(id, 'requestId'))));
  }
  const normalizedKey = cleanStr(body.normalizedKey, 160) || buildNormalizedKey(brand, modelQuery, referenceCode);
  return {
    brand,
    modelQuery,
    referenceCode,
    description: cleanStr(body.description, 4500),
    features: cleanStr(body.features, 4500),
    approxUsdMsrp,
    requestIds,
    normalizedKey,
  };
}
