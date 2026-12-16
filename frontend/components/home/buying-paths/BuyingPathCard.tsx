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
  setCardRef,
  onSelect,
}: {
  card: BuyingPathCardData;
  isActive: boolean;
  hasMultiple: boolean;
  showBadges: boolean;
  isFa: boolean;
  didDragRef: MutableRefObject<boolean>;
  setCardRef: (el: HTMLElement | null) => void;
  onSelect: () => void;
}) {
  return (
    <article
      ref={setCardRef}
      onClick={() => {
        if (!didDragRef.current && hasMultiple && !isActive) onSelect();
      }}
      className={`w-[var(--card-w)] shrink-0 snap-center snap-always relative aspect-[3/4.3] min-h-[430px] max-h-[600px] sm:aspect-[3/4] sm:min-h-[470px] lg:aspect-[4/4.8] lg:max-h-[620px] rounded-2xl overflow-hidden bg-neutral-900 flex flex-col justify-between p-6 sm:p-7 md:p-9 group transition-all duration-500 ease-out ${
        isActive
          ? "scale-100 opacity-100 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.28)]"
          : "scale-[0.96] opacity-85 hover:opacity-95 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.14)] cursor-pointer"
      }`}
    >
      <img
        src={card.image}
        alt={card.title}
        loading="lazy"
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/10 pointer-events-none" />

      <div className="relative z-10 flex justify-center">
        {showBadges && (
          <span
            className={`rounded-full px-4 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase shadow-sm ${card.badgeStyle}`}
          >
            {card.tag}
          </span>
        )}
      </div>

      <div className="relative z-10 text-center text-white space-y-2.5 max-w-sm mx-auto">
        <span className="block text-[10px] sm:text-[11px] font-medium tracking-[0.22em] uppercase text-white/85">
          {card.sub}
        </span>
        <h3 className="font-serif text-2xl sm:text-3xl md:text-4xl font-semibold tracking-[0.06em] uppercase text-white leading-tight">
          {card.title}
        </h3>
        <p className="text-xs sm:text-sm text-white/85 leading-relaxed pb-2">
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
          className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/15 backdrop-blur-md hover:bg-white hover:text-[#1a1a1a] text-white px-7 py-3 text-[11px] font-bold tracking-[0.18em] uppercase transition-colors"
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
