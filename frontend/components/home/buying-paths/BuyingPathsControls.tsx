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
  const total = Math.max(1, cards.length);
  const progressPercent = ((safeActiveIndex + 1) / total) * 100;
  const formatNum = (n: number) => String(n).padStart(2, "0");

  return (
    <>
      <div className="shrink-0 w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-12 pt-4 md:pt-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2" role="group" aria-label={isFa ? "انتخاب مسیر خرید" : "Choose buying path"}>
          {cards.map((card, idx) => {
            const isActive = idx === safeActiveIndex;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => onSelect(idx)}
                aria-label={card.title}
                aria-current={isActive ? "true" : undefined}
                className="py-2 flex items-center cursor-pointer"
              >
                <span
                  className={`block h-[2px] transition-all duration-300 ${
                    isActive ? "w-9 bg-[#c8102e]" : "w-4 bg-gray-300 hover:bg-gray-500"
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span
            dir="ltr"
            className="me-2 text-[11px] font-medium tracking-widest text-gray-500 tabular-nums"
          >
            {formatNum(safeActiveIndex + 1)} / {formatNum(total)}
          </span>
          <button
            type="button"
            onClick={() => onSelect(safeActiveIndex - 1)}
            disabled={safeActiveIndex === 0}
            aria-label={isFa ? "کارت قبلی" : "Previous path"}
            className="w-9 h-9 bg-white border border-gray-200 text-[#1a1a1a] hover:border-[#1a1a1a] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d={isFa ? "M9 5l7 7-7 7" : "M15 19l-7-7 7-7"}
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => onSelect(safeActiveIndex + 1)}
            disabled={safeActiveIndex === total - 1}
            aria-label={isFa ? "کارت بعدی" : "Next path"}
            className="w-9 h-9 bg-[#c8102e] text-white hover:bg-[#a80d26] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d={isFa ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"}
              />
            </svg>
          </button>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 w-full h-[2px] bg-gray-100" dir="ltr">
        <div
          className="h-full bg-[#c8102e] transition-all duration-500 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </>
  );
}
