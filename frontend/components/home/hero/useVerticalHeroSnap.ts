"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const TRANSITION_MS = 850;
const LOCK_MS = 950;
const REDUCED_LOCK_MS = 80;
const TOP_ARRIVAL_GRACE_MS = 350;
const WHEEL_THRESHOLD = 8;
const TOUCH_THRESHOLD = 24;
const TOUCH_INTENT_PX = 4;

function isBlockedTarget(target: EventTarget | null): boolean {
  if (typeof document !== "undefined" && document.body.style.overflow === "hidden") return true;
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest('[role="dialog"], [data-mega-panel="true"], [data-drawer="true"], #store-menu'));
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT";
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useVerticalHeroSnap(slideCount: number) {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const indexRef = useRef(0);
  const lockUntilRef = useRef(0);
  const transitionTimerRef = useRef<number | null>(null);
  const wasScrolledDownRef = useRef(false);
  const topReachedAtRef = useRef(0);
  const maxIndex = Math.max(0, slideCount - 1);

  const clearTransitionTimer = useCallback(() => {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
  }, []);

  const goToSlide = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(nextIdx, maxIndex));
      if (clamped === indexRef.current) return;

      const reduced = prefersReducedMotion();
      indexRef.current = clamped;
      setActiveSlideIndex(clamped);
      lockUntilRef.current = performance.now() + (reduced ? REDUCED_LOCK_MS : LOCK_MS);
      setIsTransitioning(true);
      clearTransitionTimer();
      transitionTimerRef.current = window.setTimeout(() => {
        setIsTransitioning(false);
        transitionTimerRef.current = null;
      }, reduced ? REDUCED_LOCK_MS : TRANSITION_MS);
    },
    [maxIndex, clearTransitionTimer]
  );

  const selectSlide = useCallback(
    (idx: number) => {
      goToSlide(idx);
      if (typeof window !== "undefined" && window.scrollY > 2) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [goToSlide]
  );

  useEffect(() => {
    if (indexRef.current > maxIndex) {
      indexRef.current = maxIndex;
      setActiveSlideIndex(maxIndex);
    }
  }, [maxIndex]);

  useEffect(() => {
    if (slideCount <= 1) return;

    if (window.scrollY > window.innerHeight * 0.5) {
      indexRef.current = maxIndex;
      setActiveSlideIndex(maxIndex);
      wasScrolledDownRef.current = true;
    }

    const onScroll = () => {
      if (window.scrollY > 10) {
        wasScrolledDownRef.current = true;
        if (window.scrollY > window.innerHeight * 0.6 && indexRef.current < maxIndex) {
          indexRef.current = maxIndex;
          setActiveSlideIndex(maxIndex);
        }
      } else if (window.scrollY <= 2 && wasScrolledDownRef.current) {
        wasScrolledDownRef.current = false;
        topReachedAtRef.current = performance.now();
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || isBlockedTarget(e.target) || window.scrollY > 2) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;

      const now = performance.now();
      if (now < lockUntilRef.current) {
        e.preventDefault();
        return;
      }
      if (Math.abs(e.deltaY) < WHEEL_THRESHOLD) return;

      if (e.deltaY > 0 && indexRef.current < maxIndex) {
        e.preventDefault();
        goToSlide(indexRef.current + 1);
      } else if (e.deltaY < 0 && indexRef.current > 0) {
        if (now - topReachedAtRef.current < TOP_ARRIVAL_GRACE_MS) return;
        e.preventDefault();
        goToSlide(indexRef.current - 1);
      }
    };

    let startY = 0;
    let startX = 0;
    let startedAtTop = false;
    let handled = false;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) { startedAtTop = false; return; }
      startY = e.touches[0].clientY;
      startX = e.touches[0].clientX;
      startedAtTop = window.scrollY <= 2 && !isBlockedTarget(e.target);
      handled = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!startedAtTop || e.touches.length !== 1) return;
      const dy = startY - e.touches[0].clientY;
      const dx = startX - e.touches[0].clientX;
      if (Math.abs(dx) > Math.abs(dy)) return;

      const now = performance.now();
      if (now < lockUntilRef.current || handled) { e.preventDefault(); return; }

      if (dy > TOUCH_INTENT_PX && indexRef.current < maxIndex) {
        e.preventDefault();
        if (dy >= TOUCH_THRESHOLD) { handled = true; goToSlide(indexRef.current + 1); }
      } else if (dy < -TOUCH_INTENT_PX && indexRef.current > 0) {
        if (now - topReachedAtRef.current < TOP_ARRIVAL_GRACE_MS) return;
        e.preventDefault();
        if (dy <= -TOUCH_THRESHOLD) { handled = true; goToSlide(indexRef.current - 1); }
      }
    };

    const onTouchEnd = () => { startedAtTop = false; handled = false; };

    const onKeyDown = (e: KeyboardEvent) => {
      if (window.scrollY > 2 || isBlockedTarget(e.target) || isEditableTarget(e.target)) return;
      if ((e.key === "ArrowDown" || e.key === "PageDown") && indexRef.current < maxIndex) {
        e.preventDefault();
        goToSlide(indexRef.current + 1);
      } else if ((e.key === "ArrowUp" || e.key === "PageUp") && indexRef.current > 0) {
        e.preventDefault();
        goToSlide(indexRef.current - 1);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKeyDown);

    return () => {
      clearTransitionTimer();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [slideCount, maxIndex, goToSlide, clearTransitionTimer]);

  return { activeSlideIndex, isTransitioning, selectSlide };
}
