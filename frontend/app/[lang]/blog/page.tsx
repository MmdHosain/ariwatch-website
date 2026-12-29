import Link from 'next/link';
import { blogService } from '../../../services/blog.service';
import { pageMetadata } from '../../../services/seo';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang = raw === 'en' ? 'en' : 'fa';
  return pageMetadata(
    lang,
    '/blog',
    lang === 'fa' ? 'مجله ساعت | آری‌واچ' : 'Watch Journal | Ariwatch',
    lang === 'fa'
      ? 'مقالات تخصصی انتخاب، تشخیص اصالت، مقایسه و نگهداری ساعت‌های لوکس اورجینال در مجله آری‌واچ.'
      : 'Expert guides on authenticity, sizing, comparisons, and caring for original luxury watches.',
  );
}

export default async function BlogPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang = raw === 'en' ? 'en' : 'fa';
  const fa = lang === 'fa';
  let articles: Awaited<ReturnType<typeof blogService.list>> = [];
  let failed = false;
  try {
    articles = await blogService.list(lang);
  } catch {
    failed = true;
  }

  return (
    <div className="pt-20 md:pt-36 pb-16 md:pb-24 px-4 sm:px-6 md:px-12 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12 border-b border-gray-100 pb-8">
        <div>
          <p className="text-xs uppercase tracking-widest text-ariwatch-red mb-4">ARIWATCH JOURNAL</p>
          <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl mb-4">
            {fa ? 'مجله تخصصی ساعت' : 'The Watch Journal'}
          </h1>
          <p className="text-gray-500 max-w-2xl leading-7">
            {fa
              ? 'بررسی‌های فنی، راهنمای تشخیص اصالت، مقایسه مدل‌های کلکسیونی و اصول نگهداری ساعت‌های مکانیکی برای انتخابی آگاهانه.'
              : 'Technical comparisons, authenticity checks, sizing guides, and mechanical care essentials written for informed collectors.'}
          </p>
        </div>
        {articles.length > 0 && (
          <span className="text-xs font-bold tracking-widest uppercase text-gray-500 shrink-0">
            {fa
              ? `${articles.length.toLocaleString('fa-IR')} مقاله منتشرشده`
              : `${articles.length} published articles`}
          </span>
        )}
      </div>

      {failed ? (
        <p role="alert" className="p-8 bg-red-50 text-red-700">
          {fa ? 'بارگذاری مطالب انجام نشد. لطفاً دوباره تلاش کنید.' : 'Could not load articles. Please try again.'}{' '}
          <Link href={`/${lang}/blog`} className="underline">{fa ? 'تلاش دوباره' : 'Retry'}</Link>
        </p>
      ) : !articles.length ? (
        <div className="bg-gray-50 p-10">
          <h2 className="text-xl mb-3">{fa ? 'مطالب تازه به‌زودی منتشر می‌شوند.' : 'New articles are coming soon.'}</h2>
          <Link href={`/${lang}/watches`} className="text-ariwatch-red underline">
            {fa ? 'مشاهده ساعت‌ها' : 'Explore the watches'}
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {articles.map(article => (
            <article
              key={article.id}
              className="group border border-gray-200 hover:border-ariwatch-black transition-colors p-7 md:p-9 flex flex-col justify-between bg-white"
            >
              <div>
                {article.publishedAt && (
                  <time dateTime={article.publishedAt} className="text-xs text-gray-500">
                    {new Date(article.publishedAt).toLocaleDateString(fa ? 'fa-IR' : 'en-US')}
                  </time>
                )}
                <h2 className="text-2xl font-serif mt-3 mb-4 leading-snug">
                  <Link href={`/${lang}/blog/${encodeURIComponent(article.slug)}`} className="group-hover:text-ariwatch-red transition-colors">
                    {article.title}
                  </Link>
                </h2>
                <p className="text-gray-600 leading-7 mb-6">{article.excerpt}</p>
              </div>
              <Link href={`/${lang}/blog/${encodeURIComponent(article.slug)}`} className="text-sm font-medium text-ariwatch-red underline w-fit">
                {fa ? 'خواندن مقاله' : 'Read article'}
              </Link>
            </article>
          ))}
        </div>
      )}

      <section className="mt-14 bg-ariwatch-cream border border-gray-100 p-8 md:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div>
          <h2 className="font-serif text-2xl mb-2">
            {fa ? 'پیش از خرید نیاز به راهنمای سریع دارید؟' : 'Need a quick reference before buying?'}
          </h2>
          <p className="text-sm text-gray-600 leading-7">
            {fa
              ? 'در راهنمای خرید آری‌واچ، جدول سایز مچ، تفاوت اورجینال و های‌کپی و شرایط پرداخت و ارسال بیمه‌شده را ببینید.'
              : 'Explore our wrist-sizing table, category comparison, payment paths, and insured delivery standards.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link href={`/${lang}/support`} className="bg-ariwatch-black text-white px-6 py-3 text-xs font-bold">
            {fa ? 'راهنمای خرید' : 'BUYING GUIDE'}
          </Link>
          <Link href={`/${lang}/concierge`} className="border border-ariwatch-black px-6 py-3 text-xs font-bold">
            {fa ? 'مشاوره اختصاصی' : 'CONCIERGE'}
          </Link>
        </div>
      </section>
    </div>
  );
}
