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
  slideIndex,
  active,
  showVideo,
  paused,
  onVideoEnded,
  customVideoUrl,
  mediaFiles,
}: {
  slideIndex: number;
  active: boolean;
  showVideo: boolean;
  paused: boolean;
  onVideoEnded?: () => void;
  customVideoUrl?: string;
  mediaFiles?: string[];
}) {
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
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

  const sources = useMemo(() => {
    if (slideIndex === 0) {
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
    }
    return buildStorefrontVideoSources(
      [HERO_VIDEOS[1].localWebm, HERO_VIDEOS[1].local, HERO_VIDEOS[1].remote],
      mediaFiles
    );
  }, [slideIndex, customVideoUrl, mediaFiles, viewportMode]);

  return (
    <div className="absolute inset-0 z-0 overflow-hidden bg-[#09090a]">
      {slideIndex === 0 && (
        <img
          src={posterUrl}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      {slideIndex !== 0 && !videoReady && <HeroTourbillonBg paused={paused} />}

      {viewportMode !== "pending" && showVideo && !videoFailed && (
        <SmartBackgroundVideo
          sources={sources}
          poster={slideIndex === 0 ? posterUrl : undefined}
          active={active}
          paused={paused}
          loop
          priority
          onReadyChange={setVideoReady}
          onEnded={onVideoEnded}
          onAllFailed={() => setVideoFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
            videoReady ? "opacity-100 z-[1]" : "opacity-0 pointer-events-none"
          }`}
        />
      )}

      <div className="absolute inset-0 z-[2] bg-gradient-to-b from-black/25 via-transparent to-black/70 pointer-events-none" />
    </div>
  );
}
