"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

const SCROLL_DELTA = 6;
const HIDE_LEAD_PX = 40;

export function useHeaderScrollState(
  isHomeHero: boolean,
  headerRef: RefObject<HTMLElement | null>,
  pathname: string | null
): { pastHero: boolean; isHidden: boolean } {
  const [pastHero, setPastHero] = useState(!isHomeHero);
  const [isHidden, setIsHidden] = useState(false);
  const lastYRef = useRef(0);

  useEffect(() => {
    setIsHidden(false);
    lastYRef.current = Math.max(0, window.scrollY);

    const computeMetrics = () => {
      const y = Math.max(0, window.scrollY);
      const headerHeight = headerRef.current?.offsetHeight || 108;
      if (!isHomeHero) {
        return { y, headerHeight, isPastHero: true, canHide: y > headerHeight + 20 };
      }
      const heroEl = document.getElementById("featured-watches");
      if (!heroEl) {
        return { y, headerHeight, isPastHero: true, canHide: y > headerHeight + 20 };
      }
      const heroBottom = heroEl.getBoundingClientRect().bottom;
      return {
        y,
        headerHeight,
        isPastHero: heroBottom <= headerHeight * 0.5,
        canHide: heroBottom <= headerHeight + HIDE_LEAD_PX,
      };
    };

    const syncInitial = () => {
      const { isPastHero, canHide } = computeMetrics();
      setPastHero(isPastHero);
      if (!canHide) setIsHidden(false);
    };

    const onScroll = () => {
      const { y, isPastHero, canHide } = computeMetrics();
      setPastHero(isPastHero);
      const delta = y - lastYRef.current;

      if (y <= 10 || !canHide) {
        setIsHidden(false);
        lastYRef.current = y;
        return;
      }
      if (Math.abs(delta) < SCROLL_DELTA) return;

      lastYRef.current = y;
      if (delta > 0) {
        setIsHidden(true);
      } else {
        const atBottom = y + window.innerHeight >= document.documentElement.scrollHeight - 4;
        if (!atBottom) setIsHidden(false);
      }
    };

    syncInitial();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", syncInitial, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", syncInitial);
    };
  }, [isHomeHero, headerRef, pathname]);

  return { pastHero, isHidden };
}
