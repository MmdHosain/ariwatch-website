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
    trackRef,
    cardRefs,
    didDragRef,
    isDragging,
    hasMultiple,
    safeActiveIndex,
    scrollToCard,
    handleTrackScroll,
    handlePointerDown,
    handlePointerMove,
    finishMouseDrag,
  } = useBuyingPathsCarousel(cards.length);

  if (!cfg.enabled) return null;
  if (!cards.length && !cfg.showHeader) return null;

  const title = (isFa ? cfg.customTitleFa : cfg.customTitleEn) || dict.home.chooseType;
  const subtitle = (isFa ? cfg.customSubtitleFa : cfg.customSubtitleEn) || dict.home.threePaths;

  return (
    <section className="bg-[#f8f6f2] py-14 md:py-20 border-b border-gray-200/70 overflow-hidden">
      {cfg.showHeader && (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-12">
          <div className="text-center max-w-2xl mx-auto mb-8 md:mb-12">
            <span className="text-[10px] md:text-xs font-bold tracking-[0.22em] text-[#c8102e] uppercase block mb-3">
              {subtitle}
            </span>
            <h2 className="font-serif text-2xl sm:text-4xl md:text-5xl font-light text-[#1a1a1a] uppercase tracking-[0.12em] leading-tight mb-4">
              {title}
            </h2>
            <p className="text-xs md:text-sm text-gray-600 leading-relaxed">
              {dict.home.chooseTypeDesc}
            </p>
          </div>
        </div>
      )}

      {cards.length > 0 && (
        <div
          className="relative w-full"
          role="region"
          aria-roledescription="carousel"
          aria-label={title}
          onKeyDown={(e) => {
            if (!hasMultiple) return;
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              scrollToCard(isFa ? safeActiveIndex + 1 : safeActiveIndex - 1);
            } else if (e.key === "ArrowRight") {
              e.preventDefault();
              scrollToCard(isFa ? safeActiveIndex - 1 : safeActiveIndex + 1);
            }
          }}
        >
          <div
            ref={trackRef}
            onScroll={handleTrackScroll}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishMouseDrag}
            onPointerCancel={finishMouseDrag}
            onPointerLeave={finishMouseDrag}
            className={`[--card-w:min(76vw,330px)] sm:[--card-w:min(62vw,440px)] lg:[--card-w:min(44vw,520px)] xl:[--card-w:min(38vw,560px)] flex items-stretch gap-3.5 sm:gap-5 md:gap-6 overflow-x-auto scrollbar-hide py-4 select-none ${
              hasMultiple
                ? isDragging
                  ? "cursor-grabbing"
                  : "snap-x snap-mandatory scroll-smooth cursor-grab"
                : "justify-center px-4"
            }`}
          >
            {hasMultiple && (
              <div
                aria-hidden="true"
                className="shrink-0 w-[max(0px,calc(50%-var(--card-w)/2-0.875rem))] sm:w-[max(0px,calc(50%-var(--card-w)/2-1.25rem))] md:w-[max(0px,calc(50%-var(--card-w)/2-1.5rem))]"
              />
            )}

            {cards.map((card, idx) => (
              <BuyingPathCard
                key={card.key}
                card={card}
                isActive={idx === safeActiveIndex}
                hasMultiple={hasMultiple}
                showBadges={cfg.showBadges}
                isFa={isFa}
                didDragRef={didDragRef}
                setCardRef={(el) => {
                  cardRefs.current[idx] = el;
                }}
                onSelect={() => scrollToCard(idx)}
              />
            ))}

            {hasMultiple && (
              <div
                aria-hidden="true"
                className="shrink-0 w-[max(0px,calc(50%-var(--card-w)/2-0.875rem))] sm:w-[max(0px,calc(50%-var(--card-w)/2-1.25rem))] md:w-[max(0px,calc(50%-var(--card-w)/2-1.5rem))]"
              />
            )}
          </div>

          {hasMultiple && (
            <BuyingPathsControls
              cards={cards}
              safeActiveIndex={safeActiveIndex}
              isFa={isFa}
              onSelect={scrollToCard}
            />
          )}
        </div>
      )}
    </section>
  );
}
