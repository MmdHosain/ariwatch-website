"use client";

import { useEffect, useMemo, useState, type KeyboardEvent, type MouseEvent } from "react";
import { getPublicApiBaseUrl } from "../../../services/api";
import {
  buildStorefrontVideoSources,
  resolveStorefrontMediaUrl,
} from "../../../services/storefront-media";
import type { EditorialPhotoItem } from "./editorial.data";
import { EditorialVideoCard } from "./EditorialVideoCard";

function normalizePhoto(item: string | EditorialPhotoItem | undefined): EditorialPhotoItem {
  if (!item) return { src: "/resourses/photo-1522312346375-d1a52e2b99b3.jpg" };
  return typeof item === "string" ? { src: item } : item;
}

const FRAME_BASE =
  "bg-white p-1.5 pb-2.5 sm:p-2 sm:pb-3 shadow-xl ring-1 ring-black/10 transition-all duration-300 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8102e]";

export function EditorialCollage({
  activeImages,
  brand,
  currentSlide,
  isFa = false,
  showVideo = true,
  videoUrl = "",
  slideVideoUrl,
  mediaFiles,
}: {
  activeImages: (string | EditorialPhotoItem)[];
  brand: string;
  currentSlide: number;
  isFa?: boolean;
  showVideo?: boolean;
  videoUrl?: string;
  slideVideoUrl?: string;
  mediaFiles?: string[];
}) {
  const [videoFailed, setVideoFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [focusedCard, setFocusedCard] = useState<number | null>(null);

  useEffect(() => {
    setVideoFailed(false);
    setPaused(false);
    setFocusedCard(null);
  }, [currentSlide, slideVideoUrl]);

  const photos = useMemo(() => {
    const p0 = normalizePhoto(activeImages[0]);
    const p1 = normalizePhoto(activeImages[1] ?? activeImages[0]);
    const p2 = normalizePhoto(activeImages[2] ?? activeImages[1] ?? activeImages[0]);
    return [p0, p1, p2].map((item) => ({
      ...item,
      resolvedSrc: resolveStorefrontMediaUrl(item.src, mediaFiles),
    }));
  }, [activeImages, mediaFiles]);

  const videoSources = useMemo(() => {
    const custom =
      videoUrl && videoUrl !== "/resourses/ariwatch-editorial.mp4"
        ? videoUrl
        : undefined;
    return buildStorefrontVideoSources(
      [
        custom,
        slideVideoUrl,
        "/resourses/ariwatch-editorial.mp4",
        `${getPublicApiBaseUrl()}/api/storefront/video/editorial`,
      ],
      mediaFiles
    );
  }, [videoUrl, slideVideoUrl, mediaFiles]);

  const toggleVideo = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setPaused((prev) => !prev);
  };

  const toggleFocus = (idx: number, e?: MouseEvent | KeyboardEvent) => {
    e?.stopPropagation();
    setFocusedCard((prev) => (prev === idx ? null : idx));
  };

  const getCardFocusClass = (idx: number, defaultTransform: string) =>
    focusedCard === idx
      ? "z-50 !rotate-0 scale-[1.05] shadow-2xl"
      : `${defaultTransform} hover:z-50 hover:rotate-0 hover:scale-[1.04] hover:shadow-2xl`;

  const cardPositions = showVideo
    ? {
        card0: "top-[1%] left-[1%] w-[54%] sm:top-[2%] sm:left-[1%] sm:w-[47%] aspect-[4/3]",
        card1: "top-[4%] right-[1%] w-[45%] sm:top-[3%] sm:right-[4%] sm:w-[37%] aspect-[4/5]",
        card2: "bottom-[7%] left-[2%] w-[46%] sm:bottom-[3%] sm:left-[4%] sm:w-[44%] aspect-[4/3]",
      }
    : {
        card0: "top-[3%] left-[2%] w-[55%] sm:top-[4%] sm:left-[3%] sm:w-[49%] aspect-[4/3]",
        card1: "top-[8%] right-[2%] w-[46%] sm:top-[7%] sm:right-[4%] sm:w-[39%] aspect-[4/5]",
        card2: "bottom-[3%] left-[18%] w-[50%] sm:bottom-[4%] sm:left-[22%] sm:w-[46%] aspect-[4/3]",
      };

  const renderPhotoCard = (
    idx: number,
    posClass: string,
    defaultTransform: string,
    altText: string,
    delayMs: number
  ) => {
    const photo = photos[idx];
    return (
      <button
        type="button"
        onClick={(e) => toggleFocus(idx, e)}
        aria-pressed={focusedCard === idx}
        aria-label={isFa ? `بزرگ‌نمایی تصویر ${idx + 1} ${brand}` : `Focus ${brand} photo ${idx + 1}`}
        style={{ animationDelay: `${delayMs}ms` }}
        className={`editorial-card-enter absolute text-start ${posClass} ${FRAME_BASE} ${getCardFocusClass(
          idx,
          defaultTransform
        )}`}
      >
        <div
          className="w-full h-full overflow-hidden"
          style={photo.bg ? { backgroundColor: photo.bg } : undefined}
        >
          <img
            src={photo.resolvedSrc}
            alt={altText}
            loading="lazy"
            decoding="async"
            style={{ objectPosition: photo.objectPosition || "50% 50%" }}
            className={
              photo.fit === "contain"
                ? "w-full h-full object-contain p-2 sm:p-3 select-none"
                : "w-full h-full object-cover select-none"
            }
          />
        </div>
      </button>
    );
  };

  return (
    <div dir="ltr" className="w-full px-2 py-2 sm:px-3 sm:py-3" onClick={() => setFocusedCard(null)}>
      <div
        className="w-full relative aspect-[10/10.5] sm:aspect-[16/12] lg:aspect-[16/11.5] max-w-[400px] sm:max-w-[560px] lg:max-w-[660px] mx-auto select-none"
        key={`collage-${currentSlide}`}
      >
        <div className="absolute top-[13%] sm:top-[15%] left-[10%] sm:left-[11%] w-[78%] sm:w-[76%] h-[72%] sm:h-[68%] bg-[#6e0e1e] shadow-[0_20px_50px_rgba(110,14,30,0.28)] ring-1 ring-white/10 z-0 pointer-events-none">
          <div className="absolute inset-2.5 sm:inset-3.5 border border-white/15" />
        </div>

        {renderPhotoCard(0, cardPositions.card0, "z-20 -rotate-3", brand, 0)}
        {renderPhotoCard(1, cardPositions.card1, "z-10 rotate-3", `${brand} detail`, 60)}
        {renderPhotoCard(2, cardPositions.card2, "z-30 rotate-2", `${brand} close-up`, 120)}

        {showVideo && (
          <EditorialVideoCard
            brand={brand}
            isFa={isFa}
            isFocused={focusedCard === 3}
            paused={paused}
            videoFailed={videoFailed}
            videoSources={videoSources}
            posterSrc={photos[0].resolvedSrc}
            className={`editorial-card-enter absolute bottom-[1%] right-[1%] w-[53%] aspect-[4/3] sm:bottom-[2%] sm:right-[1%] sm:w-[49%] sm:aspect-[16/10] ${FRAME_BASE} ${getCardFocusClass(
              3,
              "z-40 -rotate-2"
            )}`}
            onToggleFocus={(e) => toggleFocus(3, e)}
            onToggleVideo={toggleVideo}
            onVideoFailed={() => setVideoFailed(true)}
          />
        )}
      </div>
    </div>
  );
}
