import type { Metadata } from 'next';
import { Watch } from '../types';
import { BlogArticle } from './blog.service';
import { displayPrice, productStock, selectedPrice } from './catalog/pricing';
import { localMediaUrl } from './media';
import type { BrandDefinition } from './catalog/brands';

const DEFAULT_OG_IMAGE = '/resourses/editorial-omega-2.jpg';
export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
const normalizePath = (path: string) => (!path ? '' : path.startsWith('/') ? path : `/${path}`);

export function pageMetadata(
  lang: string,
  path: string,
  title: string,
  description: string,
  options?: { image?: string; noIndex?: boolean }
): Metadata {
  const base = siteUrl(), cleanPath = normalizePath(path), url = `${base}/${lang}${cleanPath}`;
  const image = options?.image || DEFAULT_OG_IMAGE;
  return {
    title, description, metadataBase: new URL(base),
    alternates: {
      canonical: url,
      languages: { 'fa-IR': `${base}/fa${cleanPath}`, 'en-US': `${base}/en${cleanPath}`, 'x-default': `${base}/fa${cleanPath}` },
    },
    openGraph: {
      title, description, url, type: 'website',
      siteName: lang === 'fa' ? 'آری‌واچ | AriWatch' : 'AriWatch',
      locale: lang === 'fa' ? 'fa_IR' : 'en_US',
      alternateLocale: lang === 'fa' ? ['en_US'] : ['fa_IR'],
      images: [{ url: image, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
    ...(options?.noIndex ? { robots: { index: false, follow: true } } : {}),
  };
}

export function homeMetadata(lang: string): Metadata {
  const fa = lang === 'fa';
  return pageMetadata(
    lang, '',
    fa ? 'آری‌واچ | خرید ساعت مچی اورجینال سوئیسی و ژاپنی با تضمین اصالت' : 'AriWatch | Authentic Swiss & Japanese Luxury Watches',
    fa
      ? 'خرید ساعت اورجینال امگا، رولکس، کارتیه، لونژین، تودور، برایتلینگ، تیسوت، سیکو و کاسیو با قیمت شفاف، مشاوره تخصصی و ارسال بیمه‌شده در آری‌واچ.'
      : 'Shop original Omega, Rolex, Cartier, Longines, Tudor, Breitling, Tissot, Seiko, and Casio watches with transparent pricing and private concierge.'
  );
}

export function watchesCatalogMetadata(lang: string, params?: { category?: string; query?: string }): Metadata {
  const fa = lang === 'fa', q = (params?.query || '').trim();
  if (q) {
    return pageMetadata(
      lang, '/watches',
      fa ? `جست‌وجوی «${q}» در ساعت‌ها | آری‌واچ` : `Search "${q}" | AriWatch`,
      fa ? `نتایج جست‌وجو برای «${q}» در مجموعه ساعت‌های آری‌واچ.` : `Search results for "${q}" in the AriWatch catalog.`,
      { noIndex: true }
    );
  }
  if (params?.category === 'original') {
    return pageMetadata(
      lang, '/watches',
      fa ? 'ساعت‌های اورجینال سوئیسی و ژاپنی | قیمت و خرید | آری‌واچ' : 'Original Swiss & Japanese Watches | AriWatch',
      fa
        ? 'مشاهده و استعلام قیمت ساعت‌های مچی اورجینال سوئیسی و ژاپنی با ضمانت اصالت و مشاوره تخصصی در آری‌واچ.'
        : 'Explore authentic Swiss and Japanese watches with verified pricing and specialist consultation at AriWatch.'
    );
  }
  return pageMetadata(
    lang, '/watches',
    fa ? 'مجموعه ساعت‌های اورجینال | قیمت و خرید ساعت مچی اصل | آری‌واچ' : 'Watch Collection | Original Luxury Timepieces | AriWatch',
    fa
      ? 'مرور کامل ساعت‌های مچی لوکس اورجینال از ۱۵ برند معتبر سوئیسی و ژاپنی با امکان مقایسه و مشاوره فوری در آری‌واچ.'
      : 'Browse our complete collection of original luxury watches across 15 Swiss and Japanese brands at AriWatch.'
  );
}

export function privatePageMetadata(lang: string, titleFa: string, titleEn: string): Metadata {
  return { title: lang === 'fa' ? `${titleFa} | آری‌واچ` : `${titleEn} | AriWatch`, robots: { index: false, follow: true } };
}

export function watchMetadata(watch: Watch, lang: string): Metadata {
  const data = watch as Watch & { metaTitle?: string; metaDescription?: string; features?: string };
  const title = data.metaTitle || `${watch.name} | Ariwatch`;
  const description = data.metaDescription || `${watch.name}. ${data.features || watch.description}`.slice(0, 320);
  return pageMetadata(lang, `/watches/${watch.id}`, title, description, { image: localMediaUrl(watch.imageUrl) });
}

export function articleMetadata(article: BlogArticle, lang: string): Metadata {
  const base = pageMetadata(lang, `/blog/${encodeURIComponent(article.slug)}`, `${article.title} | Ariwatch`, article.excerpt);
  return { ...base, openGraph: { ...base.openGraph, type: 'article', publishedTime: article.publishedAt || undefined, modifiedTime: article.updatedAt } };
}

export const safeJsonLd = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

function safeHttpsUrls(urls: string[]): string[] {
  const valid: string[] = [];
  for (const raw of urls) {
    try {
      const parsed = new URL((raw || '').trim());
      if (parsed.protocol === 'https:') valid.push(parsed.toString());
    } catch { /* ignore invalid URLs */ }
  }
  return Array.from(new Set(valid));
}

export function homeJsonLd(lang: string, socialUrls: string[] = []) {
  const base = siteUrl(), sameAs = safeHttpsUrls(socialUrls);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization', '@id': `${base}/#organization`,
        name: 'AriWatch', alternateName: 'آری‌واچ', url: base,
        logo: `${base}/resourses/ariwatch-logo.jpg`,
        ...(sameAs.length ? { sameAs } : {}),
      },
      {
        '@type': 'WebSite', '@id': `${base}/#website`,
        url: `${base}/${lang}`, name: lang === 'fa' ? 'آری‌واچ' : 'AriWatch',
        inLanguage: lang === 'fa' ? 'fa-IR' : 'en-US',
        publisher: { '@id': `${base}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: `${base}/${lang}/watches?q={search_term_string}` },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };
}

export function watchJsonLd(watch: Watch, lang: string) {
  const url = `${siteUrl()}/${lang}/watches/${watch.id}`;
  const prices = watch.variants?.length
    ? watch.variants.map(variant => selectedPrice(watch, variant.id).price ?? 0)
    : [displayPrice(watch).price ?? 0];
  return {
    '@context': 'https://schema.org', '@type': 'Product', name: watch.name, description: watch.description,
    image: new URL(localMediaUrl(watch.imageUrl), siteUrl()).href, url,
    ...(watch.sku ? { sku: watch.sku } : {}),
    offers: {
      '@type': 'AggregateOffer', url, priceCurrency: 'IRR',
      lowPrice: Math.min(...prices) * 10, highPrice: Math.max(...prices) * 10,
      offerCount: prices.length,
      availability: `https://schema.org/${productStock(watch) > 0 ? 'InStock' : 'OutOfStock'}`,
    },
  };
}

export function brandMetadata(brand: BrandDefinition, lang: string): Metadata {
  return pageMetadata(lang, `/brands/${brand.slug}`, lang === 'fa' ? brand.seoTitleFa : brand.seoTitleEn, lang === 'fa' ? brand.seoDescriptionFa : brand.seoDescriptionEn);
}

export function brandJsonLd(brand: BrandDefinition, watches: Watch[], lang: string) {
  const url = `${siteUrl()}/${lang}/brands/${brand.slug}`;
  return {
    '@context': 'https://schema.org', '@type': 'CollectionPage',
    name: lang === 'fa' ? `ساعت‌های اورجینال ${brand.nameFa}` : `Original ${brand.nameEn} Watches`,
    description: lang === 'fa' ? brand.seoDescriptionFa : brand.seoDescriptionEn,
    url, inLanguage: lang === 'fa' ? 'fa-IR' : 'en-US',
    mainEntity: {
      '@type': 'ItemList', numberOfItems: watches.length,
      itemListElement: watches.map((w, idx) => ({
        '@type': 'ListItem', position: idx + 1, name: w.name,
        url: `${siteUrl()}/${lang}/watches/${w.id}`,
        image: new URL(localMediaUrl(w.imageUrl), siteUrl()).href,
      })),
    },
  };
}
