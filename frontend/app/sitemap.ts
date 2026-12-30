import type { MetadataRoute } from 'next';
import { siteUrl } from '../services/seo';
import { watchService } from '../services/watch.service';
import { blogService } from '../services/blog.service';
import { BRAND_CATALOG } from '../services/catalog/brands';

export const dynamic = 'force-dynamic';

const STATIC_PATHS = [
  '',
  '/watches',
  '/brands',
  '/blog',
  '/story',
  '/story/arash-khandan',
  '/story/melina',
  '/story/company',
  '/story/behind-the-scenes',
  '/support',
  '/concierge',
  '/terms',
  '/privacy',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, english, persian] = await Promise.allSettled([
    watchService.getAll(),
    blogService.list('en'),
    blogService.list('fa'),
  ]);
  const watches = products.status === 'fulfilled' ? products.value : [];
  const result: MetadataRoute.Sitemap = [];
  for (const lang of ['en', 'fa']) {
    for (const path of STATIC_PATHS) {
      result.push({
        url: `${siteUrl()}/${lang}${path}`,
        changeFrequency: 'weekly',
        priority: path === '' ? 1 : path === '/support' || path === '/story' || path === '/blog' ? 0.8 : 0.7,
      });
    }
    for (const brand of BRAND_CATALOG) {
      result.push({ url: `${siteUrl()}/${lang}/brands/${brand.slug}`, changeFrequency: 'weekly', priority: 0.85 });
    }
    for (const watch of watches) {
      result.push({ url: `${siteUrl()}/${lang}/watches/${watch.id}`, changeFrequency: 'daily', priority: 0.8 });
    }
  }
  for (const response of [english, persian]) {
    if (response.status === 'fulfilled') {
      for (const article of response.value) {
        result.push({
          url: `${siteUrl()}/${article.lang}/blog/${encodeURIComponent(article.slug)}`,
          lastModified: article.updatedAt,
          changeFrequency: 'monthly',
          priority: 0.7,
        });
      }
    }
  }
  return result;
}
