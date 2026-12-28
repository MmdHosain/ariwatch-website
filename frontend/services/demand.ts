import { apiRequest } from './api';
import { getOrCreateVisitorId } from './analytics';
import type { Watch } from '../types';
import type { DemandRequestItem, DemandStatus } from '../components/admin/demand/types';

export interface SearchLogPayload {
  query: string;
  categoryFilter: string;
  resultCount: number;
  originalResultCount: number;
  lang: 'fa' | 'en';
}

export function trackWatchSearch(payload: SearchLogPayload): void {
  if (typeof window === 'undefined') return;
  const query = payload.query.trim();
  if (query.length < 2) return;
  void fetch('/api/demand/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...payload,
      query,
      visitorId: getOrCreateVisitorId(),
    }),
    keepalive: true,
    cache: 'no-store',
  }).catch(() => {});
}

export interface CreateDemandRequestPayload {
  brand: string;
  modelQuery: string;
  referenceCode?: string;
  budgetToman?: number | null;
  customerName?: string;
  contact?: string;
  notes?: string;
  source: 'zero_search' | 'catalog_form' | 'pdp_banner';
  lang: 'fa' | 'en';
}

export function submitOriginalWatchRequest(payload: CreateDemandRequestPayload) {
  return apiRequest<{ success: boolean; id: string; brand: string; modelQuery: string; referenceCode: string }>(
    '/api/demand/requests',
    {
      method: 'POST',
      body: { ...payload, visitorId: getOrCreateVisitorId() },
    }
  );
}

export function updateDemandRequest(
  id: string,
  patch: { status?: DemandStatus; adminNotes?: string; linkedWatchId?: string | null }
) {
  return apiRequest<DemandRequestItem>(`/api/admin/demand/requests/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    authenticated: true,
    body: patch,
  });
}

export interface CreateDraftFromDemandPayload {
  brand: string;
  modelQuery: string;
  referenceCode?: string;
  description?: string;
  features?: string;
  approxUsdMsrp?: number | null;
  requestIds?: string[];
  normalizedKey?: string;
}

export function createOriginalDraftFromDemand(payload: CreateDraftFromDemandPayload) {
  return apiRequest<{ watch: Watch; linkedRequestCount: number }>('/api/admin/demand/create-draft', {
    method: 'POST',
    authenticated: true,
    body: payload,
  });
}
