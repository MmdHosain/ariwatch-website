import { apiRequest } from './api';
import type { CompetitorSignalItem, CompetitorSignalKind, CompetitorSourceType } from '../components/admin/marketing/types';

export interface CreateSignalPayload {
  sourceName: string;
  sourceType: CompetitorSourceType;
  signalKind: CompetitorSignalKind;
  brand: string;
  modelName: string;
  referenceCode?: string;
  priceToman?: number | null;
  priceUsd?: number | null;
  inStock?: boolean;
  popularityScore?: number;
  url?: string;
  notes?: string;
}

export function createCompetitorSignal(payload: CreateSignalPayload) {
  return apiRequest<CompetitorSignalItem>('/api/admin/marketing/signals', {
    method: 'POST',
    authenticated: true,
    body: payload,
  });
}

export async function deleteCompetitorSignal(id: string) {
  await apiRequest(`/api/admin/marketing/signals/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    authenticated: true,
  });
}
