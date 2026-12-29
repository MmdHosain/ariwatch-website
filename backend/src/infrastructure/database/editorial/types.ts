export type SeedBlock =
  | { type: 'text'; text: string }
  | { type: 'sku'; sku: string };

export interface SeedEditorialArticle {
  lang: 'fa' | 'en';
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: string;
  blocks: SeedBlock[];
}
