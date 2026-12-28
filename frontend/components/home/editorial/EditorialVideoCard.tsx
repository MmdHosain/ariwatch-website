import type { KeyboardEvent, MouseEvent } from "react";
import { SmartBackgroundVideo } from "../../ui/SmartBackgroundVideo";
import { PlayPauseIcon } from "../../ui/PlayPauseIcon";

export function EditorialVideoCard({
  brand,
  isFa,
  isFocused,
  paused,
  videoFailed,
  videoSources,
  posterSrc,
  className,
  onToggleFocus,
  onToggleVideo,
  onVideoFailed,
}: {
  brand: string;
  isFa: boolean;
  isFocused: boolean;
  paused: boolean;
  videoFailed: boolean;
  videoSources: string[];
  posterSrc: string;
  className: string;
  onToggleFocus: (e: MouseEvent | KeyboardEvent) => void;
  onToggleVideo: (e: MouseEvent<HTMLButtonElement>) => void;
  onVideoFailed: () => void;
}) {
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onToggleFocus(e);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={isFocused}
      aria-label={isFa ? `تمرکز روی ویدیوی ${brand}` : `Focus ${brand} editorial video`}
      onClick={onToggleFocus}
      onKeyDown={handleKeyDown}
      style={{ animationDelay: "180ms" }}
      className={className}
    >
      <div className="w-full h-full overflow-hidden relative bg-[#0c0c0d]">
        {!videoFailed ? (
          <>
            <SmartBackgroundVideo
              sources={videoSources}
              poster={posterSrc}
              paused={paused}
              onAllFailed={onVideoFailed}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={onToggleVideo}
              aria-pressed={paused}
              aria-label={
                paused
                  ? isFa
                    ? "پخش ویدیو"
                    : "Play video"
                  : isFa
                    ? "توقف ویدیو"
                    : "Pause video"
              }
              className="absolute bottom-2 right-2 z-20 w-9 h-9 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-sm text-white flex items-center justify-center transition-colors"
            >
              <PlayPauseIcon paused={paused} className="w-3.5 h-3.5" />
            </button>
          </>
        ) : (
          <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-[#111]">
            <img
              src={posterSrc}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-30 blur-md scale-110"
            />
            <div className="relative z-10 px-3 text-center">
              <span className="block text-[9px] tracking-[0.28em] text-white/70 uppercase mb-1">
                ARIWATCH
              </span>
              <span className="block font-serif text-sm sm:text-base font-light tracking-[0.22em] text-[#f4f1ea] uppercase">
                {brand}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
