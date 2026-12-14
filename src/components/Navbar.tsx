import { useState } from 'react';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import { CategoryId, StoreSettings } from '../data/catalog';

interface NavbarProps {
  cartCount: number;
  searchQuery: string;
  storeSettings: StoreSettings;
  onSearchChange: (q: string) => void;
  onOpenCart: () => void;
  onSelectCategory: (cat: CategoryId) => void;
}

export default function Navbar({
  cartCount,
  searchQuery,
  storeSettings,
  onSearchChange,
  onOpenCart,
  onSelectCategory,
}: NavbarProps) {
  const [bannerVisible, setBannerVisible] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const handleNavClick = (cat?: CategoryId, sectionId = 'collection') => {
    if (cat) {
      onSelectCategory(cat);
    }
    setMobileMenuOpen(false);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="sticky top-0 z-40 w-full">
      {bannerVisible && (
        <div className="bg-[#111111] text-[#FAF9F6] border-b border-white/10">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-8 flex items-center justify-between gap-3">
            <p className="text-[11px] sm:text-xs font-medium tracking-wide truncate mx-auto text-center">
              Flat PKR 2,000 Collection Live | Cash on Delivery Across Pakistan | Visit Our {storeSettings.area} Store for Exclusive In-Store Discounts
            </p>
            <button
              type="button"
              onClick={() => setBannerVisible(false)}
              aria-label="Dismiss announcement"
              className="text-white/70 hover:text-white p-1 shrink-0 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <header className="bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#1A1A1A]/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Single-element Brand wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-1.5 -ml-1.5 text-[#1A1A1A] hover:bg-[#EFECE6] rounded-md transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <a
              href="#top"
              className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111] whitespace-nowrap shrink-0"
            >
              {storeSettings.brand}
            </a>
          </div>

          {/* Zone 2: Clean single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-[13px] font-medium text-[#1A1A1A]/80"
          >
            <button
              type="button"
              onClick={() => handleNavClick('all', 'collection')}
              className="hover:text-[#111111] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Drops
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('cargos', 'collection')}
              className="hover:text-[#111111] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Baggy &amp; Cargos
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('jeans-kittos', 'collection')}
              className="hover:text-[#111111] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Jeans &amp; Kittos
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('shirts-polos', 'collection')}
              className="hover:text-[#111111] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Shirts &amp; Polos
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('jackets', 'collection')}
              className="hover:text-[#111111] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Jackets
            </button>
            <button
              type="button"
              onClick={() => handleNavClick(undefined, 'visit-store')}
              className="hover:text-[#111111] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Visit Store
            </button>
          </nav>

          {/* Zone 3: Live Search + Primary Cart Action */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="hidden md:flex items-center relative">
              <Search className="w-4 h-4 text-[#1A1A1A]/50 absolute left-3 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (e.target.value.trim().length === 1) {
                    document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                placeholder="Search cargos, kittos, polos..."
                aria-label="Search clothing catalog"
                className="w-48 xl:w-56 pl-9 pr-3 py-1.5 text-xs bg-[#EFECE6] text-[#1A1A1A] placeholder:text-[#1A1A1A]/50 rounded-md border border-[#1A1A1A]/10 focus:outline-none focus:border-[#111111] transition-colors"
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Search catalog"
              className="md:hidden p-2 text-[#1A1A1A] hover:bg-[#EFECE6] rounded-md transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open shopping cart with ${cartCount} items`}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#111111] text-[#FAF9F6] text-xs font-semibold rounded-md hover:bg-[#1A1A1A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Bag</span>
              <span className="tabular-nums font-bold text-[#FF5A1F]">({cartCount})</span>
            </button>
          </div>
        </div>

        {mobileSearchOpen && (
          <div className="md:hidden px-4 pb-3 pt-1 border-t border-[#1A1A1A]/10 bg-[#FAF9F6]">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-[#1A1A1A]/50 absolute left-3 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search cargos, jeans, kittos, shirts..."
                className="w-full pl-9 pr-8 py-2 text-sm bg-[#EFECE6] text-[#1A1A1A] rounded-md border border-[#1A1A1A]/10 focus:outline-none focus:border-[#111111]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 text-[#1A1A1A]/60 hover:text-[#1A1A1A]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-[#1A1A1A]/10 bg-[#FAF9F6] px-4 py-3 grid grid-cols-2 gap-2"
          >
            <button
              type="button"
              onClick={() => handleNavClick('all', 'collection')}
              className="text-left px-3 py-2.5 text-sm font-medium text-[#1A1A1A] hover:bg-[#EFECE6] rounded-md"
            >
              New Drops
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('cargos', 'collection')}
              className="text-left px-3 py-2.5 text-sm font-medium text-[#1A1A1A] hover:bg-[#EFECE6] rounded-md"
            >
              Baggy &amp; Cargos
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('jeans-kittos', 'collection')}
              className="text-left px-3 py-2.5 text-sm font-medium text-[#1A1A1A] hover:bg-[#EFECE6] rounded-md"
            >
              Jeans &amp; Kittos
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('shirts-polos', 'collection')}
              className="text-left px-3 py-2.5 text-sm font-medium text-[#1A1A1A] hover:bg-[#EFECE6] rounded-md"
            >
              Shirts &amp; Polos
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('jackets', 'collection')}
              className="text-left px-3 py-2.5 text-sm font-medium text-[#1A1A1A] hover:bg-[#EFECE6] rounded-md"
            >
              Jackets
            </button>
            <button
              type="button"
              onClick={() => handleNavClick(undefined, 'visit-store')}
              className="text-left px-3 py-2.5 text-sm font-semibold text-[#FF5A1F] hover:bg-[#EFECE6] rounded-md"
            >
              Visit Store
            </button>
          </nav>
        )}
      </header>
    </div>
  );
}
