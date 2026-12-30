"use client";
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Watch } from '../../types';
import { apiRequest } from '../../services/api';
import { useCollections } from '../../context/CollectionContext';
import { FilterBar } from './FilterBar';
import { ProductGrid } from './ProductGrid';
import { useCatalogClock } from '../../hooks/useCatalogClock';
import { trackWatchSearch } from '../../services/demand';
import { OriginalRequestWidget } from './OriginalRequestWidget';
export function CatalogBrowser({ lang, dict, watches, currentCategory, currentSort, initialQuery, focusSearch, hasHighCopy = false, hasCustom = false }: {
  lang: string; dict: any; watches: Watch[]; currentCategory: string; currentSort: string; initialQuery: string; focusSearch: boolean; hasHighCopy?: boolean; hasCustom?: boolean;
}) {
  const [query, setQuery] = useState(initialQuery), [results, setResults] = useState(watches);
  const [loading, setLoading] = useState(false), [error, setError] = useState('');
  const version = useRef(0), lastTrackedRef = useRef(''), { error: collectionError } = useCollections();
  const now = useCatalogClock(results), fa = lang === 'fa';
  useEffect(() => {
    const current = ++version.current;
    setLoading(true);
    let trackTimer: ReturnType<typeof setTimeout> | undefined;
    const timer = setTimeout(async () => {
      const trimmed = query.trim();
      const params = new URLSearchParams(window.location.search);
      if (trimmed) params.set('q', trimmed); else params.delete('q');
      params.delete('search');
      window.history.replaceState(null, '', `${window.location.pathname}${params.size ? `?${params}` : ''}`);
      try {
        const data = await apiRequest<Watch[]>(`/api/watches${trimmed ? `?q=${encodeURIComponent(trimmed)}` : ''}`);
        if (version.current === current) {
          setResults(data); setError('');
          if (trimmed.length >= 2) {
            const trackKey = `${currentCategory}:${trimmed.toLowerCase()}`;
            if (lastTrackedRef.current !== trackKey) {
              trackTimer = setTimeout(() => {
                if (version.current !== current) return;
                lastTrackedRef.current = trackKey;
                const resultCount = currentCategory === 'all' ? data.length : data.filter(w => (w.category || 'original') === currentCategory).length;
                const originalResultCount = data.filter(w => (w.category || 'original') === 'original').length;
                trackWatchSearch({ query: trimmed, categoryFilter: currentCategory, resultCount, originalResultCount, lang: fa ? 'fa' : 'en' });
              }, 900);
            }
          }
        }
      } catch (cause) {
        if (version.current === current) setError(cause instanceof Error ? cause.message : (fa ? 'جست‌وجو انجام نشد.' : 'Search is unavailable.'));
      } finally { if (version.current === current) setLoading(false); }
    }, 180);
    return () => { clearTimeout(timer); if (trackTimer) clearTimeout(trackTimer); version.current++; };
  }, [query, currentCategory, fa]);
  const showHighCopy = Boolean(hasHighCopy || results.some(w => (w.category || 'original') === 'highcopy'));
  const showCustom = Boolean(hasCustom || results.some(w => (w.category || 'original') === 'custom'));
  return <>
    <nav className="flex justify-end gap-5 mb-5 text-sm"><Link className="underline" href={`/${lang}/wishlist`}>{fa ? 'علاقه‌مندی‌ها' : 'Saved watches'}</Link><Link className="underline" href={`/${lang}/compare`}>{fa ? 'مقایسه' : 'Compare'}</Link></nav>
    <FilterBar lang={lang} dict={dict} isFa={fa} currentCategory={currentCategory} currentSort={currentSort} query={query} focusSearch={focusSearch} hasHighCopy={showHighCopy} hasCustom={showCustom} onQueryChange={setQuery} />
    {loading && <p role="status" className="text-xs text-gray-500 mb-4">{fa ? 'در حال جست‌وجو…' : 'Searching…'}</p>}
    {(error || collectionError) && <p role="alert" className="mb-5 p-4 bg-red-50 text-red-700 text-sm">{error || collectionError}</p>}
    <ProductGrid lang={lang} dict={dict} isFa={fa} watches={results} currentCategory={currentCategory} currentSort={currentSort} query={query} now={now} />
    {results.length > 0 && (currentCategory === 'all' || currentCategory === 'original') && (
      <OriginalRequestWidget variant="banner" lang={lang} initialQuery={query} source="catalog_form" />
    )}
  </>;
}
