"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { AuthModal } from "../auth/AuthModal";
import { authService } from "../../services/auth.service";
import { useCart } from "../../context/CartContext";
import { DEFAULT_STOREFRONT_CONFIG, type HeaderConfig, type HeroStyle } from "../../services/store-settings";
import { buildMegaSections, DesktopMegaBar } from "./header/MegaMenu";
import { SearchDrawer } from "./header/SearchDrawer";
import { FullMenuDrawer } from "./header/FullMenuDrawer";
import { BrandLogo } from "./BrandLogo";

interface HeaderProps {
  lang: 'en' | 'fa';
  dict: any;
  isFa: boolean;
  config?: HeaderConfig;
  heroStyle?: HeroStyle;
}

export function Header({ lang, dict, isFa, config, heroStyle = 'ariwatch' }: HeaderProps) {
  const cfg = config || DEFAULT_STOREFRONT_CONFIG.header;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [openMegaKey, setOpenMegaKey] = useState<string | null>(null);
  const pathname = usePathname();
  const { cartItems } = useCart();

  const isHome = /^\/(en|fa)\/?$/.test(pathname || '');
  const isOverlay = isHome && heroStyle === 'ariwatch' && !scrolled && !isHovered && !openMegaKey;
  const cartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const targetLanguage = lang === 'fa' ? 'en' : 'fa';
  const languagePath = /^\/(en|fa)\/blog\/.+/.test(pathname || '') ? `/${targetLanguage}/blog` :
    (pathname || `/${lang}`).replace(/^\/(en|fa)(?=\/|$)/, `/${targetLanguage}`);

  useEffect(() => {
    setOpenMegaKey(null);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const sync = () => {
      setIsAuthenticated(authService.isAuthenticated());
      setIsAdmin(false);
      if (authService.getToken()) authService.me().then(user => {
        setIsAuthenticated(true); setIsAdmin(user.role !== 'user');
      }).catch(() => { setIsAuthenticated(authService.isAuthenticated()); });
    };
    sync();
    window.addEventListener('ariwatch:auth', sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener('ariwatch:auth', sync); window.removeEventListener('storage', sync); };
  }, []);

  if (!cfg.enabled) return null;

  const headerBg = isOverlay
    ? 'bg-transparent border-transparent'
    : 'bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-[0_1px_3px_rgba(0,0,0,0.04)]';
  const textColor = isOverlay ? 'text-white hover:text-white/80' : 'text-ariwatch-black hover:text-ariwatch-red';
  const megaSections = buildMegaSections(lang, dict, cfg);

  return (
    <>
      <header
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') setIsHovered(true); }}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') setIsHovered(false); }}
        className={`fixed top-0 left-0 right-0 z-50 transition-[background-color,border-color,box-shadow] duration-300 ${headerBg}`}
        dir={isFa ? "rtl" : "ltr"}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-12 h-16 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="flex items-center gap-3 md:gap-5 min-w-0">
            <button type="button" onClick={() => setIsMenuOpen(true)} className={`p-2 -ms-2 md:hidden flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] uppercase transition-colors ${textColor}`} aria-label={dict.header.menu}>
              <span className="flex flex-col gap-1.5 w-5" aria-hidden="true">
                <span className={`block h-[1.5px] w-5 ${isOverlay ? 'bg-white' : 'bg-ariwatch-black'}`} />
                <span className={`block h-[1.5px] w-5 ${isOverlay ? 'bg-white' : 'bg-ariwatch-black'}`} />
                <span className={`block h-[1.5px] w-3.5 ${isOverlay ? 'bg-white' : 'bg-ariwatch-black'}`} />
              </span>
            </button>
            {cfg.showSearch && (
              <button type="button" onClick={() => setIsSearchOpen(true)} className={`md:hidden p-2 transition-colors ${textColor}`} aria-label={dict.header.search}>
                <svg className="w-[21px] h-[21px]" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
                </svg>
              </button>
            )}
            <Link href={`/${lang}/concierge`} className={`hidden md:inline text-[10px] font-medium tracking-[0.18em] uppercase transition-colors ${textColor}`}>
              {dict.header.customOrder || (isFa ? "سفارش اختصاصی" : "CUSTOM ORDER")}
            </Link>
            {cfg.showWhatsapp && (
              <a href={cfg.whatsappUrl} target="_blank" rel="noopener noreferrer" className={`hidden md:inline text-[10px] font-medium tracking-[0.18em] uppercase transition-colors ${textColor}`}>
                {dict.header.expertAdvice || (isFa ? "مشاوره کارشناسی" : "EXPERT ADVICE")}
              </a>
            )}
          </div>

          <div className="flex justify-center">
            <Link href={`/${lang}`} className="inline-flex items-center justify-center transition-all duration-300 hover:scale-[1.02]" style={{ color: isOverlay ? '#ffffff' : '#9e1b1e' }} aria-label="ARIWATCH">
              <BrandLogo className="h-9 sm:h-10 md:h-12 w-auto" />
            </Link>
          </div>

          <div className="flex justify-end items-center gap-3 md:gap-5 min-w-0">
            {cfg.showSearch && (
              <button type="button" onClick={() => setIsSearchOpen(true)} className={`hidden md:inline-flex p-1 transition-colors ${textColor}`} aria-label={dict.header.search}>
                <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
                </svg>
              </button>
            )}
            <Link href={`/${lang}/wishlist`} className={`hidden md:inline-flex p-1 transition-colors ${textColor}`} aria-label={dict.header.wishlist || (isFa ? "علاقه‌مندی‌ها" : "Wishlist")}>
              <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </Link>
            {cfg.showAccount && (
              isAuthenticated ? (
                <div className="flex items-center gap-1.5">
                  <Link href={`/${lang}/orders`} className={`relative p-2 md:p-1 transition-colors ${textColor}`} aria-label={dict.header.account}>
                    <svg className="w-[21px] h-[21px] md:w-[18px] md:h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <span className="absolute top-1.5 end-1.5 md:top-0.5 md:end-0.5 w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => { void authService.logout(); setIsAuthenticated(false); }}
                    className={`hidden md:inline-flex p-1 transition-colors hover:text-ariwatch-red ${textColor}`}
                    aria-label={isFa ? 'خروج از حساب' : 'Sign Out'}
                    title={isFa ? 'خروج از حساب' : 'Sign Out'}
                  >
                    <svg className="w-[17px] h-[17px]" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setIsAuthModalOpen(true)} className={`p-2 md:p-1 transition-colors ${textColor}`} aria-label={dict.header.account}>
                  <svg className="w-[21px] h-[21px] md:w-[18px] md:h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </button>
              )
            )}
            {cfg.showCart && (
              <Link href={`/${lang}/cart`} className={`relative p-2 -me-2 md:p-1 md:me-0 transition-colors ${textColor}`} aria-label={dict.header.cart}>
                <svg className="w-[21px] h-[21px] md:w-[18px] md:h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 7h12l1 13H5L6 7z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 7V5a3 3 0 0 1 6 0v2" />
                </svg>
                {cartCount > 0 && (
                  <span className="absolute top-0.5 end-0.5 md:-top-0.5 md:-end-0.5 w-4 h-4 bg-ariwatch-red text-white text-[9px] font-bold flex items-center justify-center rounded-full">
                    {cartCount}
                  </span>
                )}
              </Link>
            )}
          </div>
        </div>

        <DesktopMegaBar
          lang={lang}
          dict={dict}
          sections={megaSections}
          isFa={isFa}
          textColor={textColor}
          showDropdown={cfg.showMegaMenu}
          isOverlay={isOverlay}
          openKey={openMegaKey}
          onOpenKeyChange={setOpenMegaKey}
        />
      </header>

      <FullMenuDrawer
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        isFa={isFa}
        lang={lang}
        dict={dict}
        cfg={cfg}
        megaSections={megaSections}
        languagePath={languagePath}
        isAdmin={isAdmin}
        isAuthenticated={isAuthenticated}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onLogout={() => setIsAuthenticated(false)}
      />

      <SearchDrawer isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} lang={lang} dict={dict} isFa={isFa} />
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} dict={dict} isFa={isFa} onSuccess={() => setIsAuthenticated(true)} />
    </>
  );
}
