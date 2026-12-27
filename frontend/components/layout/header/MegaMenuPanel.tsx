"use client";
import Link from "next/link";
import type { MegaCollectionGroup, MegaTabPanelData } from "./megaMenuData";

export function MegaMenuPanel({
  isFa,
  activePanel,
  activeCollection,
  onSelectCollection,
  onClose,
}: {
  isFa: boolean;
  activePanel: MegaTabPanelData;
  activeCollection: MegaCollectionGroup;
  onSelectCollection: (key: string) => void;
  onClose: () => void;
}) {
  return (
    <>
      <div
        className="hidden md:block fixed inset-0 top-full bg-black/15 z-40"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        dir={isFa ? "rtl" : "ltr"}
        data-mega-panel="true"
        className="hidden md:block absolute top-full left-0 right-0 bg-white border-t border-gray-200 shadow-[0_24px_48px_rgba(0,0,0,0.12)] z-50 animate-page-enter"
      >
        <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-8 lg:py-10 flex gap-8 lg:gap-12">
          <aside className="w-56 lg:w-64 shrink-0 border-e border-gray-200 pe-6 lg:pe-8 flex flex-col gap-7">
            <div>
              <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-gray-500 mb-3.5">
                {activePanel.primaryGroupTitle}
              </p>
              <ul className="space-y-2.5">
                {activePanel.collections.map(col => {
                  const isColActive = col.key === activeCollection.key;
                  return (
                    <li key={col.key}>
                      <button
                        type="button"
                        onMouseEnter={() => onSelectCollection(col.key)}
                        onClick={() => onSelectCollection(col.key)}
                        className={`w-full text-start text-[13px] flex items-center justify-between transition-colors ${
                          isColActive
                            ? "text-ariwatch-red font-medium"
                            : "text-ariwatch-black hover:text-ariwatch-red"
                        }`}
                      >
                        <span>{col.label}</span>
                        {isColActive && (
                          <span aria-hidden="true" className="text-sm leading-none">
                            {isFa ? "‹" : "›"}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
              <Link
                href={activePanel.allPrimaryHref}
                onClick={onClose}
                className="inline-block mt-4 text-[12px] text-ariwatch-black underline underline-offset-4 decoration-gray-400 hover:text-ariwatch-red hover:decoration-ariwatch-red transition-colors"
              >
                {activePanel.allPrimaryLabel}
              </Link>
            </div>

            {activePanel.secondaryGroupTitle && activePanel.secondaryLinks && (
              <div>
                <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-gray-500 mb-3.5">
                  {activePanel.secondaryGroupTitle}
                </p>
                <ul className="space-y-2.5">
                  {activePanel.secondaryLinks.map(link => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        onClick={onClose}
                        className="block text-[13px] text-ariwatch-black hover:text-ariwatch-red transition-colors"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
                {activePanel.allSecondaryLabel && activePanel.allSecondaryHref && (
                  <Link
                    href={activePanel.allSecondaryHref}
                    onClick={onClose}
                    className="inline-block mt-4 text-[12px] text-ariwatch-black underline underline-offset-4 decoration-gray-400 hover:text-ariwatch-red hover:decoration-ariwatch-red transition-colors"
                  >
                    {activePanel.allSecondaryLabel}
                  </Link>
                )}
              </div>
            )}
          </aside>

          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-gray-500 mb-5">
              {activeCollection.label}
            </p>
            <div className="grid grid-cols-3 lg:grid-cols-5 gap-4">
              {activeCollection.cards.map(card => (
                <Link
                  key={card.label}
                  href={card.href}
                  onClick={onClose}
                  className="group/card block"
                >
                  <div className="aspect-square bg-[#f6f6f6] overflow-hidden flex items-center justify-center">
                    <img
                      src={card.image}
                      alt={card.label}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <span className="block mt-2.5 text-[11px] font-medium tracking-[0.12em] uppercase text-ariwatch-black group-hover/card:text-ariwatch-red transition-colors">
                    {card.label}
                  </span>
                </Link>
              ))}
            </div>
            <Link
              href={activeCollection.href}
              onClick={onClose}
              className="inline-block mt-7 border border-gray-300 px-6 py-2.5 text-[11px] font-medium tracking-[0.16em] uppercase text-ariwatch-black hover:border-ariwatch-black transition-colors"
            >
              {activeCollection.ctaLabel}
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
