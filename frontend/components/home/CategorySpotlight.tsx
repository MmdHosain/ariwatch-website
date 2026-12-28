import Link from 'next/link';
import type { SpotlightsConfig } from '../../services/store-settings';

export function CategorySpotlight({
  lang,
  dict,
  isFa,
  config,
}: {
  lang: string;
  dict: any;
  isFa: boolean;
  config?: SpotlightsConfig;
}) {
  const imageUrl = config?.originalImageUrl || '/resourses/photo-1612817159949-195b6eb9e31a.jpg';
  const showBag = config?.showOriginalBagButton ?? true;

  return (
    <section className="w-full bg-white py-14 md:py-20 px-4 sm:px-6 md:px-12">
      <p data-reveal="up" className="text-center text-[11px] font-medium tracking-[0.25em] uppercase text-gray-500 mb-10">
        {isFa ? 'تاریخچه ساعت‌سازی' : 'HOROLOGICAL HERITAGE'}
      </p>
      <div className="max-w-[1140px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 lg:gap-20 items-center">
        {/* Left Square Packshot Card */}
        <div data-reveal="media" className="relative aspect-square bg-[#111111] flex items-center justify-center overflow-hidden">
          <img
            src={imageUrl}
            alt={isFa ? 'تاریخچه ساعت‌های کلاسیک' : 'Watchmaking Heritage'}
            loading="lazy"
            className="w-full h-full object-cover"
          />
          {showBag && (
            <Link
              href={`/${lang}/watches?category=original`}
              aria-label={dict.categorySpotlight.cta}
              className="absolute bottom-5 right-5 w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-md hover:scale-105 transition-transform z-10"
            >
              <svg className="w-4 h-4 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            </Link>
          )}
        </div>

        {/* Right Text Block */}
        <div data-reveal="up" data-reveal-delay="1" className="flex flex-col items-start">
          <h2 className="font-serif text-2xl sm:text-3xl md:text-5xl font-light text-[#c8102e] uppercase tracking-[0.14em] leading-tight mb-5 md:mb-6">
            {isFa ? 'یک نماد ماندگار در گذر زمان' : 'AN ICON THROUGH TIME'}
          </h2>
          <p className="text-gray-600 text-xs md:text-sm leading-relaxed mb-8 max-w-md">
            {isFa
              ? 'دهه‌ها میراث ساعت‌سازی لوکس را کشف کنید؛ از نخستین موتورهای مکانیکی دقیق تا طراحی‌های نمادینی که تاریخ زمان‌سنجی را شکل دادند.'
              : 'Discover decades of iconic horological craftsmanship and learn more about the history, pioneering spirit, and design evolution of timeless watches.'}
          </p>
          <Link
            href={`/${lang}/story`}
            className="inline-block border border-gray-300 px-8 py-3.5 text-[10px] md:text-xs font-bold tracking-[0.18em] text-[#1a1a1a] uppercase hover:border-black transition-colors"
          >
            {isFa ? 'کشف تاریخچه' : 'DISCOVER'}
          </Link>
        </div>
      </div>
    </section>
  );
}
