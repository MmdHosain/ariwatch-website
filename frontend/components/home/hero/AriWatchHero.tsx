"use client";

import { useState } from "react";
import Link from "next/link";
import type { HeroConfig } from "../../../services/store-settings";
import { HeroVideoBackground } from "./HeroVideoBackground";
import { useVerticalHeroSnap } from "./useVerticalHeroSnap";
import { PlayPauseIcon } from "../../ui/PlayPauseIcon";

export function AriWatchHero({
  lang,
  dict,
  isFa,
  config,
  mediaFiles,
}: {
  lang: "en" | "fa";
  dict: any;
  isFa: boolean;
  config: HeroConfig;
  mediaFiles?: string[];
}) {
  const ah = dict.home.ariwatchHero || {};
  const customBadge = isFa ? config.customBadgeFa : config.customBadgeEn;
  const customTitle = isFa ? config.customHeadlineFa : config.customHeadlineEn;
  const customSub = isFa ? config.customSubheadlineFa : config.customSubheadlineEn;

  const rawSlides = [
    {
      id: 1,
      mediaIndex: 0,
      enabled: config.showSlide1,
      badge: customBadge || ah.slide1Badge || "TIMEPIECES WITH CLEAR PRODUCT TYPE",
      title: customTitle || ah.slide1Title || "ARIWATCH",
      subtitle: customSub || ah.slide1Subtitle || "ORIGINAL & HIGH COPY WATCHES CLEARLY SEPARATED",
      cta1Label: ah.slide1Cta1 || "VIEW WATCHES",
      cta1Href: `/${lang}/watches`,
      cta2Label: ah.slide1Cta2 || "CUSTOM ORDER",
      cta2Href: `/${lang}/concierge`,
    },
    {
      id: 2,
      mediaIndex: 1,
      enabled: config.showSlide2,
      badge: ah.slide2Badge || "SELECTED WATCHES & CUSTOM REQUESTS",
      title: ah.slide2Title || "CHOOSE WITH CLARITY",
      subtitle: ah.slide2Subtitle || "PRODUCT TYPE, PRICE & AVAILABILITY CONFIRMED BEFORE ORDERING",
      cta1Label: ah.slide2Cta1 || "EXPLORE OPTIONS",
      cta1Href: `/${lang}/watches`,
      cta2Label: ah.slide2Cta2 || "REQUEST A MODEL",
      cta2Href: `/${lang}/concierge`,
    },
  ].filter(s => s.enabled);

  const [paused, setPaused] = useState(false);
  const { activeSlideIndex, isTransitioning, selectSlide } = useVerticalHeroSnap(rawSlides.length);

  if (!rawSlides.length) return null;

  const togglePlay = () => setPaused(prev => !prev);

  return (
    <section
      id="featured-watches"
      className="relative z-0 h-[100svh] min-h-[520px] w-full overflow-hidden bg-[#09090a] select-none"
      dir={isFa ? "rtl" : "ltr"}
    >
      <div
        className="flex flex-col h-full w-full will-change-transform transition-transform duration-[850ms] ease-[cubic-bezier(0.76,0,0.24,1)]"
        style={{ transform: `translate3d(0, -${activeSlideIndex * 100}%, 0)` }}
      >
        {rawSlides.map((slide, idx) => {
          const isCurrent = idx === activeSlideIndex;
          const HeadingTag = idx === 0 ? "h1" : "h2";
          return (
            <div
              key={slide.id}
              aria-hidden={!isCurrent}
              className="relative h-full w-full shrink-0 overflow-hidden pt-16 md:pt-24 flex flex-col justify-end"
            >
              <HeroVideoBackground
                slideIndex={slide.mediaIndex}
                active={isCurrent || isTransitioning}
                showVideo={config.showVideo}
                paused={paused}
                customVideoUrl={config.videoUrl}
                mediaFiles={mediaFiles}
              />

              <div
                className={`relative z-10 w-full max-w-2xl mx-auto px-5 sm:px-6 pb-10 sm:pb-16 md:pb-24 text-center flex flex-col items-center ${
                  idx > 0
                    ? `transition-all duration-700 delay-150 ${
                        isCurrent ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"
                      }`
                    : ""
                }`}
              >
                <span className="text-[10px] sm:text-xs font-medium tracking-[0.22em] text-white/95 uppercase mb-2.5 sm:mb-3 drop-shadow-xs">
                  {slide.badge}
                </span>
                <HeadingTag className="font-serif text-3xl sm:text-5xl md:text-7xl font-light tracking-[0.14em] text-[#f4f1ea] uppercase leading-[1.08] mb-3 sm:mb-5 drop-shadow-sm">
                  {slide.title}
                </HeadingTag>
                <p className="text-[11px] sm:text-xs md:text-sm font-semibold tracking-[0.2em] text-white uppercase max-w-md leading-relaxed mb-5 sm:mb-8 drop-shadow-xs">
                  {slide.subtitle}
                </p>

                {(config.showPrimaryCta || config.showSecondaryCta) && (
                  <div className="w-full max-w-md flex flex-col gap-3">
                    {config.showPrimaryCta && (
                      <Link
                        href={slide.cta1Href}
                        tabIndex={isCurrent ? undefined : -1}
                        className="w-full bg-[#c8102e] hover:bg-[#a80d26] text-white py-3.5 sm:py-4 px-6 text-[11px] font-bold tracking-[0.2em] uppercase transition-colors text-center shadow-lg"
                      >
                        {slide.cta1Label}
                      </Link>
                    )}
                    {config.showSecondaryCta && (
                      <Link
                        href={slide.cta2Href}
                        tabIndex={isCurrent ? undefined : -1}
                        className="w-full border border-white/85 bg-black/35 hover:bg-white hover:text-black text-white py-3.5 sm:py-4 px-6 text-[11px] font-bold tracking-[0.2em] uppercase transition-colors text-center backdrop-blur-[2px]"
                      >
                        {slide.cta2Label}
                      </Link>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {config.showIndicators && rawSlides.length > 1 && (
        <div className="flex absolute right-3 md:right-6 top-1/2 -translate-y-1/2 z-20 flex-col gap-2" dir="ltr">
          {rawSlides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => selectSlide(idx)}
              aria-label={`Slide ${idx + 1}`}
              aria-pressed={idx === activeSlideIndex}
              className={`w-[2px] transition-all duration-500 ${
                idx === activeSlideIndex ? "h-9 bg-white" : "h-5 bg-white/40 hover:bg-white/70"
              }`}
            />
          ))}
        </div>
      )}

      {config.showIndicators && (
        <button
          type="button"
          onClick={togglePlay}
          aria-pressed={paused}
          aria-label={
            paused
              ? isFa
                ? "پخش ویدیو"
                : "Play slideshow"
              : isFa
                ? "توقف ویدیو"
                : "Pause slideshow"
          }
          className="absolute right-3 sm:right-5 md:right-8 bottom-3 sm:bottom-5 z-20 flex h-10 w-10 items-center justify-center rounded-full text-white/90 hover:text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/70 transition-colors"
        >
          <PlayPauseIcon paused={paused} className="w-4 h-4" />
        </button>
      )}
    </section>
  );
}
