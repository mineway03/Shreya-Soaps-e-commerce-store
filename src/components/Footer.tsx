import type { ActiveView } from './Navbar';

interface FooterProps {
  onNavigate: (view: ActiveView, sectionId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[#E3E0D8] bg-[#FAF8F4] py-12">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
        <div>
          <p className="font-serif text-lg font-semibold text-[#1F2421]">Shreya Soaps</p>
          <p className="mt-1 text-xs text-[#5C635E]">
            Handcrafted cold-process botanical soaps · Indiranagar, Bengaluru
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#5C635E]">
          <button
            type="button"
            onClick={() => onNavigate('storefront', 'shop')}
            className="hover:text-[#1F2421] cursor-pointer"
          >
            Shop All Soaps
          </button>
          <button
            type="button"
            onClick={() => onNavigate('storefront', 'about')}
            className="hover:text-[#1F2421] cursor-pointer"
          >
            Our Ingredients
          </button>
          <button
            type="button"
            onClick={() => onNavigate('track')}
            className="hover:text-[#1F2421] cursor-pointer"
          >
            Track Shipment
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="hover:text-[#1F2421] cursor-pointer"
          >
            Store Admin
          </button>
        </nav>

        <p className="text-xs text-[#7B827D]">
          © {new Date().getFullYear()} Shreya Soaps. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
