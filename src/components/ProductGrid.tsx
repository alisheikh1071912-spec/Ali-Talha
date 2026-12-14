import { useState } from 'react';
import { Check, Eye, Layers, ShoppingBag, SlidersHorizontal, X } from 'lucide-react';
import { CategoryId, formatPkr, Product } from '../data/catalog';

interface ProductGridProps {
  products: Product[];
  activeCategory: CategoryId;
  searchQuery: string;
  onSelectCategory: (cat: CategoryId) => void;
  onClearSearch: () => void;
  onQuickAdd: (product: Product, size: string) => void;
  onOpenQuickView: (product: Product) => void;
}

const FILTER_TABS: { id: CategoryId; label: string }[] = [
  { id: 'all', label: 'All Drops' },
  { id: 'cargos', label: 'Baggy & Cargos' },
  { id: 'jeans-kittos', label: 'Jeans & Kittos' },
  { id: 'shirts-polos', label: 'Shirts & Polos' },
  { id: 'jackets', label: 'Jackets' },
];

type SortOption = 'featured' | 'price-asc' | 'price-desc';

export default function ProductGrid({
  products,
  activeCategory,
  searchQuery,
  onSelectCategory,
  onClearSearch,
  onQuickAdd,
  onOpenQuickView,
}: ProductGridProps) {
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>(() =>
    Object.fromEntries(products.map((p) => [p.id, p.sizes[1] ?? p.sizes[0]]))
  );
  const [addedFeedback, setAddedFeedback] = useState<Record<string, boolean>>({});
  const [detailToggle, setDetailToggle] = useState<Record<string, boolean>>({});
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filtered = products
    .filter((p) => {
      const catMatch = activeCategory === 'all' || p.category === activeCategory;
      if (!catMatch) return false;
      if (!normalizedQuery) return true;
      return (
        p.name.toLowerCase().includes(normalizedQuery) ||
        p.subtitle.toLowerCase().includes(normalizedQuery) ||
        p.categoryLabel.toLowerCase().includes(normalizedQuery) ||
        p.colorName.toLowerCase().includes(normalizedQuery)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'price-asc') return a.pricePkr - b.pricePkr;
      if (sortBy === 'price-desc') return b.pricePkr - a.pricePkr;
      return 0;
    });

  const handleAdd = (product: Product) => {
    const size = selectedSizes[product.id] ?? product.sizes[0];
    onQuickAdd(product, size);
    setAddedFeedback((prev) => ({ ...prev, [product.id]: true }));
    window.setTimeout(() => {
      setAddedFeedback((prev) => ({ ...prev, [product.id]: false }));
    }, 1200);
  };

  return (
    <section
      id="collection"
      aria-labelledby="best-sellers-heading"
      className="py-12 sm:py-16 bg-[#FAF9F6] border-t border-[#1A1A1A]/10"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
        {/* Section Header + Filters */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
          <div>
            <p className="text-xs font-medium text-[#1A1A1A]/60 mb-1.5">
              Best Sellers · Cash on Delivery Across Pakistan
            </p>
            <h2
              id="best-sellers-heading"
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111111]"
            >
              The Everyday Lineup
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Segmented Filter Controls */}
            <div
              role="tablist"
              aria-label="Filter collection by category"
              className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE6] rounded-lg"
            >
              {FILTER_TABS.map((tab) => {
                const active = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onSelectCategory(tab.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#111111] text-[#FAF9F6]'
                        : 'text-[#1A1A1A]/75 hover:text-[#111111]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Sort Select */}
            <div className="relative inline-flex items-center">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#1A1A1A]/60 absolute left-3 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort products"
                className="pl-8 pr-7 py-2 text-xs font-medium bg-[#EFECE6] text-[#111111] rounded-lg border border-[#1A1A1A]/10 focus:outline-none focus:border-[#111111] cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: PKR 2,000 First</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Active Search Info Bar */}
        {normalizedQuery && (
          <div className="mb-6 flex items-center justify-between gap-4 px-4 py-2.5 bg-[#EFECE6] rounded-md border border-[#1A1A1A]/10">
            <p className="text-xs text-[#1A1A1A]">
              Showing <span className="font-semibold tabular-nums">{filtered.length}</span> results for{' '}
              <span className="font-semibold">&ldquo;{searchQuery}&rdquo;</span>
            </p>
            <button
              type="button"
              onClick={onClearSearch}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#111111] hover:text-[#FF5A1F] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear Search</span>
            </button>
          </div>
        )}

        {/* Empty State */}
        {filtered.length === 0 ? (
          <div className="py-16 px-6 text-center bg-[#EFECE6] rounded-lg border border-[#1A1A1A]/10">
            <p className="font-display text-2xl font-bold text-[#111111] mb-2">
              No pieces matched that filter
            </p>
            <p className="text-sm text-[#1A1A1A]/70 mb-6">
              Try resetting your search or exploring the full PKR 2,000 collection.
            </p>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('all');
                onClearSearch();
              }}
              className="px-5 py-2.5 bg-[#111111] text-[#FAF9F6] text-xs font-semibold rounded-md hover:bg-[#1A1A1A] transition-colors cursor-pointer"
            >
              Show All Drops
            </button>
          </div>
        ) : (
          /* 4-Column Desktop / 2-Column Mobile Product Grid */
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
            {filtered.map((product) => {
              const chosenSize = selectedSizes[product.id] ?? product.sizes[0];
              const isAdded = Boolean(addedFeedback[product.id]);
              const isDetailForced = Boolean(detailToggle[product.id]);
              const hasImgError = Boolean(imgErrors[product.id]);

              return (
                <article
                  key={product.id}
                  className="group flex flex-col bg-[#FAF9F6] rounded-lg border border-[#1A1A1A]/10 overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
                >
                  {/* Visual Slot with Front Fit -> Detail Swap on Hover */}
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#EFECE6]">
                    {hasImgError ? (
                      <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#EFECE6] to-[#E5E2DC]">
                        <Layers className="w-8 h-8 text-[#1A1A1A]/40 mb-2" />
                        <p className="font-display text-lg font-bold text-[#111111]">{product.name}</p>
                        <p className="text-xs text-[#1A1A1A]/60">{product.fabricSpec}</p>
                      </div>
                    ) : (
                      <>
                        {/* Primary Front Fit Image */}
                        <img
                          src={product.image}
                          alt={`${product.name} front fit`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setImgErrors((prev) => ({ ...prev, [product.id]: true }))
                          }
                          className={`w-full h-full object-cover ${
                            product.imageCropClass ?? 'object-center'
                          } transition-opacity duration-300 ${
                            isDetailForced ? 'opacity-0' : 'opacity-100 group-hover:opacity-0'
                          }`}
                        />

                        {/* Secondary Hover / Detail Inspection Shot */}
                        <div
                          className={`absolute inset-0 transition-opacity duration-300 ${
                            isDetailForced
                              ? 'opacity-100'
                              : 'opacity-0 group-hover:opacity-100 pointer-events-none'
                          }`}
                        >
                          <img
                            src={product.image}
                            alt={`${product.name} fabric and stitch detail`}
                            referrerPolicy="no-referrer"
                            className={`w-full h-full object-cover ${
                              product.detailZoomClass ?? 'scale-125 object-center'
                            }`}
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-[#111111]/90 via-[#111111]/25 to-transparent"
                          />
                          <div className="absolute bottom-3 left-3 right-3 text-[#FAF9F6]">
                            <p className="text-[11px] font-semibold tracking-wide text-[#FF5A1F] mb-0.5">
                              Detail &amp; Fabric Spec
                            </p>
                            <p className="text-xs font-medium leading-snug">{product.fabricSpec}</p>
                            <p className="text-[11px] text-[#FAF9F6]/75 mt-0.5 line-clamp-1">
                              {product.stitchDetail}
                            </p>
                          </div>
                        </div>
                      </>
                    )}

                    {/* Maximum 1 subtle tag on top-left */}
                    {product.tag && (
                      <span
                        className={`absolute top-2.5 left-2.5 px-2 py-0.5 text-[11px] font-semibold rounded-sm tracking-tight ${
                          product.tag === 'Hot Selling'
                            ? 'bg-[#111111] text-[#FAF9F6]'
                            : 'bg-[#FAF9F6]/95 text-[#111111] border border-[#1A1A1A]/15'
                        }`}
                      >
                        {product.tag}
                      </span>
                    )}

                    {/* Quick View & Touch Detail Toggle */}
                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setDetailToggle((prev) => ({
                            ...prev,
                            [product.id]: !prev[product.id],
                          }))
                        }
                        aria-label={`Toggle detail view for ${product.name}`}
                        title="Toggle fabric detail view"
                        className="lg:hidden w-7 h-7 rounded-md bg-[#FAF9F6]/90 text-[#111111] flex items-center justify-center border border-[#1A1A1A]/10"
                      >
                        <Layers className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenQuickView(product)}
                        aria-label={`Quick view ${product.name}`}
                        title="Quick view & size guide"
                        className="w-7 h-7 rounded-md bg-[#FAF9F6]/90 text-[#111111] hover:bg-[#111111] hover:text-[#FAF9F6] flex items-center justify-center border border-[#1A1A1A]/10 transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Card Body — Identical Field Order Across All Cards */}
                  <div className="p-3 sm:p-4 flex flex-col flex-1 justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-medium text-[#1A1A1A]/55 truncate">
                        {product.categoryLabel} · {product.colorName}
                      </p>
                      <button
                        type="button"
                        onClick={() => onOpenQuickView(product)}
                        className="text-left mt-0.5 block w-full cursor-pointer"
                      >
                        <h3 className="text-sm sm:text-base font-semibold text-[#111111] hover:underline underline-offset-2 line-clamp-1">
                          {product.name}
                        </h3>
                      </button>
                      <p className="mt-1 text-sm sm:text-[15px] font-bold text-[#111111] tabular-nums">
                        {formatPkr(product.pricePkr)}
                      </p>
                    </div>

                    {/* Instant Size Pills + One-Click Quick Add */}
                    <div className="space-y-2.5 pt-2 border-t border-[#1A1A1A]/10">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] text-[#1A1A1A]/60 shrink-0">Size:</span>
                        <div className="flex items-center gap-1 flex-wrap justify-end">
                          {product.sizes.map((size) => {
                            const active = chosenSize === size;
                            return (
                              <button
                                key={size}
                                type="button"
                                onClick={() =>
                                  setSelectedSizes((prev) => ({ ...prev, [product.id]: size }))
                                }
                                aria-label={`Select size ${size} for ${product.name}`}
                                className={`min-w-[28px] h-7 px-1.5 text-[11px] font-semibold rounded transition-colors cursor-pointer tabular-nums ${
                                  active
                                    ? 'bg-[#111111] text-[#FAF9F6]'
                                    : 'bg-[#EFECE6] text-[#1A1A1A] hover:bg-[#E5E2DC]'
                                }`}
                              >
                                {size}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAdd(product)}
                        className="w-full py-2.5 px-3 bg-[#FF5A1F] hover:bg-[#e44d17] text-white text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {isAdded ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Added ({chosenSize})</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Quick Add</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
