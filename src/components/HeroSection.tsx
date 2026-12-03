import { ArrowRight } from 'lucide-react';
import type { SoapProduct } from '../types';

interface HeroSectionProps {
  onShopNow: () => void;
  onExploreBundles: () => void;
  featuredProducts: SoapProduct[];
  onSelectProduct: (product: SoapProduct) => void;
}

export function HeroSection({
  onShopNow,
  onExploreBundles,
  featuredProducts,
  onSelectProduct,
}: HeroSectionProps) {
  const spotlight = featuredProducts.slice(0, 2);

  return (
    <section id="top" className="border-b border-[#E3E0D8] bg-[#FAF8F4]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Editorial Copy Column */}
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-medium tracking-wide text-[#2D4F3E]">
              Small-Batch Apothecary · Cold-Cured in Bengaluru
            </p>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.12] tracking-tight text-[#1F2421] sm:text-5xl lg:text-[3.25rem]">
              Botanical soaps cold-cured for calm, nourished skin.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#5C635E]">
              Shreya Soaps crafts gentle cleansing bars in small batches using extra virgin olive oil, raw West African shea butter, and whole Indian herbs—never synthetic detergents or parabens.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onShopNow}
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-[#2D4F3E] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#213B2E] whitespace-nowrap cursor-pointer"
              >
                <span>Shop Now</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onExploreBundles}
                className="inline-flex h-12 items-center rounded-lg border border-[#D4CFC3] bg-white px-5 text-sm font-semibold text-[#1F2421] transition-colors hover:border-[#2D4F3E] hover:text-[#2D4F3E] whitespace-nowrap cursor-pointer"
              >
                Explore Gift Bundles
              </button>
            </div>

            {/* Featured Bestsellers Quick Jump */}
            {spotlight.length > 0 && (
              <div className="mt-10 border-t border-[#E3E0D8] pt-6">
                <p className="text-xs font-medium text-[#5C635E]">Featured Bestsellers</p>
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {spotlight.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectProduct(item)}
                      className="flex items-center gap-3 rounded-lg border border-[#E3E0D8] bg-white p-2.5 text-left transition-colors hover:border-[#2D4F3E] cursor-pointer"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="h-12 w-14 shrink-0 rounded object-cover bg-[#F1EFE9]"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#1F2421]">{item.name}</p>
                        <p className="text-xs text-[#5C635E] tabular-nums">
                          {item.weightLabel} · ₹{item.price}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Balanced Editorial Photography Column */}
          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[300px] overflow-hidden rounded-xl border border-[#E3E0D8] bg-[#F1EFE9]">
              <img
                src="/src/assets/images/hero_shreya_soaps_1796300492737.jpg"
                alt="Stack of handcrafted botanical cold-process soap bars on travertine stone with eucalyptus and dried chamomile"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover lg:h-full"
              />
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Guarantee Strip */}
        <div className="mt-10 grid grid-cols-2 gap-4 border-t border-[#E3E0D8] pt-6 sm:grid-cols-4 lg:gap-8">
          <div>
            <p className="text-sm font-semibold text-[#1F2421]">6-Week Cedar Cure</p>
            <p className="mt-0.5 text-xs text-[#5C635E]">Firm, long-lasting bars rich in natural glycerin</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#1F2421]">100% Plant Oils</p>
            <p className="mt-0.5 text-xs text-[#5C635E]">Cold-pressed olive, coconut, almond & raw shea</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#1F2421]">Plastic-Free Packing</p>
            <p className="mt-0.5 text-xs text-[#5C635E]">Unbleached cotton wraps & kraft honeycomb mailers</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#1F2421]">Free Shipping ₹799+</p>
            <p className="mt-0.5 text-xs text-[#5C635E]">Tracked delivery & Cash on Delivery available</p>
          </div>
        </div>
      </div>
    </section>
  );
}
