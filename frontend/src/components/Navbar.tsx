import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, ShoppingBag, X } from 'lucide-react';
import type { BoutiquePage } from '../types/boutique';

interface NavbarProps {
  currentPage: BoutiquePage;
  activeNavSection?: 'custom-aari' | 'product' | 'home';
  onNavigateHome: (sectionId?: string) => void;
  onNavigateProduct: () => void;
  onNavigateCustomAari: () => void;
  cartCount: number;
  onOpenCart: () => void;
}

const NAV_LINKS: Array<{
  label: string;
  sectionId?: string;
  targetPage?: BoutiquePage;
}> = [
  { label: 'Home', sectionId: 'hero' },
  { label: 'Collections', sectionId: 'collections' },
  { label: 'Aari Work', sectionId: 'aari-work' },
  { label: 'Custom Aari Work', targetPage: 'custom-aari' },
  { label: 'Custom Blouses', targetPage: 'product' },
  { label: 'About Us', sectionId: 'about-us' },
  { label: 'Contact', sectionId: 'contact' },
];

export function Navbar({
  currentPage,
  activeNavSection,
  onNavigateHome,
  onNavigateProduct,
  onNavigateCustomAari,
  cartCount,
  onOpenCart,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (item: (typeof NAV_LINKS)[number]) => {
    setMobileMenuOpen(false);
    if (item.targetPage === 'custom-aari') {
      onNavigateCustomAari();
      return;
    }
    if (item.targetPage === 'product') {
      onNavigateProduct();
      return;
    }
    onNavigateHome(item.sectionId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#D9C7AD]/60 bg-[#F8F5EF]/88 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10">
        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D9C7AD] text-[#28231F] transition-colors hover:border-[#B08D57] lg:hidden"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigateHome('hero')}
          className="flex flex-col items-center text-center focus:outline-none lg:items-start lg:text-left"
        >
          <span className="font-editorial text-xl font-semibold tracking-[0.2em] uppercase text-[#28231F] sm:text-2xl">
            DIYA BOUTIQUE
          </span>
          <span className="text-[10px] font-medium tracking-[0.28em] uppercase text-[#B08D57]">
            Vellore Atelier
          </span>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-4 lg:flex xl:gap-6" aria-label="Main navigation">
          {NAV_LINKS.map((item) => {
            const effectiveSection =
              activeNavSection ??
              (currentPage === 'custom-aari'
                ? 'custom-aari'
                : currentPage === 'product'
                  ? 'product'
                  : 'home');
            const active =
              (item.targetPage === 'custom-aari' && effectiveSection === 'custom-aari') ||
              (item.targetPage === 'product' && effectiveSection === 'product') ||
              (item.label === 'Home' && effectiveSection === 'home');
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item)}
                className={`relative whitespace-nowrap py-1 text-[11px] font-medium tracking-[0.13em] uppercase transition-colors ${
                  active ? 'text-[#722F43]' : 'text-[#28231F]/80 hover:text-[#722F43]'
                }`}
              >
                {item.label}
                {item.targetPage && (
                  <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#B08D57] align-middle" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Shopping Bag Action */}
        <button
          type="button"
          onClick={onOpenCart}
          className="group relative inline-flex items-center gap-2 rounded-full border border-[#D9C7AD] bg-[#F8F5EF] px-3.5 py-2 text-xs font-medium tracking-[0.14em] uppercase text-[#28231F] transition-all hover:border-[#B08D57] hover:bg-[#E8DCC8]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
          aria-label={`Shopping bag with ${cartCount} items`}
        >
          <ShoppingBag className="h-4 w-4 text-[#722F43] transition-transform group-hover:scale-105" />
          <span className="hidden sm:inline">Bag</span>
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#722F43] px-1.5 text-[11px] font-semibold text-[#F8F5EF]">
            {cartCount}
          </span>
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-[#D9C7AD]/60 bg-[#F8F5EF] lg:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col gap-1 px-5 py-4">
              {NAV_LINKS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleNavClick(item)}
                  className="flex items-center justify-between rounded-lg px-3 py-3 text-left text-xs font-medium tracking-[0.18em] uppercase text-[#28231F] transition-colors hover:bg-[#E8DCC8]/55 hover:text-[#722F43]"
                >
                  <span>{item.label}</span>
                  {item.targetPage === 'custom-aari' && (
                    <span className="rounded-full bg-[#B08D57]/15 px-2.5 py-0.5 text-[10px] tracking-[0.12em] text-[#722F43]">
                      Gallery
                    </span>
                  )}
                  {item.targetPage === 'product' && (
                    <span className="rounded-full bg-[#722F43]/10 px-2.5 py-0.5 text-[10px] tracking-[0.12em] text-[#722F43]">
                      Design 7356
                    </span>
                  )}
                </button>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
