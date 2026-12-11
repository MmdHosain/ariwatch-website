export function BrandMarquee({ lang, dict, isFa }: { lang: string, dict: any, isFa: boolean }) {
  return (
    <div className="py-5 border-y border-gray-200/60 bg-[#fdfcfb] overflow-hidden flex" dir="ltr">
      <div className="flex w-max animate-marquee lg:animate-none lg:w-full lg:justify-center lg:flex-wrap lg:px-6">
        <div className="flex shrink-0 items-center gap-8 sm:gap-12 pe-8 sm:pe-12 lg:pe-0">
          {dict.brandMarquee.map((brand: string, idx: number) => (
            <span key={idx} className="font-serif text-ariwatch-gray/80 uppercase tracking-[0.2em] text-xs sm:text-sm md:text-base font-semibold whitespace-nowrap">
              {brand}
            </span>
          ))}
        </div>
        {/* Duplicate for infinite crawl on mobile & tablet */}
        <div className="flex shrink-0 items-center gap-8 sm:gap-12 pe-8 sm:pe-12 lg:hidden" aria-hidden="true">
          {dict.brandMarquee.map((brand: string, idx: number) => (
            <span key={`dup-${idx}`} className="font-serif text-ariwatch-gray/80 uppercase tracking-[0.2em] text-xs sm:text-sm md:text-base font-semibold whitespace-nowrap">
              {brand}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
