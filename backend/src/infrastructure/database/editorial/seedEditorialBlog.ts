import type { Prisma } from '@prisma/client';
import type { PrismaTx } from '../../../domain/ports/Database';
import { ARTICLES_EN_1 } from './articlesEn1';
import { ARTICLES_EN_2 } from './articlesEn2';
import { ARTICLES_FA_1 } from './articlesFa1';
import { ARTICLES_FA_2 } from './articlesFa2';
import type { SeedEditorialArticle } from './types';

export const ALL_EDITORIAL_ARTICLES: SeedEditorialArticle[] = [
  ...ARTICLES_FA_1,
  ...ARTICLES_FA_2,
  ...ARTICLES_EN_1,
  ...ARTICLES_EN_2,
];

type StoredBlogBlock = { type: 'text'; text: string } | { type: 'product'; watchId: string };

export async function seedEditorialBlog(tx: PrismaTx): Promise<{ inserted: number; skipped: number }> {
  const skus = Array.from(
    new Set(
      ALL_EDITORIAL_ARTICLES.flatMap(article =>
        article.blocks.flatMap(block => (block.type === 'sku' ? [block.sku] : [])),
      ),
    ),
  );

  const watches = skus.length
    ? await tx.watch.findMany({
        where: { sku: { in: skus }, status: 'published' },
        select: { id: true, sku: true },
      })
    : [];

  const skuToId = new Map<string, string>();
  for (const row of watches) {
    if (row.sku) skuToId.set(row.sku, row.id);
  }

  let inserted = 0;
  let skipped = 0;

  for (const item of ALL_EDITORIAL_ARTICLES) {
    const existing = await tx.blogArticle.findUnique({
      where: { lang_slug: { lang: item.lang, slug: item.slug } },
      select: { id: true },
    });
    if (existing) {
      skipped++;
      continue;
    }

    const blocks: StoredBlogBlock[] = [];
    for (const block of item.blocks) {
      if (block.type === 'text') {
        blocks.push({ type: 'text', text: block.text });
      } else {
        const watchId = skuToId.get(block.sku);
        if (watchId) blocks.push({ type: 'product', watchId });
      }
    }

    if (!blocks.length) continue;

    await tx.blogArticle.create({
      data: {
        lang: item.lang,
        slug: item.slug,
        title: item.title,
        excerpt: item.excerpt,
        blocks: blocks as unknown as Prisma.InputJsonValue,
        status: 'published',
        publishedAt: new Date(item.publishedAt),
      },
    });
    inserted++;
  }

  return { inserted, skipped };
}
