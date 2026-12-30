import Link from 'next/link';
import { pageMetadata } from '../../../services/seo';
import { watchService } from '../../../services/watch.service';
import { getBrandsWithCounts } from '../../../services/catalog/brands';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === 'en' ? 'en' : 'fa';
  return pageMetadata(
    lang,
    '/brands',
    lang === 'fa'
      ? 'برندهای ساعت اورجینال | خرید ساعت سوئیسی و ژاپنی اصل | آری‌واچ'
      : 'Original Watch Brands | Swiss & Japanese Timepieces | AriWatch',
    lang === 'fa'
      ? 'مشاهده کامل برندهای ساعت اورجینال در آری‌واچ شامل امگا، رولکس، کارتیه، لونژین، تودور، برایتلینگ، تیسوت، سیکو و کاسیو.'
      : 'Browse all original watch brands at AriWatch including Omega, Rolex, Cartier, Longines, Tudor, Breitling, Tissot, Seiko, and Casio.'
  );
}

export default async function BrandsDirectoryPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === 'en' ? 'en' : 'fa';
  const isFa = lang === 'fa';
  const watches = await watchService.getAll().catch(() => []);
  const brands = getBrandsWithCounts(watches);

  return (
    <div className="w-full min-h-screen bg-white pt-24 md:pt-32 pb-20">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-12">
        <nav aria-label="Breadcrumb" className="text-xs text-gray-500 mb-6 flex items-center gap-2">
          <Link href={`/${lang}`} className="hover:text-ariwatch-black">{isFa ? 'خانه' : 'Home'}</Link>
          <span>/</span>
          <span className="text-ariwatch-black">{isFa ? 'برندها' : 'Brands'}</span>
        </nav>

        <header className="max-w-3xl mb-12">
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-ariwatch-red mb-3">
            {isFa ? 'کاتالوگ برندهای اورجینال' : 'AUTHENTIC BRAND DIRECTORY'}
          </p>
          <h1 className="font-serif text-3xl md:text-5xl text-ariwatch-black mb-4">
            {isFa ? 'برندهای ساعت اورجینال' : 'Original Watch Brands'}
          </h1>
          <p className="text-sm md:text-base text-gray-600 leading-7">
            {isFa
              ? 'مجموعه‌ای منتخب از معتبرترین برندهای سوئیسی و ژاپنی در آری‌واچ. برند مورد نظر خود را انتخاب کنید تا مدل‌های موجود و امکان سفارش اختصاصی را ببینید.'
              : 'Explore our curated directory of authentic Swiss and Japanese watchmakers. Select any brand to view current references or request a specific model.'}
          </p>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {brands.map(brand => (
            <Link
              key={brand.slug}
              href={`/${lang}/brands/${brand.slug}`}
              className="group border border-gray-200 p-6 hover:border-ariwatch-black transition-colors flex flex-col justify-between bg-white"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-3">
                  <span className="text-[10px] tracking-[0.18em] uppercase text-gray-500">
                    {isFa ? brand.originFa : brand.originEn}
                  </span>
                  <span className="text-xs text-gray-500 tabular-nums">
                    {brand.count.toLocaleString(isFa ? 'fa-IR' : 'en-US')} {isFa ? 'مدل' : brand.count === 1 ? 'model' : 'models'}
                  </span>
                </div>
                <h2 className="font-serif text-2xl text-ariwatch-black group-hover:text-ariwatch-red transition-colors">
                  {isFa ? brand.nameFa : brand.nameEn}
                </h2>
                <p className="text-xs text-gray-400 tracking-[0.12em] uppercase mt-1">
                  {isFa ? brand.nameEn : brand.nameFa}
                </p>
                <p className="text-xs text-gray-600 leading-6 mt-4">
                  {isFa ? brand.introFa : brand.introEn}
                </p>
              </div>
              <span className="inline-block mt-6 text-xs font-medium text-ariwatch-black underline underline-offset-4 decoration-gray-300 group-hover:text-ariwatch-red group-hover:decoration-ariwatch-red">
                {isFa ? `مشاهده ساعت‌های ${brand.nameFa}` : `Explore ${brand.nameEn}`}
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-16 border border-gray-200 bg-[#faf9f6] p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-center md:text-start">
            <h2 className="font-serif text-xl text-ariwatch-black">
              {isFa ? 'برند یا رفرنس خاصی مد نظرتان است؟' : 'Looking for a brand outside our current list?'}
            </h2>
            <p className="text-xs md:text-sm text-gray-600 mt-1">
              {isFa ? 'تیم کانسیرژ آری‌واچ امکان تامین اختصاصی برندهایی مانند پتک فیلیپ، اودمار پیگه و مدل‌های کمیاب را دارد.' : 'Our concierge sources rare references and brands upon private request.'}
            </p>
          </div>
          <Link href={`/${lang}/concierge`} className="shrink-0 bg-ariwatch-black text-white px-6 py-3 text-xs font-bold hover:bg-ariwatch-red transition-colors">
            {isFa ? 'درخواست تامین اختصاصی' : 'PRIVATE CONCIERGE'}
          </Link>
        </div>
      </div>
    </div>
  );
}
