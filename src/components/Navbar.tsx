import { useState } from 'react';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';

export type ActiveView = 'storefront' | 'track' | 'admin';

interface NavbarProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView, sectionId?: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  cartCount: number;
  onOpenCart: () => void;
}

export function Navbar({
  activeView,
  onNavigate,
  searchQuery,
  onSearchChange,
  cartCount,
  onOpenCart,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (view: ActiveView, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(view, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E3E0D8] bg-[#FAF8F4]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('storefront', 'top')}
          className="font-serif text-xl font-semibold tracking-tight text-[#1F2421] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Shreya Soaps
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium text-[#5C635E]"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('storefront', 'shop')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#1F2421] ${
              activeView === 'storefront' ? 'text-[#1F2421] underline underline-offset-4 decoration-[#2D4F3E]' : ''
            }`}
          >
            Shop
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('storefront', 'categories')}
            className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#1F2421]"
          >
            Categories
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('storefront', 'about')}
            className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#1F2421]"
          >
            Our Craft
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('track')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#1F2421] ${
              activeView === 'track' ? 'text-[#1F2421] underline underline-offset-4 decoration-[#2D4F3E]' : ''
            }`}
          >
            Track Order
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('admin')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#1F2421] ${
              activeView === 'admin' ? 'text-[#1F2421] underline underline-offset-4 decoration-[#2D4F3E]' : ''
            }`}
          >
            Admin
          </button>
        </nav>

        {/* Zone 3: Search + Cart Action */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="relative hidden sm:block">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C635E]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (activeView !== 'storefront') {
                  onNavigate('storefront', 'shop');
                }
              }}
              placeholder="Search soaps..."
              aria-label="Search artisanal soaps"
              className="h-9 w-40 lg:w-52 rounded-lg border border-[#E3E0D8] bg-white pl-8 pr-3 text-xs text-[#1F2421] placeholder:text-[#7B827D] transition-colors focus:border-[#2D4F3E] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping bag, ${cartCount} items`}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2D4F3E] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#213B2E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>Bag</span>
            <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded bg-white/15 px-1.5 py-0.5 text-[11px] tabular-nums">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E3E0D8] bg-white text-[#1F2421] md:hidden cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <div className="border-t border-[#E3E0D8] bg-[#FAF8F4] px-4 py-4 md:hidden">
          <div className="mb-3 sm:hidden">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C635E]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (activeView !== 'storefront') {
                    onNavigate('storefront', 'shop');
                  }
                }}
                placeholder="Search soaps or ingredients..."
                aria-label="Search artisanal soaps"
                className="h-11 w-full rounded-lg border border-[#E3E0D8] bg-white pl-9 pr-3 text-sm text-[#1F2421] placeholder:text-[#7B827D] focus:border-[#2D4F3E] focus:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm font-medium text-[#1F2421]">
            <button
              type="button"
              onClick={() => handleLinkClick('storefront', 'shop')}
              className="flex h-11 items-center rounded-lg px-3 text-left hover:bg-[#F1EFE9]"
            >
              Shop Soaps
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('storefront', 'categories')}
              className="flex h-11 items-center rounded-lg px-3 text-left hover:bg-[#F1EFE9]"
            >
              Categories
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('storefront', 'about')}
              className="flex h-11 items-center rounded-lg px-3 text-left hover:bg-[#F1EFE9]"
            >
              Our Craft
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('track')}
              className="flex h-11 items-center rounded-lg px-3 text-left hover:bg-[#F1EFE9]"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('admin')}
              className="col-span-2 flex h-11 items-center rounded-lg border border-[#E3E0D8] bg-white px-3 text-left"
            >
              Store Admin & Logistics
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
