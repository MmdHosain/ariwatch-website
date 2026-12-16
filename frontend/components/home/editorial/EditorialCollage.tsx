"use client";

import { useEffect, useMemo, useState } from "react";
import { getPublicApiBaseUrl } from "../../../services/api";
import { SmartBackgroundVideo } from "../../ui/SmartBackgroundVideo";
import { buildStorefrontVideoSources } from "../../../services/storefront-media";

export function EditorialCollage({
  activeImages,
  brand,
  currentSlide,
  showVideo = true,
  videoUrl = "",
  slideVideoUrl,
  mediaFiles,
}: {
  activeImages: string[];
  brand: string;
  currentSlide: number;
  showVideo?: boolean;
  videoUrl?: string;
  slideVideoUrl?: string;
  mediaFiles?: string[];
}) {
  const [videoFailed, setVideoFailed] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setVideoFailed(false);
    setPaused(false);
  }, [currentSlide, slideVideoUrl]);

  const videoSources = useMemo(() => {
    const custom =
      videoUrl && videoUrl !== "/resourses/ariwatch-editorial.mp4"
        ? videoUrl
        : undefined;
    return buildStorefrontVideoSources(
      [custom, slideVideoUrl, "/resourses/ariwatch-editorial.mp4", `${getPublicApiBaseUrl()}/api/storefront/video/editorial`],
      mediaFiles
    );
  }, [videoUrl, slideVideoUrl, mediaFiles]);

  const canPlayVideo = showVideo && !videoFailed;
  const toggleVideo = () => setPaused((prev) => !prev);

  return (
    <div
      className="w-full relative aspect-[4/3] max-w-[380px] sm:max-w-[520px] lg:max-w-[560px] mx-auto lg:mx-0"
      key={`collage-${currentSlide}`}
    >
      <div className="absolute top-[14%] left-[12%] w-[74%] h-[70%] bg-[#6e0e1e] z-0 shadow-lg" />

      <div className="absolute top-[2%] left-[2%] w-[49%] aspect-[4/3] bg-white p-1.5 sm:p-2 shadow-xl ring-1 ring-black/5 z-20 -rotate-3 transition-transform duration-300 hover:z-50 hover:rotate-0 hover:scale-[1.03]">
        <img src={activeImages[0]} alt={brand} className="w-full h-full object-cover" />
      </div>

      <div className="absolute top-[5%] right-[2%] w-[46%] aspect-[4/3] bg-white p-1.5 sm:p-2 shadow-lg ring-1 ring-black/5 z-10 rotate-3 transition-transform duration-300 hover:z-50 hover:rotate-0 hover:scale-[1.03]">
        <img src={activeImages[1]} alt={`${brand} detail`} className="w-full h-full object-cover" />
      </div>

      <div className="absolute bottom-[3%] left-[5%] w-[45%] aspect-[4/3] bg-white p-1.5 sm:p-2 shadow-xl ring-1 ring-black/5 z-30 rotate-2 transition-transform duration-300 hover:z-50 hover:rotate-0 hover:scale-[1.03]">
        <img src={activeImages[2]} alt={`${brand} close-up`} className="w-full h-full object-cover" />
      </div>

      <div className="absolute bottom-[2%] right-[2%] w-[50%] aspect-[4/3] bg-white p-1.5 sm:p-2 shadow-2xl ring-1 ring-black/5 z-40 -rotate-2 transition-transform duration-300 hover:z-50 hover:rotate-0 hover:scale-[1.03]">
        <div className="w-full h-full overflow-hidden relative bg-black">
          {canPlayVideo ? (
            <>
              <SmartBackgroundVideo
                sources={videoSources}
                poster={activeImages[0]}
                paused={paused}
                onAllFailed={() => setVideoFailed(true)}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={toggleVideo}
                aria-label={paused ? "Play video" : "Pause video"}
                className="absolute bottom-1.5 right-1.5 z-20 p-1.5 text-white text-xs font-serif drop-shadow-md hover:opacity-75"
              >
                {paused ? "▶" : "II"}
              </button>
            </>
          ) : (
            <img src={activeImages[0]} alt={brand} className="w-full h-full object-cover" />
          )}
        </div>
      </div>
    </div>
  );
}
