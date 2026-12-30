import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDictionary } from '../../../dictionaries';
import { watchService } from '../../../../services/watch.service';
import { BRAND_CATALOG, filterWatchesByBrand, getBrandBySlug } from '../../../../services/catalog/brands';
import { brandJsonLd, brandMetadata, safeJsonLd } from '../../../../services/seo';
import { ProductGrid } from '../../../../components/watches/ProductGrid';
import { OriginalRequestWidget } from '../../../../components/watches/OriginalRequestWidget';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang: requestedLang, slug } = await params;
  const lang = requestedLang === 'en' ? 'en' : 'fa';
  const brand = getBrandBySlug(slug);
  return brand
    ? brandMetadata(brand, lang)
    : { title: lang === 'fa' ? 'برند یافت نشد' : 'Brand not found', robots: { index: false } };
}

export default async function BrandDetailPage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang: requestedLang, slug } = await params;
  const lang = requestedLang === 'en' ? 'en' : 'fa';
  const isFa = lang === 'fa';
  const brand = getBrandBySlug(slug);

  if (!brand) {
    notFound();
  }

  const [dict, allWatches] = await Promise.all([
    getDictionary(lang),
    watchService.getAll().catch(() => []),
  ]);
  const brandWatches = filterWatchesByBrand(allWatches, brand);
  const conciergeHref = `/${lang}/concierge?model=${encodeURIComponent(brand.nameEn)}`;

  return (
    <div className="w-full min-h-screen bg-white pt-24 md:pt-32 pb-20">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-12">
        <nav aria-label="Breadcrumb" className="text-xs text-gray-500 mb-6 flex flex-wrap items-center gap-2">
          <Link href={`/${lang}`} className="hover:text-ariwatch-black">{isFa ? 'خانه' : 'Home'}</Link>
          <span>/</span>
          <Link href={`/${lang}/brands`} className="hover:text-ariwatch-black">{isFa ? 'برندها' : 'Brands'}</Link>
          <span>/</span>
          <span className="text-ariwatch-black">{isFa ? brand.nameFa : brand.nameEn}</span>
        </nav>

        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 border-b border-gray-200 pb-8">
          <div className="max-w-3xl">
            <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-ariwatch-red mb-2">
              {isFa ? brand.originFa : brand.originEn} · {isFa ? brand.nameEn : brand.nameFa}
            </p>
            <h1 className="font-serif text-3xl md:text-5xl text-ariwatch-black mb-4">
              {isFa ? `ساعت‌های اورجینال ${brand.nameFa}` : `Original ${brand.nameEn} Watches`}
            </h1>
            <p className="text-sm md:text-base text-gray-600 leading-7">
              {isFa ? brand.introFa : brand.introEn}
            </p>
          </div>
          <Link
            href={conciergeHref}
            className="shrink-0 border border-ariwatch-black px-5 py-3 text-xs font-medium text-ariwatch-black hover:bg-ariwatch-black hover:text-white transition-colors text-center"
          >
            {isFa ? `سفارش اختصاصی ${brand.nameFa}` : `Request ${brand.nameEn} Model`}
          </Link>
        </header>

        <div className="flex flex-wrap gap-2 mb-10" aria-label={isFa ? 'سایر برندها' : 'Other brands'}>
          {BRAND_CATALOG.map(item => {
            const active = item.slug === brand.slug;
            return (
              <Link
                key={item.slug}
                href={`/${lang}/brands/${item.slug}`}
                className={`px-3 py-1.5 text-xs border transition-colors ${
                  active
                    ? 'bg-ariwatch-black text-white border-ariwatch-black'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-ariwatch-black'
                }`}
              >
                {isFa ? item.nameFa : item.nameEn}
              </Link>
            );
          })}
        </div>

        {brandWatches.length > 0 && (
          <ProductGrid
            lang={lang}
            dict={dict}
            isFa={isFa}
            watches={brandWatches}
            currentCategory="all"
            query={brand.nameEn}
          />
        )}

        <OriginalRequestWidget
          variant={brandWatches.length > 0 ? 'banner' : 'empty'}
          lang={lang}
          initialQuery={brand.nameEn}
          source="catalog_form"
        />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(brandJsonLd(brand, brandWatches, lang)) }}
        />
      </div>
    </div>
  );
}
