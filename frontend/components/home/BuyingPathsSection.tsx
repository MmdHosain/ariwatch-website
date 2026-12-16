"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { DEFAULT_STOREFRONT_CONFIG, type BuyingPathsConfig } from "../../services/store-settings";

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

  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const rafRef = useRef<number | null>(null);
  const didDragRef = useRef(false);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startScrollLeft: number;
    pointerId: number | null;
  }>({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    pointerId: null,
  });

  const cards = cfg.enabled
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

  const getNearestCardIndex = useCallback(() => {
    const track = trackRef.current;
    if (!track || cards.length === 0) return 0;
    const trackRect = track.getBoundingClientRect();
    const trackCenter = trackRect.left + trackRect.width / 2;

    let bestIndex = 0;
    let bestDistance = Number.POSITIVE_INFINITY;

    for (let i = 0; i < cards.length; i++) {
      const cardEl = cardRefs.current[i];
      if (!cardEl) continue;
      const cardRect = cardEl.getBoundingClientRect();
      const cardCenter = cardRect.left + cardRect.width / 2;
      const distance = Math.abs(cardCenter - trackCenter);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = i;
      }
    }

    return bestIndex;
  }, [cards.length]);

  const scrollToCard = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track || cards.length === 0) return;
      const clamped = Math.max(0, Math.min(index, cards.length - 1));
      const target = cardRefs.current[clamped];
      if (!target) return;

      const trackRect = track.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const delta =
        targetRect.left + targetRect.width / 2 - (trackRect.left + trackRect.width / 2);

      track.scrollBy({ left: delta, behavior: "smooth" });
      setActiveIndex(clamped);
    },
    [cards.length]
  );

  const handleTrackScroll = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      setActiveIndex(getNearestCardIndex());
    });
  }, [getNearestCardIndex]);

  useEffect(() => {
    const handleResize = () => {
      setActiveIndex(getNearestCardIndex());
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [getNearestCardIndex]);

  if (!cfg.enabled) return null;
  if (!cards.length && !cfg.showHeader) return null;

  const title = (isFa ? cfg.customTitleFa : cfg.customTitleEn) || dict.home.chooseType;
  const subtitle = (isFa ? cfg.customSubtitleFa : cfg.customSubtitleEn) || dict.home.threePaths;
  const hasMultiple = cards.length > 1;
  const safeActiveIndex = Math.min(activeIndex, Math.max(0, cards.length - 1));

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasMultiple || e.pointerType !== "mouse" || e.button !== 0) return;
    const track = trackRef.current;
    if (!track) return;

    didDragRef.current = false;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: track.scrollLeft,
      pointerId: e.pointerId,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active || e.pointerType !== "mouse") return;
    const track = trackRef.current;
    if (!track) return;

    const dx = e.clientX - dragStateRef.current.startX;
    if (!didDragRef.current && Math.abs(dx) > 6) {
      didDragRef.current = true;
      setIsDragging(true);
      try {
        track.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    }

    if (didDragRef.current) {
      track.scrollLeft = dragStateRef.current.startScrollLeft - dx;
    }
  };

  const finishMouseDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active || e.pointerType !== "mouse") return;
    const track = trackRef.current;
    const wasDragged = didDragRef.current;
    const pointerId = dragStateRef.current.pointerId;

    dragStateRef.current.active = false;
    dragStateRef.current.pointerId = null;

    if (track && pointerId !== null) {
      try {
        if (track.hasPointerCapture(pointerId)) {
          track.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore release errors
      }
    }

    setIsDragging(false);

    if (wasDragged) {
      const nearest = getNearestCardIndex();
      window.requestAnimationFrame(() => {
        scrollToCard(nearest);
      });
      window.setTimeout(() => {
        didDragRef.current = false;
      }, 0);
    }
  };

  return (
    <section className="bg-[#f8f6f2] py-14 md:py-20 border-b border-gray-200/70 overflow-hidden">
      {cfg.showHeader && (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-12">
          <div className="text-center max-w-2xl mx-auto mb-8 md:mb-12">
            <span className="text-[10px] md:text-xs font-bold tracking-[0.22em] text-[#c8102e] uppercase block mb-3">
              {subtitle}
            </span>
            <h2 className="text-2xl sm:text-4xl md:text-5xl font-light text-[#1a1a1a] uppercase tracking-[0.12em] leading-tight mb-4">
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

            {cards.map((card, idx) => {
              const isActive = idx === safeActiveIndex;
              return (
                <article
                  key={card.key}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  onClick={() => {
                    if (!didDragRef.current && hasMultiple && !isActive) {
                      scrollToCard(idx);
                    }
                  }}
                  className={`w-[var(--card-w)] shrink-0 snap-center snap-always relative aspect-[3/4.3] min-h-[430px] max-h-[600px] sm:aspect-[3/4] sm:min-h-[470px] lg:aspect-[4/4.8] lg:max-h-[620px] rounded-2xl overflow-hidden bg-neutral-900 flex flex-col justify-between p-6 sm:p-7 md:p-9 group transition-all duration-500 ease-out ${
                    isActive
                      ? "scale-100 opacity-100 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.28)]"
                      : "scale-[0.96] opacity-85 hover:opacity-95 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.14)] cursor-pointer"
                  }`}
                >
                  <img
                    src={card.image}
                    alt={card.title}
                    loading="lazy"
                    draggable={false}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/10 pointer-events-none" />

                  <div className="relative z-10 flex justify-center">
                    {cfg.showBadges && (
                      <span
                        className={`rounded-full px-4 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase shadow-sm ${card.badgeStyle}`}
                      >
                        {card.tag}
                      </span>
                    )}
                  </div>

                  <div className="relative z-10 text-center text-white space-y-2.5 max-w-sm mx-auto">
                    <span className="block text-[10px] sm:text-[11px] font-medium tracking-[0.22em] uppercase text-white/85">
                      {card.sub}
                    </span>
                    <h3 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-[0.06em] uppercase text-white leading-tight">
                      {card.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-white/85 leading-relaxed pb-2">
                      {card.desc}
                    </p>
                    <Link
                      href={card.href}
                      onClick={(e) => {
                        if (didDragRef.current) {
                          e.preventDefault();
                          didDragRef.current = false;
                          return;
                        }
                        e.stopPropagation();
                      }}
                      className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/15 backdrop-blur-md hover:bg-white hover:text-[#1a1a1a] text-white px-7 py-3 text-[11px] font-bold tracking-[0.18em] uppercase transition-colors"
                    >
                      <span>{card.cta}</span>
                      <svg
                        className="w-3.5 h-3.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d={isFa ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"}
                        />
                      </svg>
                    </Link>
                  </div>
                </article>
              );
            })}

            {hasMultiple && (
              <div
                aria-hidden="true"
                className="shrink-0 w-[max(0px,calc(50%-var(--card-w)/2-0.875rem))] sm:w-[max(0px,calc(50%-var(--card-w)/2-1.25rem))] md:w-[max(0px,calc(50%-var(--card-w)/2-1.5rem))]"
              />
            )}
          </div>

          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={() => scrollToCard(safeActiveIndex - 1)}
                disabled={safeActiveIndex === 0}
                aria-label={isFa ? "کارت قبلی" : "Previous path"}
                className="absolute top-1/2 -translate-y-1/2 start-6 lg:start-10 z-20 hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#1a1a1a] shadow-lg backdrop-blur-md transition-all disabled:opacity-0 disabled:pointer-events-none"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d={isFa ? "M9 5l7 7-7 7" : "M15 19l-7-7 7-7"}
                  />
                </svg>
              </button>

              <button
                type="button"
                onClick={() => scrollToCard(safeActiveIndex + 1)}
                disabled={safeActiveIndex === cards.length - 1}
                aria-label={isFa ? "کارت بعدی" : "Next path"}
                className="absolute top-1/2 -translate-y-1/2 end-6 lg:end-10 z-20 hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#1a1a1a] shadow-lg backdrop-blur-md transition-all disabled:opacity-0 disabled:pointer-events-none"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d={isFa ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"}
                  />
                </svg>
              </button>

              <div className="mt-5 md:mt-7 flex items-center justify-center gap-2.5">
                {cards.map((card, idx) => (
                  <button
                    key={card.key}
                    type="button"
                    onClick={() => scrollToCard(idx)}
                    aria-label={card.title}
                    aria-current={idx === safeActiveIndex ? "true" : undefined}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === safeActiveIndex
                        ? "w-8 bg-[#c8102e]"
                        : "w-2 bg-gray-300 hover:bg-gray-400"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
