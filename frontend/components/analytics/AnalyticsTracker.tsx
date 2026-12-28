"use client";

import { useEffect, useRef } from 'react';
import Script from 'next/script';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  isValidClarityId,
  isValidGaId,
  isValidScriptUrl,
  isValidUuid,
  setInternalAnalyticsEnabled,
  trackEvent,
} from '../../services/analytics';

const ADMIN_ROUTE_RE = /^\/(?:(?:en|fa)\/)?admin(?:\/|$)/i;
const WATCH_PDP_RE = /^\/(?:en|fa)\/watches\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i;

export interface AnalyticsTrackerProps {
  lang: 'en' | 'fa';
  internalEnabled: boolean;
  gaMeasurementId: string;
  clarityProjectId: string;
  umamiWebsiteId: string;
  umamiScriptUrl: string;
}

export function AnalyticsTracker({
  lang,
  internalEnabled,
  gaMeasurementId,
  clarityProjectId,
  umamiWebsiteId,
  umamiScriptUrl,
}: AnalyticsTrackerProps) {
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  const lastKeyRef = useRef('');
  const isAdmin = ADMIN_ROUTE_RE.test(pathname);

  const safeGaId = isValidGaId(gaMeasurementId) ? gaMeasurementId : '';
  const safeClarityId = isValidClarityId(clarityProjectId) ? clarityProjectId : '';
  const safeUmamiId = isValidUuid(umamiWebsiteId) ? umamiWebsiteId : '';
  const safeUmamiSrc = isValidScriptUrl(umamiScriptUrl) ? umamiScriptUrl : '';
  const enableUmami = Boolean(safeUmamiId && safeUmamiSrc);

  useEffect(() => {
    setInternalAnalyticsEnabled(internalEnabled);
  }, [internalEnabled]);

  useEffect(() => {
    if (isAdmin) return;
    const search = searchParams?.toString() || '';
    const key = search ? `${pathname}?${search}` : pathname;
    if (lastKeyRef.current === key) return;
    lastKeyRef.current = key;

    const watchMatch = pathname.match(WATCH_PDP_RE);
    trackEvent({
      eventType: watchMatch ? 'watch_view' : 'page_view',
      path: pathname,
      lang,
      watchId: watchMatch?.[1],
      utmSource: searchParams?.get('utm_source') || undefined,
      utmMedium: searchParams?.get('utm_medium') || undefined,
      utmCampaign: searchParams?.get('utm_campaign') || undefined,
      internalEnabled,
    });

    if (safeGaId && typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('config', safeGaId, { page_path: key });
    }
  }, [pathname, searchParams, isAdmin, lang, internalEnabled, safeGaId]);

  if (isAdmin) return null;

  return (
    <>
      {safeGaId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(safeGaId)}`}
            strategy="afterInteractive"
          />
          <Script id="ariwatch-ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config',${JSON.stringify(safeGaId)},{send_page_view:false});`}
          </Script>
        </>
      )}
      {safeClarityId && (
        <Script id="ariwatch-clarity" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",${JSON.stringify(safeClarityId)});`}
        </Script>
      )}
      {enableUmami && (
        <Script
          src={safeUmamiSrc}
          data-website-id={safeUmamiId}
          strategy="afterInteractive"
        />
      )}
    </>
  );
}
