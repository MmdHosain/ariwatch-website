"use client";

import { useEffect, useMemo, useState } from "react";
import { HeroTourbillonBg } from "./HeroTourbillonBg";
import { SmartBackgroundVideo } from "../../ui/SmartBackgroundVideo";
import { buildStorefrontVideoSources, resolveStorefrontMediaUrl } from "../../../services/storefront-media";

const HERO_VIDEOS = [
  {
    local4k: "/resourses/ariwatch-hero-1-4k.mp4",
    local: "/resourses/ariwatch-hero-1.mp4",
    legacyLocal: "/resourses/ariwatch-hero.mp4",
    remote: "https://ariwatch.ir/wp-content/uploads/2026/07/64693d694cca7670b963a0c70ea7cdc5.mp4",
  },
  {
    localWebm: "/resourses/ariwatch-hero-2.webm",
    local: "/resourses/ariwatch-hero-2.mp4",
    remote: "https://ariwatch.ir/wp-content/uploads/2026/07/ariwatch-5.mp4",
  },
];

export function HeroVideoBackground({
  activeSlideIndex,
  showVideo,
  paused,
  onVideoEnded,
  customVideoUrl,
  mediaFiles,
}: {
  activeSlideIndex: number;
  showVideo: boolean;
  paused: boolean;
  onVideoEnded?: () => void;
  customVideoUrl?: string;
  mediaFiles?: string[];
}) {
  const [video1Failed, setVideo1Failed] = useState(false);
  const [video2Failed, setVideo2Failed] = useState(false);
  const [video1Ready, setVideo1Ready] = useState(false);
  const [video2Ready, setVideo2Ready] = useState(false);
  const [viewportMode, setViewportMode] = useState<"pending" | "mobile" | "desktop">("pending");

  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 767px)").matches;
    const saveData = Boolean((navigator as { connection?: { saveData?: boolean } }).connection?.saveData);
    setViewportMode(narrow || saveData ? "mobile" : "desktop");
  }, []);

  const posterUrl = useMemo(
    () => resolveStorefrontMediaUrl("/resourses/hero-poster.avif", mediaFiles),
    [mediaFiles]
  );

  const slide1Sources = useMemo(() => {
    const custom =
      customVideoUrl &&
      customVideoUrl !== HERO_VIDEOS[0].legacyLocal &&
      customVideoUrl !== HERO_VIDEOS[0].local
        ? customVideoUrl
        : undefined;
    const candidates =
      viewportMode === "mobile"
        ? [custom, HERO_VIDEOS[0].legacyLocal, HERO_VIDEOS[0].local, HERO_VIDEOS[0].remote]
        : [custom, HERO_VIDEOS[0].local4k, HERO_VIDEOS[0].local, HERO_VIDEOS[0].legacyLocal, HERO_VIDEOS[0].remote];
    return buildStorefrontVideoSources(candidates, mediaFiles);
  }, [customVideoUrl, mediaFiles, viewportMode]);

  const slide2Sources = useMemo(
    () => buildStorefrontVideoSources([HERO_VIDEOS[1].localWebm, HERO_VIDEOS[1].local, HERO_VIDEOS[1].remote], mediaFiles),
    [mediaFiles]
  );

  return (
    <div className="absolute inset-0 z-0 overflow-hidden bg-[#09090a]">
      <img
        src={posterUrl}
        alt=""
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
          activeSlideIndex === 0 ? "opacity-100" : "opacity-0"
        }`}
      />
      {activeSlideIndex === 1 && !video2Ready && <HeroTourbillonBg paused={paused} />}

      {viewportMode !== "pending" && showVideo && !video1Failed && (
        <SmartBackgroundVideo
          sources={slide1Sources}
          poster={posterUrl}
          active={activeSlideIndex === 0}
          paused={paused}
          loop
          priority
          onReadyChange={setVideo1Ready}
          onEnded={onVideoEnded}
          onAllFailed={() => setVideo1Failed(true)}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
            activeSlideIndex === 0 && video1Ready
              ? "opacity-100 z-[1]"
              : "opacity-0 pointer-events-none"
          }`}
        />
      )}

      {viewportMode !== "pending" && showVideo && !video2Failed && (
        <SmartBackgroundVideo
          sources={slide2Sources}
          active={activeSlideIndex === 1}
          paused={paused}
          loop
          priority
          onReadyChange={setVideo2Ready}
          onEnded={onVideoEnded}
          onAllFailed={() => setVideo2Failed(true)}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
            activeSlideIndex === 1 && video2Ready
              ? "opacity-100 z-[1]"
              : "opacity-0 pointer-events-none"
          }`}
        />
      )}

      <div className="absolute inset-0 z-[2] bg-gradient-to-b from-black/25 via-transparent to-black/70 pointer-events-none" />
    </div>
  );
}
