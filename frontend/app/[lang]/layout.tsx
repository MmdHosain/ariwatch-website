import { Suspense } from "react";
import type { Viewport } from "next";
import "../globals.css";
import { getDictionary } from "../dictionaries";
import { Header } from "../../components/layout/Header";
import { Footer } from "../../components/layout/Footer";
import { TopProgressBar } from "../../components/layout/TopProgressBar";
import { AnalyticsTracker } from "../../components/analytics/AnalyticsTracker";
import { ScrollRevealObserver } from "../../components/ui/ScrollRevealObserver";
import { CartProvider } from "../../context/CartContext";
import { CollectionProvider } from "../../context/CollectionContext";
import { getStorefrontSettings } from "../../services/store-settings";
import { homeMetadata } from "../../services/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requestedLang } = await params;
  return homeMetadata(requestedLang === "en" ? "en" : "fa");
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}>) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === "en" ? "en" : "fa";
  const [dict, settings] = await Promise.all([getDictionary(lang), getStorefrontSettings()]);
  const isFa = lang === 'fa';
  const ac = settings.storefront.analytics;
  const gaMeasurementId = ac.gaMeasurementId || process.env.GA_MEASUREMENT_ID || process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '';
  const clarityProjectId = ac.clarityProjectId || process.env.CLARITY_PROJECT_ID || process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID || '';
  const umamiWebsiteId = ac.umamiWebsiteId || process.env.UMAMI_WEBSITE_ID || process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID || '';
  const umamiScriptUrl = ac.umamiScriptUrl || process.env.UMAMI_SCRIPT_URL || process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL || '';

  return (
    <html lang={lang} dir={isFa ? 'rtl' : 'ltr'}>
      <body className={`${isFa ? 'font-dibaj' : 'font-inter'} bg-white text-ariwatch-black`}>
        <CartProvider>
          <CollectionProvider>
            <Suspense fallback={null}>
              <TopProgressBar />
            </Suspense>
            <Suspense fallback={null}>
              <ScrollRevealObserver />
            </Suspense>
            <Suspense fallback={null}>
              <AnalyticsTracker
                lang={lang}
                internalEnabled={ac.internalEnabled}
                gaMeasurementId={gaMeasurementId}
                clarityProjectId={clarityProjectId}
                umamiWebsiteId={umamiWebsiteId}
                umamiScriptUrl={umamiScriptUrl}
              />
            </Suspense>
            <Suspense fallback={<div className="h-16" />}>
              <Header
                lang={lang}
                dict={dict}
                isFa={isFa}
                config={settings.storefront.header}
                heroStyle={settings.heroStyle}
              />
            </Suspense>
            <main className="min-h-screen bg-white">
              {children}
            </main>
            <Footer
              lang={lang}
              dict={dict}
              isFa={isFa}
              config={settings.storefront.footer}
              whatsappUrl={settings.storefront.header.whatsappUrl}
            />
          </CollectionProvider>
        </CartProvider>
      </body>
    </html>
  );
}
