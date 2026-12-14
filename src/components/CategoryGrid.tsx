import { ArrowUpRight } from 'lucide-react';
import { CATEGORIES, CategoryId, formatPkr } from '../data/catalog';

interface CategoryGridProps {
  activeCategory: CategoryId;
  onSelectCategory: (id: CategoryId) => void;
}

export default function CategoryGrid({ activeCategory, onSelectCategory }: CategoryGridProps) {
  const handlePick = (id: Exclude<CategoryId, 'all'>) => {
    onSelectCategory(id);
    document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section aria-labelledby="categories-heading" className="py-12 sm:py-16 bg-[#FAF9F6]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium text-[#1A1A1A]/60 mb-1.5">
              Curated Wardrobe Staples · Men, Women &amp; Youth
            </p>
            <h2
              id="categories-heading"
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111111]"
            >
              Shop by Category
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              onSelectCategory('all');
              document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="text-xs font-semibold text-[#111111] hover:text-[#FF5A1F] underline underline-offset-4 self-start sm:self-auto transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            View All Drops
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {CATEGORIES.map((cat) => {
            const isSelected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handlePick(cat.id)}
                className={`group text-left rounded-lg overflow-hidden bg-[#EFECE6] border transition-all duration-200 hover:-translate-y-0.5 cursor-pointer ${
                  isSelected ? 'border-[#111111] ring-1 ring-[#111111]' : 'border-[#1A1A1A]/10 hover:border-[#1A1A1A]/30'
                }`}
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#E5E2DC]">
                  <img
                    src={cat.image}
                    alt={cat.title}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${cat.imageCropClass ?? 'object-center'} transition-transform duration-300 group-hover:scale-[1.03]`}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#111111]/80 via-[#111111]/15 to-transparent"
                  />
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 text-[#FAF9F6]">
                    <div>
                      <p className="text-[11px] text-[#FAF9F6]/80 mb-0.5 tabular-nums">
                        From {formatPkr(cat.startingPrice)}
                      </p>
                      <h3 className="font-display text-xl sm:text-2xl font-bold leading-tight">
                        {cat.title}
                      </h3>
                    </div>
                    <span className="w-8 h-8 rounded-md bg-[#FAF9F6]/90 text-[#111111] flex items-center justify-center shrink-0 group-hover:bg-[#FF5A1F] group-hover:text-white transition-colors">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>

                <div className="p-3.5 bg-[#FAF9F6]">
                  <p className="text-xs text-[#1A1A1A]/75 truncate">{cat.subtitle}</p>
                  <p className="text-[11px] font-medium text-[#1A1A1A]/50 mt-0.5">{cat.itemCountLabel}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
