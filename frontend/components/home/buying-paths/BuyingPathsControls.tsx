import type { BuyingPathCardData } from "./BuyingPathCard";

export function BuyingPathsControls({
  cards,
  safeActiveIndex,
  isFa,
  onSelect,
}: {
  cards: BuyingPathCardData[];
  safeActiveIndex: number;
  isFa: boolean;
  onSelect: (index: number) => void;
}) {
  return (
    <>
      <button
        type="button"
        onClick={() => onSelect(safeActiveIndex - 1)}
        disabled={safeActiveIndex === 0}
        aria-label={isFa ? "کارت قبلی" : "Previous path"}
        className="absolute top-1/2 -translate-y-1/2 start-6 lg:start-10 z-20 hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#1a1a1a] shadow-lg backdrop-blur-md transition-all disabled:opacity-0 disabled:pointer-events-none"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d={isFa ? "M9 5l7 7-7 7" : "M15 19l-7-7 7-7"}
          />
        </svg>
      </button>

      <button
        type="button"
        onClick={() => onSelect(safeActiveIndex + 1)}
        disabled={safeActiveIndex === cards.length - 1}
        aria-label={isFa ? "کارت بعدی" : "Next path"}
        className="absolute top-1/2 -translate-y-1/2 end-6 lg:end-10 z-20 hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#1a1a1a] shadow-lg backdrop-blur-md transition-all disabled:opacity-0 disabled:pointer-events-none"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d={isFa ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"}
          />
        </svg>
      </button>

      <div className="mt-5 md:mt-7 flex items-center justify-center gap-2.5">
        {cards.map((card, idx) => (
          <button
            key={card.key}
            type="button"
            onClick={() => onSelect(idx)}
            aria-label={card.title}
            aria-current={idx === safeActiveIndex ? "true" : undefined}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              idx === safeActiveIndex
                ? "w-8 bg-[#c8102e]"
                : "w-2 bg-gray-300 hover:bg-gray-400"
            }`}
          />
        ))}
      </div>
    </>
  );
}
