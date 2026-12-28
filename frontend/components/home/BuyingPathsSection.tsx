"use client";

import { DEFAULT_STOREFRONT_CONFIG, type BuyingPathsConfig } from "../../services/store-settings";
import { BuyingPathCard, type BuyingPathCardData } from "./buying-paths/BuyingPathCard";
import { BuyingPathsControls } from "./buying-paths/BuyingPathsControls";
import { useBuyingPathsCarousel } from "./buying-paths/useBuyingPathsCarousel";

export function BuyingPathsSection({
  lang,
  dict,
  isFa,
  config,
}: {
  lang: string;
  dict: any;
  isFa: boolean;
  config?: BuyingPathsConfig;
}) {
  const cfg = config || DEFAULT_STOREFRONT_CONFIG.buyingPaths;

  const cards: BuyingPathCardData[] = cfg.enabled
    ? [
        {
          key: "original",
          enabled: cfg.showOriginalCard,
          tag: dict.home.pathOriginal,
          badgeStyle: "bg-[#c8102e] text-white",
          sub: dict.home.pathOriginalSub,
          title: dict.home.pathOriginalTitle || dict.home.originalWatches,
          desc: dict.home.pathOriginalDesc,
          cta: dict.home.viewOriginal,
          href: `/${lang}/watches?category=original`,
          image: cfg.originalImageUrl || "/resourses/photo-1522312346375-d1a52e2b99b3.jpg",
        },
        {
          key: "highcopy",
          enabled: cfg.showHighCopyCard,
          tag: dict.home.pathHighCopy,
          badgeStyle: "bg-[#f4f1ea] text-[#1a1a1a]",
          sub: dict.home.pathHighCopySub,
          title: dict.home.pathHighCopyTitle,
          desc: dict.home.pathHighCopyDesc,
          cta: dict.home.viewHighCopy,
          href: `/${lang}/watches?category=highcopy`,
          image: cfg.highCopyImageUrl || "/resourses/photo-1614164185128-e4ec99c436d7.jpg",
        },
        {
          key: "custom",
          enabled: cfg.showCustomCard,
          tag: dict.home.pathCustom,
          badgeStyle: "bg-[#c8102e] text-white",
          sub: dict.home.pathCustomSub,
          title: dict.home.pathCustomTitle,
          desc: dict.home.pathCustomDesc,
          cta: dict.home.requestModel,
          href: `/${lang}/concierge`,
          image: cfg.customImageUrl || "/resourses/lifestyle-watch-2.jpg",
        },
      ].filter((card) => card.enabled)
    : [];

  const {
    sectionRef,
    didDragRef,
    isDragging,
    hasMultiple,
    safeActiveIndex,
    selectCard,
    handlePointerDown,
    handlePointerMove,
    handlePointerEnd,
  } = useBuyingPathsCarousel(cards.length, isFa);

  if (!cfg.enabled) return null;
  if (!cards.length && !cfg.showHeader) return null;

  const title = (isFa ? cfg.customTitleFa : cfg.customTitleEn) || dict.home.chooseType;
  const subtitle = (isFa ? cfg.customSubtitleFa : cfg.customSubtitleEn) || dict.home.threePaths;
  const runwayStyle = hasMultiple
    ? { height: `calc(100svh + ${(cards.length - 1) * 80}svh)` }
    : undefined;
  const trackTransform = hasMultiple
    ? `translate3d(calc(${(isFa ? 1 : -1) * safeActiveIndex} * (var(--card-w) + var(--card-gap))), 0, 0)`
    : undefined;

  return (
    <section
      ref={sectionRef}
      dir={isFa ? "rtl" : "ltr"}
      style={runwayStyle}
      className="relative w-full bg-white"
    >
      <div className="sticky top-0 h-[100svh] min-h-[560px] w-full overflow-hidden bg-white border-b border-gray-200/80 flex flex-col justify-between pt-14 sm:pt-16 md:pt-20 pb-5 sm:pb-6 md:pb-8">
        {cfg.showHeader && (
          <div className="shrink-0 w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-12">
            <div data-reveal="up" className="text-center max-w-2xl mx-auto mb-3 sm:mb-4 md:mb-5">
              <span className="text-[10px] md:text-[11px] font-medium tracking-[0.24em] text-[#c8102e] uppercase block mb-1.5">
                {subtitle}
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-light text-[#1a1a1a] uppercase tracking-[0.14em] leading-tight mb-2">
                {title}
              </h2>
              <p className="text-xs md:text-sm text-gray-500 leading-relaxed">
                {dict.home.chooseTypeDesc}
              </p>
            </div>
          </div>
        )}

        {cards.length > 0 && (
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label={title}
            data-reveal="fade"
            data-reveal-delay="1"
            onKeyDown={(e) => {
              if (!hasMultiple) return;
              if (e.key === "ArrowLeft") {
                e.preventDefault();
                selectCard(isFa ? safeActiveIndex + 1 : safeActiveIndex - 1);
              } else if (e.key === "ArrowRight") {
                e.preventDefault();
                selectCard(isFa ? safeActiveIndex - 1 : safeActiveIndex + 1);
              }
            }}
            className="flex-1 min-h-0 flex items-center w-full relative [--card-w:min(82vw,340px)] sm:[--card-w:min(58vw,440px)] lg:[--card-w:min(44vw,520px)] xl:[--card-w:min(38vw,560px)] [--card-gap:16px] sm:[--card-gap:24px] lg:[--card-gap:32px]"
          >
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              onPointerLeave={handlePointerEnd}
              style={{ transform: trackTransform }}
              className={`h-full w-full flex items-center select-none touch-pan-y ${
                hasMultiple
                  ? `gap-[var(--card-gap)] ps-[calc(50%-var(--card-w)/2)] will-change-transform transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isDragging ? "cursor-grabbing" : "cursor-grab"
                    }`
                  : "justify-center px-4"
              }`}
            >
              {cards.map((card, idx) => (
                <BuyingPathCard
                  key={card.key}
                  card={card}
                  isActive={idx === safeActiveIndex}
                  hasMultiple={hasMultiple}
                  showBadges={cfg.showBadges}
                  isFa={isFa}
                  didDragRef={didDragRef}
                  onSelect={() => selectCard(idx)}
                />
              ))}
            </div>
          </div>
        )}

        {hasMultiple && (
          <BuyingPathsControls
            cards={cards}
            safeActiveIndex={safeActiveIndex}
            isFa={isFa}
            onSelect={selectCard}
          />
        )}
      </div>
    </section>
  );
}
