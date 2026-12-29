import Link from 'next/link';
import { notFound } from 'next/navigation';
import { blogService } from '../../../../services/blog.service';
import { articleMetadata, safeJsonLd, siteUrl } from '../../../../services/seo';
import { watchService } from '../../../../services/watch.service';
import { getDictionary } from '../../../dictionaries';
import { ArticleBlocks } from '../../../../components/blog/ArticleBlocks';
import { BlogComments } from '../../../../components/blog/BlogComments';

type Props = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang: raw, slug } = await params;
  const lang = raw === 'en' ? 'en' : 'fa';
  const article = await blogService.detail(slug, lang);
  return article
    ? articleMetadata(article, lang)
    : { title: lang === 'fa' ? 'مطلب یافت نشد' : 'Article not found', robots: { index: false } };
}

export default async function ArticlePage({ params }: Props) {
  const { lang: raw, slug } = await params;
  const lang = raw === 'en' ? 'en' : 'fa';
  const fa = lang === 'fa';
  const article = await blogService.detail(slug, lang);
  if (!article) notFound();

  const products = new Map(
    await Promise.all(
      article.blocks
        .filter(block => block.type === 'product')
        .map(async block => [block.watchId, await watchService.getById(block.watchId).catch(() => null)] as const),
    ),
  );

  const wordCount = article.blocks
    .filter(block => block.type === 'text')
    .reduce((sum, block) => sum + block.text.split(/\s+/).filter(Boolean).length, 0);
  const readMinutes = Math.max(2, Math.round(wordCount / 180));
  const dict = await getDictionary(lang);

  return (
    <article className="pt-20 md:pt-36 pb-16 md:pb-24 px-4 sm:px-6 max-w-3xl mx-auto">
      <Link href={`/${lang}/blog`} className="text-sm text-ariwatch-red underline">
        {fa ? 'بازگشت به مجله' : 'Back to the journal'}
      </Link>
      <h1 className="font-serif text-3xl md:text-5xl leading-tight mt-8 mb-6">{article.title}</h1>
      <p className="text-lg text-gray-500 leading-8 mb-5">{article.excerpt}</p>
      <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 border-b border-gray-100 pb-5">
        {article.publishedAt && (
          <time dateTime={article.publishedAt}>
            {new Date(article.publishedAt).toLocaleDateString(fa ? 'fa-IR' : 'en-US')}
          </time>
        )}
        <span>·</span>
        <span>{fa ? `زمان مطالعه: حدود ${readMinutes.toLocaleString('fa-IR')} دقیقه` : `${readMinutes} min read`}</span>
      </div>

      <ArticleBlocks blocks={article.blocks} lang={lang} products={products} />

      <div className="mt-12 bg-ariwatch-cream border border-gray-100 p-6 md:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
        <p className="text-sm text-gray-700 leading-7">
          {fa
            ? 'برای بررسی اصالت، موجودی روز یا انتخاب سایز مناسب مچ خود می‌توانید از راهنمای خرید یا مشاور اختصاصی استفاده کنید.'
            : 'Explore our buying guide for sizing and policy details, or reach our concierge for availability and verification.'}
        </p>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link href={`/${lang}/watches?category=original`} className="bg-ariwatch-black text-white px-5 py-2.5 text-xs font-bold">
            {fa ? 'ساعت‌های اورجینال' : 'ORIGINAL WATCHES'}
          </Link>
          <Link href={`/${lang}/support`} className="border border-ariwatch-black px-5 py-2.5 text-xs font-bold">
            {fa ? 'راهنمای خرید' : 'BUYING GUIDE'}
          </Link>
          <Link href={`/${lang}/concierge`} className="border border-gray-300 bg-white px-5 py-2.5 text-xs font-bold">
            {fa ? 'کانسیرژ' : 'CONCIERGE'}
          </Link>
        </div>
      </div>

      <BlogComments id={article.id} slug={article.slug} lang={lang} dict={dict} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd({
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: article.title,
            description: article.excerpt,
            inLanguage: lang,
            datePublished: article.publishedAt,
            dateModified: article.updatedAt,
            mainEntityOfPage: `${siteUrl()}/${lang}/blog/${encodeURIComponent(article.slug)}`,
            publisher: { '@type': 'Organization', name: 'Ariwatch' },
          }),
        }}
      />
    </article>
  );
}
