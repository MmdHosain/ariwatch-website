import { apiRequest, getPublicApiBaseUrl } from './api';

/** Fetches filenames currently hosted in the VPS storefront media directory. */
export async function getStorefrontMediaFiles(): Promise<string[]> {
  try {
    const data = await apiRequest<{ files?: unknown }>('/api/storefront/media');
    return Array.isArray(data.files) ? data.files.filter((file): file is string => typeof file === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Resolves a storefront media asset URL:
 * - Relative `/media/storefront/<file>` URLs are prefixed with the public API base URL.
 * - `/resourses/<file>` paths prefer the VPS-hosted `/media/storefront/<file>` when present.
 */
export function resolveStorefrontMediaUrl(
  url: string,
  mediaFiles: readonly string[] = [],
  apiBaseUrl = getPublicApiBaseUrl()
): string {
  const base = apiBaseUrl.replace(/\/$/, '');
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/media/storefront/')) return `${base}${trimmed}`;
  if (trimmed.startsWith('/resourses/')) {
    const filename = trimmed.slice('/resourses/'.length);
    if (filename && mediaFiles.includes(filename)) {
      return `${base}/media/storefront/${encodeURIComponent(filename)}`;
    }
  }
  return trimmed;
}

/**
 * Expands ordered candidate video URLs so VPS-hosted `/media/storefront/<file>` overrides
 * take priority over bundled `/resourses/<file>` assets when present on disk.
 */
export function buildStorefrontVideoSources(
  candidates: (string | undefined | null)[],
  mediaFiles: readonly string[] = [],
  apiBaseUrl = getPublicApiBaseUrl()
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const push = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    out.push(trimmed);
  };

  for (const raw of candidates) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const resolved = resolveStorefrontMediaUrl(trimmed, mediaFiles, apiBaseUrl);
    push(resolved);
    if (resolved !== trimmed && trimmed.startsWith('/resourses/')) {
      push(trimmed);
    }
  }
  return out;
}
