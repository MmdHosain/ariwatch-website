"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";

export function useBuyingPathsCarousel(cardCount: number) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const rafRef = useRef<number | null>(null);
  const didDragRef = useRef(false);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startScrollLeft: number;
    pointerId: number | null;
  }>({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    pointerId: null,
  });

  const hasMultiple = cardCount > 1;
  const safeActiveIndex = Math.min(activeIndex, Math.max(0, cardCount - 1));

  const getNearestCardIndex = useCallback(() => {
    const track = trackRef.current;
    if (!track || cardCount === 0) return 0;
    const trackRect = track.getBoundingClientRect();
    const trackCenter = trackRect.left + trackRect.width / 2;

    let bestIndex = 0;
    let bestDistance = Number.POSITIVE_INFINITY;

    for (let i = 0; i < cardCount; i++) {
      const cardEl = cardRefs.current[i];
      if (!cardEl) continue;
      const cardRect = cardEl.getBoundingClientRect();
      const cardCenter = cardRect.left + cardRect.width / 2;
      const distance = Math.abs(cardCenter - trackCenter);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = i;
      }
    }

    return bestIndex;
  }, [cardCount]);

  const scrollToCard = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track || cardCount === 0) return;
      const clamped = Math.max(0, Math.min(index, cardCount - 1));
      const target = cardRefs.current[clamped];
      if (!target) return;

      const trackRect = track.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const delta =
        targetRect.left + targetRect.width / 2 - (trackRect.left + trackRect.width / 2);

      track.scrollBy({ left: delta, behavior: "smooth" });
      setActiveIndex(clamped);
    },
    [cardCount]
  );

  const handleTrackScroll = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      setActiveIndex(getNearestCardIndex());
    });
  }, [getNearestCardIndex]);

  useEffect(() => {
    const handleResize = () => setActiveIndex(getNearestCardIndex());
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [getNearestCardIndex]);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!hasMultiple || e.pointerType !== "mouse" || e.button !== 0) return;
    const track = trackRef.current;
    if (!track) return;

    didDragRef.current = false;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: track.scrollLeft,
      pointerId: e.pointerId,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active || e.pointerType !== "mouse") return;
    const track = trackRef.current;
    if (!track) return;

    const dx = e.clientX - dragStateRef.current.startX;
    if (!didDragRef.current && Math.abs(dx) > 6) {
      didDragRef.current = true;
      setIsDragging(true);
      try {
        track.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    }

    if (didDragRef.current) {
      track.scrollLeft = dragStateRef.current.startScrollLeft - dx;
    }
  };

  const finishMouseDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active || e.pointerType !== "mouse") return;
    const track = trackRef.current;
    const wasDragged = didDragRef.current;
    const pointerId = dragStateRef.current.pointerId;

    dragStateRef.current.active = false;
    dragStateRef.current.pointerId = null;

    if (track && pointerId !== null) {
      try {
        if (track.hasPointerCapture(pointerId)) track.releasePointerCapture(pointerId);
      } catch {
        // Ignore release errors
      }
    }

    setIsDragging(false);

    if (wasDragged) {
      const nearest = getNearestCardIndex();
      window.requestAnimationFrame(() => scrollToCard(nearest));
      window.setTimeout(() => {
        didDragRef.current = false;
      }, 0);
    }
  };

  return {
    trackRef,
    cardRefs,
    didDragRef,
    isDragging,
    hasMultiple,
    safeActiveIndex,
    scrollToCard,
    handleTrackScroll,
    handlePointerDown,
    handlePointerMove,
    finishMouseDrag,
  };
}
