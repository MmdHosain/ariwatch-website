"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";

const STEP_LOCK_MS = 620;
const REDUCED_LOCK_MS = 80;
const ARRIVAL_GRACE_MS = 220;
const WHEEL_THRESHOLD = 8;
const HORIZONTAL_WHEEL_THRESHOLD = 12;
const DRAG_THRESHOLD_PX = 45;

type SectionZone = "above" | "inside" | "below";

function isBlockedTarget(target: EventTarget | null): boolean {
  if (typeof document !== "undefined" && document.body.style.overflow === "hidden") return true;
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest('[role="dialog"], [data-mega-panel="true"], [data-drawer="true"], #store-menu'));
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function useBuyingPathsCarousel(cardCount: number, isFa: boolean) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const activeIndexRef = useRef(0);
  const lockUntilRef = useRef(0);
  const enteredAtRef = useRef(0);
  const prevZoneRef = useRef<SectionZone>("above");
  const didDragRef = useRef(false);
  const dragRef = useRef({ active: false, startX: 0, startY: 0 });

  const hasMultiple = cardCount > 1;
  const maxIndex = Math.max(0, cardCount - 1);
  const safeActiveIndex = Math.min(activeIndex, maxIndex);

  const getMetrics = useCallback(() => {
    const el = sectionRef.current;
    if (!el || typeof window === "undefined") {
      return { zone: "above" as SectionZone, sectionTop: 0, scrollable: 0, stepPx: 0 };
    }
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    const sectionTop = rect.top + window.scrollY;
    const scrollable = Math.max(0, el.offsetHeight - vh);
    const stepPx = maxIndex > 0 ? scrollable / maxIndex : 0;
    const zone: SectionZone =
      rect.top <= 4 && rect.bottom >= vh - 4 ? "inside" : rect.top > 4 ? "above" : "below";
    return { zone, sectionTop, scrollable, stepPx };
  }, [maxIndex]);

  const setActive = useCallback((idx: number) => {
    if (idx !== activeIndexRef.current) {
      activeIndexRef.current = idx;
      setActiveIndex(idx);
    }
  }, []);

  const goToCard = useCallback(
    (nextIdx: number, syncScroll: boolean) => {
      const clamped = Math.max(0, Math.min(nextIdx, maxIndex));
      activeIndexRef.current = clamped;
      setActiveIndex(clamped);
      lockUntilRef.current = performance.now() + (prefersReducedMotion() ? REDUCED_LOCK_MS : STEP_LOCK_MS);
      if (syncScroll) {
        const { sectionTop, scrollable, stepPx } = getMetrics();
        if (scrollable > 0) {
          window.scrollTo({ top: Math.round(sectionTop + clamped * stepPx), behavior: "instant" });
        }
      }
    },
    [maxIndex, getMetrics]
  );

  const selectCard = useCallback(
    (idx: number) => goToCard(idx, getMetrics().zone === "inside"),
    [getMetrics, goToCard]
  );

  useEffect(() => {
    if (activeIndexRef.current > maxIndex) setActive(maxIndex);
  }, [maxIndex, setActive]);

  useEffect(() => {
    if (!hasMultiple) return;

    const syncFromScroll = () => {
      const { zone, sectionTop, scrollable } = getMetrics();
      if (zone === "inside" && prevZoneRef.current !== "inside") enteredAtRef.current = performance.now();
      prevZoneRef.current = zone;

      if (zone === "above") { setActive(0); return; }
      if (zone === "below") { setActive(maxIndex); return; }
      if (performance.now() < lockUntilRef.current || scrollable <= 0) return;
      const progress = Math.max(0, Math.min(1, (window.scrollY - sectionTop) / scrollable));
      setActive(Math.round(progress * maxIndex));
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || isBlockedTarget(e.target) || getMetrics().zone !== "inside") return;

      const now = performance.now();
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) >= HORIZONTAL_WHEEL_THRESHOLD) {
        if (now < lockUntilRef.current) { e.preventDefault(); return; }
        const forward = isFa ? e.deltaX < 0 : e.deltaX > 0;
        const targetIdx = activeIndexRef.current + (forward ? 1 : -1);
        if (targetIdx >= 0 && targetIdx <= maxIndex) { e.preventDefault(); goToCard(targetIdx, true); }
        return;
      }

      if (now < lockUntilRef.current || now - enteredAtRef.current < ARRIVAL_GRACE_MS) {
        e.preventDefault();
        return;
      }
      if (Math.abs(e.deltaY) < WHEEL_THRESHOLD) return;

      if (e.deltaY > 0 && activeIndexRef.current < maxIndex) {
        e.preventDefault();
        goToCard(activeIndexRef.current + 1, true);
      } else if (e.deltaY < 0 && activeIndexRef.current > 0) {
        e.preventDefault();
        goToCard(activeIndexRef.current - 1, true);
      }
    };

    syncFromScroll();
    window.addEventListener("scroll", syncFromScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("resize", syncFromScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", syncFromScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", syncFromScroll);
    };
  }, [hasMultiple, isFa, maxIndex, getMetrics, goToCard, setActive]);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!hasMultiple || (e.pointerType === "mouse" && e.button !== 0)) return;
    didDragRef.current = false;
    dragRef.current = { active: true, startX: e.clientX, startY: e.clientY };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (!didDragRef.current && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
      didDragRef.current = true;
      setIsDragging(true);
    }
  };

  const handlePointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    dragRef.current.active = false;
    setIsDragging(false);

    if (Math.abs(dx) >= DRAG_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy)) {
      selectCard(activeIndexRef.current + (dx * (isFa ? 1 : -1) > 0 ? 1 : -1));
    }
    if (didDragRef.current) window.setTimeout(() => { didDragRef.current = false; }, 0);
  };

  return {
    sectionRef,
    didDragRef,
    isDragging,
    hasMultiple,
    safeActiveIndex,
    selectCard,
    handlePointerDown,
    handlePointerMove,
    handlePointerEnd,
  };
}
