import { authService } from './auth.service';

export type AnalyticsEventType =
  | 'page_view'
  | 'watch_view'
  | 'add_to_cart'
  | 'begin_checkout'
  | 'concierge_submit'
  | 'whatsapp_click'
  | 'telegram_click'
  | 'outbound_click';

const VISITOR_KEY = 'ariwatch_vid';
const SESSION_KEY = 'ariwatch_sid';
const ADMIN_PATH_RE = /^\/(?:(?:en|fa)\/)?admin(?:\/|$)/i;
const GA_ID_RE = /^G-[A-Z0-9]{4,20}$/;
const CLARITY_ID_RE = /^[a-zA-Z0-9]{6,24}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let internalEnabledFlag = true;

export const isValidGaId = (id: string) => GA_ID_RE.test(id);
export const isValidClarityId = (id: string) => CLARITY_ID_RE.test(id);
export const isValidUuid = (id: string) => UUID_RE.test(id);
export const isValidScriptUrl = (url: string) =>
  Boolean(url) && (/^https?:\/\/[^\s\\]+$/i.test(url) || url.startsWith('/'));

export function setInternalAnalyticsEnabled(enabled: boolean) {
  internalEnabledFlag = enabled;
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '');
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 14)}`;
}

export function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') return '';
  try {
    let vid = window.localStorage.getItem(VISITOR_KEY);
    if (!vid || vid.length < 6) {
      vid = makeId();
      window.localStorage.setItem(VISITOR_KEY, vid);
    }
    return vid;
  } catch {
    return '';
  }
}

export function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return '';
  try {
    let sid = window.sessionStorage.getItem(SESSION_KEY);
    if (!sid || sid.length < 6) {
      sid = makeId();
      window.sessionStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  } catch {
    return '';
  }
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
    umami?: { track?: (name: string, data?: Record<string, unknown>) => void };
    clarity?: (...args: unknown[]) => void;
  }
}

export interface TrackEventInput {
  eventType: AnalyticsEventType;
  path?: string;
  lang?: 'fa' | 'en';
  watchId?: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  internalEnabled?: boolean;
}

export function trackEvent(input: TrackEventInput): void {
  if (typeof window === 'undefined') return;
  const path = input.path || window.location.pathname || '/';
  if (ADMIN_PATH_RE.test(path)) return;

  const lang: 'fa' | 'en' = input.lang || (path.startsWith('/en') ? 'en' : 'fa');
  const shouldSendInternal = input.internalEnabled ?? internalEnabledFlag;

  if (shouldSendInternal) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const token = authService.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    const payload = {
      eventType: input.eventType,
      path,
      lang,
      watchId: input.watchId,
      referrer: input.referrer ?? (document.referrer || ''),
      visitorId: getOrCreateVisitorId(),
      sessionId: getOrCreateSessionId(),
      utmSource: input.utmSource,
      utmMedium: input.utmMedium,
      utmCampaign: input.utmCampaign,
    };
    void fetch('/api/analytics/collect', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      keepalive: true,
      cache: 'no-store',
    }).catch(() => {});
  }

  if (input.eventType !== 'page_view') {
    const meta = { path, lang, ...(input.watchId ? { watchId: input.watchId } : {}) };
    window.gtag?.('event', input.eventType, meta);
    window.umami?.track?.(input.eventType, meta);
    window.clarity?.('event', input.eventType);
  }
}
