"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";

/**
 * Normalizes and deduplicates an ordered list of video URLs so callers can
 * pass `[customUrl, localPrimary, localFallback]` without blanks or repeats.
 */
export function buildVideoSources(candidates: (string | undefined | null)[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of candidates) {
    const url = typeof raw === "string" ? raw.trim() : "";
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push(url);
  }
  return out;
}

export function SmartBackgroundVideo({
  sources,
  poster,
  active = true,
  paused = false,
  loop = true,
  priority = false,
  className = "w-full h-full object-cover",
  videoRef: externalRef,
  onReadyChange,
  onEnded,
  onAllFailed,
}: {
  sources: (string | undefined | null)[];
  poster?: string;
  active?: boolean;
  paused?: boolean;
  loop?: boolean;
  priority?: boolean;
  className?: string;
  videoRef?: RefObject<HTMLVideoElement | null>;
  onReadyChange?: (ready: boolean) => void;
  onEnded?: () => void;
  onAllFailed?: () => void;
}) {
  const internalRef = useRef<HTMLVideoElement | null>(null);
  const elRef = externalRef || internalRef;

  const sourceList = useMemo(() => buildVideoSources(sources), [sources]);
  const sourcesKey = sourceList.join("|");

  const [sourceIdx, setSourceIdx] = useState(0);
  const [exhausted, setExhausted] = useState(false);
  const [inView, setInView] = useState(priority);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Reset fallback index when the caller's source list changes.
  useEffect(() => {
    setSourceIdx(0);
    setExhausted(sourceList.length === 0);
    onReadyChange?.(false);
  }, [sourcesKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Respect OS/browser prefers-reduced-motion accessibility setting.
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Pause below-the-fold videos when scrolled off-screen to preserve hero bandwidth and CPU.
  useEffect(() => {
    if (priority) {
      setInView(true);
      return;
    }
    const el = elRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInView(entry.isIntersecting);
        }
      },
      { rootMargin: "200px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [priority, elRef, exhausted]);

  const currentSrc = !exhausted ? sourceList[sourceIdx] : undefined;

  useEffect(() => {
    const el = elRef.current;
    if (!el || !currentSrc) return;

    if (el.readyState >= 2) {
      onReadyChange?.(true);
    }

    const shouldPlay = active && !paused && inView && !reducedMotion;
    if (shouldPlay) {
      void el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [active, paused, inView, reducedMotion, currentSrc, elRef, onReadyChange]);

  if (!currentSrc) return null;

  const markReady = () => onReadyChange?.(true);

  const handleError = () => {
    const nextIdx = sourceIdx + 1;
    if (nextIdx < sourceList.length) {
      onReadyChange?.(false);
      setSourceIdx(nextIdx);
    } else {
      setExhausted(true);
      onAllFailed?.();
    }
  };

  return (
    <video
      ref={elRef}
      src={currentSrc}
      poster={poster}
      preload={priority ? "auto" : "metadata"}
      autoPlay={active && !paused && !reducedMotion}
      muted
      loop={loop}
      playsInline
      onLoadedData={markReady}
      onCanPlay={markReady}
      onPlaying={markReady}
      onEnded={onEnded}
      onError={handleError}
      className={className}
    />
  );
}
