"use client";

import { useState } from "react";
import { EDITORIAL_MEDIA } from "./editorial/editorial.data";
import { EditorialCollage } from "./editorial/EditorialCollage";
import { EditorialText } from "./editorial/EditorialText";
import { EditorialControls } from "./editorial/EditorialControls";
import { DEFAULT_STOREFRONT_CONFIG, type EditorialBrandKey, type EditorialConfig } from "../../services/store-settings";

interface EditorialSliderProps {
  lang: 'en' | 'fa';
  dict: any;
  isFa: boolean;
  config?: EditorialConfig; mediaFiles?: string[];
}

const BRAND_KEYS: EditorialBrandKey[] = ['cartier', 'rolex', 'omega', 'patek', 'swatch'];

export function EditorialSlider({ lang, dict, isFa, config, mediaFiles }: EditorialSliderProps) {
  const cfg = config || DEFAULT_STOREFRONT_CONFIG.editorial;
  const [currentSlide, setCurrentSlide] = useState(0);
  if (!cfg.enabled) return null;

  const allSlides = (dict.editorial.slides as any[]).map((slide, idx) => {
    const key = (slide.key || BRAND_KEYS[idx] || 'cartier') as EditorialBrandKey;
    const media = EDITORIAL_MEDIA[key] || EDITORIAL_MEDIA.cartier;
    return {
      ...slide,
      key,
      images: media.photos,
      video: media.video,
    };
  });

  const filtered = allSlides.filter(s => cfg.enabledBrands.includes(s.key));
  if (!filtered.length) return null;

  const totalSlides = filtered.length;
  const safeIndex = currentSlide % totalSlides;
  const activeSlide = filtered[safeIndex];
  const title = (isFa ? cfg.customTitleFa : cfg.customTitleEn) || dict.editorial.title;

  const handlePrev = () => setCurrentSlide(prev => (prev % totalSlides === 0 ? totalSlides - 1 : (prev % totalSlides) - 1));
  const handleNext = () => setCurrentSlide(prev => ((prev % totalSlides) + 1) % totalSlides);

  return (
    <section className="relative py-14 md:py-24 bg-dotted overflow-x-clip border-t border-gray-200">
      {cfg.showHeader && (
        <div data-reveal="up" className="text-center mb-10 md:mb-16 px-4 sm:px-6 relative z-10">
          <span className="inline-block text-[10px] md:text-xs font-medium tracking-[0.25em] text-[#c8102e] uppercase mb-3">
            {dict.editorial.subtitle}
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl md:text-5xl font-light tracking-[0.14em] text-[#1a1a1a] uppercase">
            {title}
          </h2>
        </div>
      )}

      <div className={`max-w-[1400px] mx-auto px-4 sm:px-6 md:px-12 grid grid-cols-1 ${cfg.showCollage ? 'lg:grid-cols-12' : ''} gap-8 md:gap-12 items-center relative z-10`}>
        {cfg.showCollage && (
          <div data-reveal="media" className="lg:col-span-7">
            <EditorialCollage
              activeImages={activeSlide.images}
              brand={activeSlide.brand}
              currentSlide={safeIndex}
              isFa={isFa}
              showVideo={cfg.showVideo}
              videoUrl={cfg.videoUrl}
              slideVideoUrl={activeSlide.video}
              mediaFiles={mediaFiles}
            />
          </div>
        )}
        <div data-reveal="up" data-reveal-delay="1" className={cfg.showCollage ? "lg:col-span-5" : ""}>
          <EditorialText
            activeSlide={activeSlide}
            isFa={isFa}
            discoverText={cfg.showDiscoverLink ? dict.editorial.discover : ''}
            currentSlide={safeIndex}
            lang={lang}
          />
        </div>
      </div>

      {cfg.showControls && totalSlides > 1 && (
        <EditorialControls
          handlePrev={handlePrev}
          handleNext={handleNext}
          currentSlide={safeIndex}
          totalSlides={totalSlides}
          isFa={isFa}
          showProgressBar={cfg.showProgressBar}
        />
      )}
    </section>
  );
}
