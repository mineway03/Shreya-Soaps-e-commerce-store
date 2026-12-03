import { useMemo, useState } from 'react';
import { Check, Search, Star } from 'lucide-react';
import { SOAP_CATEGORIES, type SoapCategory, type SoapProduct } from '../types';
import { SoapVisual } from './SoapVisual';

interface ProductCatalogProps {
  products: SoapProduct[];
  selectedCategory: 'All' | SoapCategory;
  onCategoryChange: (cat: 'All' | SoapCategory) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectProduct: (product: SoapProduct) => void;
  onAddToCart: (product: SoapProduct, quantity?: number) => void;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';

export function ProductCatalog({
  products,
  selectedCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  onSelectProduct,
  onAddToCart,
}: ProductCatalogProps) {
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
      if (!matchesCat) return false;
      if (!query) return true;
      return (
        p.name.toLowerCase().includes(query) ||
        p.keyNotes.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        p.fullIngredients.some((ing) => ing.toLowerCase().includes(query))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'rating') return b.rating - a.rating;
      return Number(b.featured) - Number(a.featured);
    });
  }, [products, selectedCategory, searchQuery, sortBy]);

  const handleQuickAdd = (product: SoapProduct) => {
    if (product.stock <= 0) return;
    onAddToCart(product, 1);
    setRecentlyAddedId(product.id);
    setTimeout(() => {
      setRecentlyAddedId((cur) => (cur === product.id ? null : cur));
    }, 1400);
  };

  return (
    <section id="shop" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div id="categories" className="flex flex-col gap-6 border-b border-[#E3E0D8] pb-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#2D4F3E]">
              Artisanal Soap Collection
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-[#1F2421] sm:text-4xl">
              Crafted for every skin ritual
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:flex-none">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C635E]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Filter by scent or ingredient..."
                aria-label="Filter catalog by scent or ingredient"
                className="h-10 w-full sm:w-64 rounded-lg border border-[#E3E0D8] bg-white pl-9 pr-3 text-sm text-[#1F2421] placeholder:text-[#7B827D] focus:border-[#2D4F3E] focus:outline-none"
              />
            </div>

            <label className="sr-only" htmlFor="catalog-sort">
              Sort soaps
            </label>
            <select
              id="catalog-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-10 rounded-lg border border-[#E3E0D8] bg-white px-3 text-sm font-medium text-[#1F2421] focus:border-[#2D4F3E] focus:outline-none cursor-pointer"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>

        {/* Interactive Category Tabs */}
        <div
          role="tablist"
          aria-label="Soap categories"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'All'}
            onClick={() => onCategoryChange('All')}
            className={`h-10 rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-[#2D4F3E] text-white'
                : 'bg-[#F1EFE9] text-[#5C635E] hover:text-[#1F2421]'
            }`}
          >
            All Soaps ({products.length})
          </button>
          {SOAP_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={selectedCategory === category}
              onClick={() => onCategoryChange(category)}
              className={`h-10 rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === category
                  ? 'bg-[#2D4F3E] text-white'
                  : 'bg-[#F1EFE9] text-[#5C635E] hover:text-[#1F2421]'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="mt-10 rounded-xl border border-[#E3E0D8] bg-white px-6 py-14 text-center">
          <p className="font-display text-xl font-semibold text-[#1F2421]">
            No soaps match that filter
          </p>
          <p className="mt-2 text-sm text-[#5C635E]">
            Try clearing your search term or browsing all botanical categories.
          </p>
          <button
            type="button"
            onClick={() => {
              onCategoryChange('All');
              onSearchChange('');
            }}
            className="mt-5 inline-flex h-10 items-center rounded-lg bg-[#2D4F3E] px-5 text-xs font-semibold text-white hover:bg-[#213B2E] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => {
            const isAdded = recentlyAddedId === product.id;
            const outOfStock = product.stock <= 0;

            return (
              <article
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#E3E0D8] bg-white transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(31,36,33,0.06)]"
              >
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="block w-full text-left cursor-pointer"
                  aria-label={`View details for ${product.name}`}
                >
                  <SoapVisual product={product} className="aspect-[4/3] w-full" />
                </button>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#5C635E]">
                    <span className="truncate">
                      {product.category} · <span className="tabular-nums">{product.weightLabel}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#1F2421] tabular-nums shrink-0">
                      <Star className="h-3.5 w-3.5 fill-[#C28D38] text-[#C28D38]" aria-hidden="true" />
                      {product.rating.toFixed(1)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="mt-2 text-left cursor-pointer"
                  >
                    <h3 className="font-sans text-[17px] font-semibold leading-snug text-[#1F2421] group-hover:text-[#2D4F3E] transition-colors">
                      {product.name}
                    </h3>
                  </button>

                  <p className="mt-1.5 line-clamp-2 text-sm text-[#5C635E]">{product.keyNotes}</p>

                  <div className="mt-auto pt-5 flex items-center justify-between gap-3 border-t border-[#F1EFE9]">
                    <div>
                      <span className="text-lg font-semibold text-[#1F2421] tabular-nums">
                        ₹{product.price}
                      </span>
                      {outOfStock ? (
                        <p className="text-[11px] font-medium text-[#9B3B32]">Sold Out</p>
                      ) : product.badgeText ? (
                        <p className="text-[11px] text-[#2D4F3E]">{product.badgeText}</p>
                      ) : (
                        <p className="text-[11px] text-[#5C635E] tabular-nums">{product.stock} in stock</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="h-10 rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-3 text-xs font-semibold text-[#1F2421] transition-colors hover:border-[#2D4F3E] whitespace-nowrap cursor-pointer"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => handleQuickAdd(product)}
                        className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          outOfStock
                            ? 'bg-[#E3E0D8] text-[#7B827D] cursor-not-allowed'
                            : isAdded
                              ? 'bg-[#1F3A2D] text-white'
                              : 'bg-[#2D4F3E] text-white hover:bg-[#213B2E]'
                        }`}
                      >
                        {isAdded && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        <span>{outOfStock ? 'Out of Stock' : isAdded ? 'Added' : 'Add to Cart'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
