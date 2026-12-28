import Link from "next/link";
import type { MutableRefObject } from "react";

export interface BuyingPathCardData {
  key: string;
  enabled: boolean;
  tag: string;
  badgeStyle: string;
  sub: string;
  title: string;
  desc: string;
  cta: string;
  href: string;
  image: string;
}

export function BuyingPathCard({
  card,
  isActive,
  hasMultiple,
  showBadges,
  isFa,
  didDragRef,
  onSelect,
}: {
  card: BuyingPathCardData;
  isActive: boolean;
  hasMultiple: boolean;
  showBadges: boolean;
  isFa: boolean;
  didDragRef: MutableRefObject<boolean>;
  onSelect: () => void;
}) {
  return (
    <article
      onClick={() => {
        if (!didDragRef.current && hasMultiple && !isActive) onSelect();
      }}
      className={`w-[var(--card-w)] h-full max-h-[480px] sm:max-h-[520px] xl:max-h-[560px] shrink-0 relative rounded-none overflow-hidden bg-[#111111] flex flex-col justify-between p-5 sm:p-7 md:p-8 group transition-[transform,opacity,box-shadow] duration-500 ease-out ${
        isActive
          ? "scale-100 opacity-100 shadow-[0_20px_50px_-18px_rgba(0,0,0,0.28)]"
          : "scale-[0.94] opacity-65 hover:opacity-85 shadow-[0_10px_28px_-12px_rgba(0,0,0,0.14)] cursor-pointer"
      }`}
    >
      <img
        src={card.image}
        alt={card.title}
        loading="lazy"
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/15 pointer-events-none" />

      <div className="relative z-10 flex justify-center">
        {showBadges && (
          <span
            className={`px-3.5 py-1 text-[10px] font-bold tracking-[0.2em] uppercase ${card.badgeStyle}`}
          >
            {card.tag}
          </span>
        )}
      </div>

      <div className="relative z-10 text-center text-white space-y-2 max-w-sm mx-auto">
        <span className="block text-[10px] sm:text-[11px] font-medium tracking-[0.22em] uppercase text-white/85">
          {card.sub}
        </span>
        <h3 className="font-serif text-xl sm:text-2xl md:text-3xl font-light tracking-[0.08em] uppercase text-[#f4f1ea] leading-tight">
          {card.title}
        </h3>
        <p className="text-xs sm:text-sm text-white/85 leading-relaxed pb-1.5">
          {card.desc}
        </p>
        <Link
          href={card.href}
          onClick={(e) => {
            if (didDragRef.current) {
              e.preventDefault();
              didDragRef.current = false;
              return;
            }
            e.stopPropagation();
          }}
          className="inline-flex items-center gap-2 border border-white/85 bg-black/35 backdrop-blur-[2px] hover:bg-white hover:text-[#1a1a1a] text-white px-7 py-3 text-[11px] font-bold tracking-[0.2em] uppercase transition-colors"
        >
          <span>{card.cta}</span>
          <svg
            className="w-3.5 h-3.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d={isFa ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"}
            />
          </svg>
        </Link>
      </div>
    </article>
  );
}
