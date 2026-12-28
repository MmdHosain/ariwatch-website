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
    <div
      className="shrink-0 w-full flex items-center justify-center gap-2 pt-3 md:pt-4"
      role="group"
      aria-label={isFa ? "انتخاب مسیر خرید" : "Choose buying path"}
    >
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
                isActive ? "w-7 bg-[#c8102e]" : "w-3 bg-gray-300 hover:bg-gray-400"
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}
