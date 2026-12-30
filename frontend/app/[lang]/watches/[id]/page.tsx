import { getDictionary } from "../../../dictionaries";
import { watchService } from "../../../../services/watch.service";
import { ProductGallery } from "../../../../components/watches/pdp/ProductGallery";
import { ProductInfo } from "../../../../components/watches/pdp/ProductInfo";
import { ProductSpecs } from "../../../../components/watches/pdp/ProductSpecs";
import { RelatedWatches } from "../../../../components/watches/pdp/RelatedWatches";
import { notFound } from "next/navigation";
import { watchMetadata, watchJsonLd, safeJsonLd, siteUrl } from "../../../../services/seo";
import { getStorefrontSettings } from "../../../../services/store-settings";

export async function generateMetadata({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang: requestedLang,id } = await params;
  const lang = requestedLang === 'en' ? 'en' : 'fa';
  const watch = await watchService.getById(id);
  return watch ? watchMetadata(watch,lang) : { title:lang === 'fa' ? 'محصول یافت نشد' : 'Product not found',robots:{ index:false } };
}

export default async function ProductDetailPage({
  params, searchParams
}: {
  params: Promise<{ lang: string, id: string }>;
  searchParams: Promise<{ variant?: string | string[] }>;
}) {
  const { lang: requestedLang, id } = await params;
  const query = await searchParams;
  const requestedVariantId = typeof query.variant === 'string' ? query.variant : undefined;
  const lang = requestedLang === "en" ? "en" : "fa";
  const [dict, watch, settings] = await Promise.all([
    getDictionary(lang),
    watchService.getById(id),
    getStorefrontSettings(),
  ]);
  const isFa = lang === 'fa';

  if (!watch) {
    notFound();
  }

  const consultation = {
    showWhatsapp: settings.storefront.header.showWhatsapp,
    whatsappUrl: settings.storefront.header.whatsappUrl,
    showTelegram: settings.storefront.footer.showTelegram,
    telegramUrl: settings.storefront.footer.telegramUrl,
  };
  const pageBaseUrl = `${siteUrl()}/${lang}/watches/${watch.id}`;

  return (
    <div className="w-full min-h-screen bg-white pt-20 md:pt-32 pb-16 md:pb-24">
      <div className="max-w-[1500px] mx-auto px-4 sm:px-6 md:px-12">

        {/* Core Product Layout */}
        <div className="flex flex-col lg:flex-row gap-8 md:gap-12 lg:gap-20 mb-14 md:mb-20">
          <ProductGallery watch={watch} isFa={isFa} />
          <ProductInfo
            key={`${watch.id}:${requestedVariantId || ''}`}
            lang={lang}
            dict={dict}
            isFa={isFa}
            watch={watch}
            requestedVariantId={requestedVariantId}
            consultation={consultation}
            pageBaseUrl={pageBaseUrl}
          />
        </div>

        {/* Extended Details */}
        <ProductSpecs dict={dict} isFa={isFa} watch={watch} />

        {/* Related Watches Section */}
        <RelatedWatches lang={lang} dict={dict} isFa={isFa} currentWatchId={watch.id} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(watchJsonLd(watch,lang)) }} />
      </div>
    </div>
  );
}
