import { createHash } from 'node:crypto';
import { HttpError } from '../errors';
import { object } from '../validation';

export const ANALYTICS_EVENT_TYPES = [
  'page_view',
  'watch_view',
  'add_to_cart',
  'begin_checkout',
  'concierge_submit',
  'whatsapp_click',
  'telegram_click',
  'outbound_click',
] as const;

export type AnalyticsEventType = typeof ANALYTICS_EVENT_TYPES[number];

const BOT_RE =
  /bot|crawl|spider|slurp|headless|lighthouse|pingdom|uptimerobot|curl|wget|python-requests|go-http-client|facebookexternalhit|whatsapp|telegrambot/i;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IGNORED_PATH_RE = /^\/(?:(?:en|fa)\/)?admin(?:\/|$)|^\/api(?:\/|$)/i;
const INTERNAL_HOST_RE = /^(?:www\.)?(?:ariwatch\.ir|localhost|127\.0\.0\.1)(?::\d+)?$/i;

export interface CollectMeta {
  ip: string;
  userAgent: string;
  country: string;
  userId?: string | null;
}

export interface ParsedAnalyticsEvent {
  eventType: AnalyticsEventType;
  visitorHash: string;
  sessionId: string;
  path: string;
  lang: 'fa' | 'en';
  watchId: string | null;
  referrerHost: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  deviceType: 'mobile' | 'tablet' | 'desktop';
  browser: string;
  country: string;
  userId: string | null;
}

export function isBotUserAgent(ua: string): boolean {
  return Boolean(ua) && BOT_RE.test(ua);
}

export function parseDeviceAndBrowser(ua: string): {
  deviceType: 'mobile' | 'tablet' | 'desktop';
  browser: string;
} {
  const s = ua || '';
  const deviceType: 'mobile' | 'tablet' | 'desktop' = /ipad|tablet/i.test(s)
    ? 'tablet'
    : /mobi|android|iphone|ipod/i.test(s)
      ? 'mobile'
      : 'desktop';
  const browser = /edg\//i.test(s)
    ? 'edge'
    : /opr\/|opera/i.test(s)
      ? 'opera'
      : /samsungbrowser/i.test(s)
        ? 'samsung'
        : /firefox|fxios/i.test(s)
          ? 'firefox'
          : /chrome|crios/i.test(s)
            ? 'chrome'
            : /safari/i.test(s)
              ? 'safari'
              : 'other';
  return { deviceType, browser };
}

export function extractReferrerHost(referrer: string): string {
  const raw = referrer.trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (!/^https?:$/i.test(parsed.protocol)) return '';
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (!host || INTERNAL_HOST_RE.test(host)) return '';
    return host.slice(0, 160);
  } catch {
    return '';
  }
}

export function hashVisitor(seed: string, now: Date = new Date()): string {
  const day = now.toISOString().slice(0, 10);
  return createHash('sha256').update(`${day}|${seed}`).digest('hex');
}

function cleanText(value: unknown, maxLen: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLen) : '';
}

export function parseCollectEvent(
  raw: unknown,
  meta: CollectMeta,
  now: Date = new Date()
): ParsedAnalyticsEvent | null {
  if (isBotUserAgent(meta.userAgent)) return null;
  const body = object(raw);

  const rawPath = typeof body.path === 'string' ? body.path.trim() : '';
  if (!rawPath.startsWith('/')) throw new HttpError(400, 'path must start with /');
  const path = rawPath.split(/[?#]/)[0].slice(0, 300) || '/';
  if (IGNORED_PATH_RE.test(path)) return null;

  const rawType = typeof body.eventType === 'string' ? body.eventType.trim() : 'page_view';
  if (!ANALYTICS_EVENT_TYPES.includes(rawType as AnalyticsEventType)) {
    throw new HttpError(400, 'Unsupported analytics eventType');
  }
  const eventType = rawType as AnalyticsEventType;

  const lang: 'fa' | 'en' = body.lang === 'en' || path.startsWith('/en') ? 'en' : 'fa';

  const rawWatchId = typeof body.watchId === 'string' ? body.watchId.trim() : '';
  if (rawWatchId && !UUID_RE.test(rawWatchId)) {
    throw new HttpError(400, 'watchId must be a valid UUID');
  }

  const rawSession = cleanText(body.sessionId, 64);
  const rawVisitor = cleanText(body.visitorId, 80);
  const visitorSeed = rawVisitor.length >= 6
    ? rawVisitor
    : `${meta.ip}|${meta.userAgent.slice(0, 120)}`;
  const visitorHash = hashVisitor(visitorSeed, now);
  const sessionId = rawSession.length >= 6 ? rawSession : visitorHash.slice(0, 24);

  const { deviceType, browser } = parseDeviceAndBrowser(meta.userAgent);
  const referrerHost = extractReferrerHost(cleanText(body.referrer, 500));
  const country = cleanText(meta.country, 8).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8);

  return {
    eventType,
    visitorHash,
    sessionId,
    path,
    lang,
    watchId: rawWatchId || null,
    referrerHost,
    utmSource: cleanText(body.utmSource, 80).toLowerCase(),
    utmMedium: cleanText(body.utmMedium, 80).toLowerCase(),
    utmCampaign: cleanText(body.utmCampaign, 100),
    deviceType,
    browser,
    country,
    userId: meta.userId && UUID_RE.test(meta.userId) ? meta.userId : null,
  };
}
