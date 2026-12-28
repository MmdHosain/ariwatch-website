"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const ADMIN_ROUTE_RE = /^\/(?:(?:en|fa)\/)?admin(?:\/|$)/i;

function revealAll() {
  document.querySelectorAll("[data-reveal]").forEach((el) => {
    el.setAttribute("data-reveal-state", "visible");
  });
}

export function ScrollRevealObserver() {
  const pathname = usePathname() || "/";

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (ADMIN_ROUTE_RE.test(pathname)) return;

    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      revealAll();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-reveal-state", "visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -6% 0px" }
    );

    const register = (el: Element) => {
      if (el.getAttribute("data-reveal-state") === "visible") return;
      const rect = el.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top < window.innerHeight * 0.92) {
        el.setAttribute("data-reveal-state", "visible");
      } else {
        el.setAttribute("data-reveal-state", "hidden");
        observer.observe(el);
      }
    };

    document.querySelectorAll("[data-reveal]").forEach(register);

    const mutationObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return;
          if (node.hasAttribute("data-reveal")) register(node);
          node.querySelectorAll?.("[data-reveal]").forEach(register);
        });
      }
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    const onScrollBottom = () => {
      const nearBottom =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24;
      if (!nearBottom) return;
      document.querySelectorAll('[data-reveal-state="hidden"]').forEach((el) => {
        el.setAttribute("data-reveal-state", "visible");
        observer.unobserve(el);
      });
    };

    window.addEventListener("scroll", onScrollBottom, { passive: true });
    onScrollBottom();

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener("scroll", onScrollBottom);
    };
  }, [pathname]);

  return null;
}
