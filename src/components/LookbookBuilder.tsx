import { useState } from 'react';
import { Check, Layers, Plus, ShoppingBag } from 'lucide-react';
import { formatPkr, Product, StoreSettings } from '../data/catalog';

interface LookbookBuilderProps {
  products: Product[];
  storeSettings: StoreSettings;
  onAddBundle: (top: Product, topSize: string, bottom: Product, bottomSize: string) => void;
}

export default function LookbookBuilder({ products, storeSettings, onAddBundle }: LookbookBuilderProps) {
  const tops = products.filter((p) => p.slotType === 'top');
  const bottoms = products.filter((p) => p.slotType === 'bottom');

  const [selectedTopId, setSelectedTopId] = useState(tops[0]?.id ?? '');
  const [selectedBottomId, setSelectedBottomId] = useState(bottoms[0]?.id ?? '');
  const [topSize, setTopSize] = useState('M');
  const [bottomSize, setBottomSize] = useState('32');
  const [bundleAdded, setBundleAdded] = useState(false);

  const selectedTop = tops.find((p) => p.id === selectedTopId) ?? tops[0];
  const selectedBottom = bottoms.find((p) => p.id === selectedBottomId) ?? bottoms[0];

  if (!selectedTop || !selectedBottom) return null;

  const regularTotal = selectedTop.pricePkr + selectedBottom.pricePkr;
  const bundlePrice = regularTotal - storeSettings.bundleDiscountPkr;

  const handleAddCompleteFit = () => {
    onAddBundle(selectedTop, topSize, selectedBottom, bottomSize);
    setBundleAdded(true);
    window.setTimeout(() => setBundleAdded(false), 1600);
  };

  return (
    <section
      id="lookbook"
      aria-labelledby="lookbook-heading"
      className="py-12 sm:py-16 bg-[#EFECE6] border-t border-[#1A1A1A]/10"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium text-[#1A1A1A]/60 mb-1.5">
              Mix &amp; Match Lookbook · Save {formatPkr(storeSettings.bundleDiscountPkr)} on Any Top + Bottom Pair
            </p>
            <h2
              id="lookbook-heading"
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111111]"
            >
              Complete the Fit
            </h2>
          </div>

          <p className="text-xs sm:text-sm text-[#1A1A1A]/75 max-w-md">
            Pair any smart-casual shirt, knit polo, or jacket with our baggy cargos, jeans, or tailored kittos—bundle savings apply automatically in your bag.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left: Live Paired Outfit Preview */}
          <div className="lg:col-span-6 bg-[#FAF9F6] rounded-lg border border-[#1A1A1A]/10 p-4 sm:p-6 flex flex-col justify-between">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 items-center">
              <div className="space-y-2">
                <div className="relative aspect-[3/4] rounded-md overflow-hidden bg-[#EFECE6]">
                  <img
                    src={selectedTop.image}
                    alt={selectedTop.name}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${selectedTop.imageCropClass ?? 'object-top'}`}
                  />
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 text-[11px] font-semibold bg-[#111111]/85 text-[#FAF9F6] rounded-sm">
                    Top · {topSize}
                  </span>
                </div>
                <p className="text-xs font-semibold text-[#111111] truncate">{selectedTop.name}</p>
                <p className="text-xs text-[#1A1A1A]/65 tabular-nums">{formatPkr(selectedTop.pricePkr)}</p>
              </div>

              <div className="space-y-2">
                <div className="relative aspect-[3/4] rounded-md overflow-hidden bg-[#EFECE6]">
                  <img
                    src={selectedBottom.image}
                    alt={selectedBottom.name}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${selectedBottom.imageCropClass ?? 'object-center'}`}
                  />
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 text-[11px] font-semibold bg-[#111111]/85 text-[#FAF9F6] rounded-sm">
                    Bottom · {bottomSize}
                  </span>
                </div>
                <p className="text-xs font-semibold text-[#111111] truncate">{selectedBottom.name}</p>
                <p className="text-xs text-[#1A1A1A]/65 tabular-nums">{formatPkr(selectedBottom.pricePkr)}</p>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-[#1A1A1A]/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-[#1A1A1A]/60">
                  Bundle Total (Free Nationwide Delivery Unlocked on {storeSettings.freeDeliveryThreshold.toLocaleString('en-PK')}+ orders)
                </p>
                <div className="flex items-baseline gap-2.5 mt-0.5">
                  <span className="font-display text-2xl sm:text-3xl font-extrabold text-[#111111] tabular-nums">
                    {formatPkr(bundlePrice)}
                  </span>
                  <span className="text-xs text-[#1A1A1A]/50 line-through tabular-nums">
                    {formatPkr(regularTotal)}
                  </span>
                  <span className="text-xs font-semibold text-[#FF5A1F] tabular-nums">
                    Save {formatPkr(storeSettings.bundleDiscountPkr)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddCompleteFit}
                className="px-5 py-3 bg-[#FF5A1F] hover:bg-[#e44d17] text-white text-xs sm:text-sm font-semibold rounded-md inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {bundleAdded ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Fit Added to Bag</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add Complete Fit</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right: Interactive Top & Bottom Selector */}
          <div className="lg:col-span-6 bg-[#FAF9F6] rounded-lg border border-[#1A1A1A]/10 p-4 sm:p-6 flex flex-col justify-between gap-6">
            {/* Step 1: Choose Top / Layer */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-bold text-[#111111] inline-flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-[#1A1A1A]/60" />
                  <span>01. Select Shirt, Polo or Jacket</span>
                </h3>
                <div className="flex items-center gap-1">
                  {selectedTop.sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setTopSize(s)}
                      className={`min-w-[28px] h-7 px-2 text-[11px] font-semibold rounded cursor-pointer transition-colors ${
                        topSize === s
                          ? 'bg-[#111111] text-[#FAF9F6]'
                          : 'bg-[#EFECE6] text-[#1A1A1A] hover:bg-[#E5E2DC]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {tops.map((top) => {
                  const active = top.id === selectedTop.id;
                  return (
                    <button
                      key={top.id}
                      type="button"
                      onClick={() => setSelectedTopId(top.id)}
                      className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#111111] text-[#FAF9F6] border-[#111111]'
                          : 'bg-[#FAF9F6] text-[#111111] border-[#1A1A1A]/15 hover:border-[#111111]'
                      }`}
                    >
                      <p className="text-xs font-semibold line-clamp-1">{top.name}</p>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          active ? 'text-[#FAF9F6]/70' : 'text-[#1A1A1A]/60'
                        }`}
                      >
                        {top.colorName} · <span className="tabular-nums">{formatPkr(top.pricePkr)}</span>
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-3 text-[#1A1A1A]/35">
              <div className="h-px flex-1 bg-[#1A1A1A]/10" />
              <Plus className="w-4 h-4" />
              <div className="h-px flex-1 bg-[#1A1A1A]/10" />
            </div>

            {/* Step 2: Choose Bottom */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-bold text-[#111111] inline-flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-[#1A1A1A]/60" />
                  <span>02. Select Cargo, Baggy Jeans or Kitto</span>
                </h3>
                <div className="flex items-center gap-1">
                  {selectedBottom.sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setBottomSize(s)}
                      className={`min-w-[28px] h-7 px-2 text-[11px] font-semibold rounded cursor-pointer transition-colors tabular-nums ${
                        bottomSize === s
                          ? 'bg-[#111111] text-[#FAF9F6]'
                          : 'bg-[#EFECE6] text-[#1A1A1A] hover:bg-[#E5E2DC]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {bottoms.map((bottom) => {
                  const active = bottom.id === selectedBottom.id;
                  return (
                    <button
                      key={bottom.id}
                      type="button"
                      onClick={() => setSelectedBottomId(bottom.id)}
                      className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#111111] text-[#FAF9F6] border-[#111111]'
                          : 'bg-[#FAF9F6] text-[#111111] border-[#1A1A1A]/15 hover:border-[#111111]'
                      }`}
                    >
                      <p className="text-xs font-semibold line-clamp-1">{bottom.name}</p>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          active ? 'text-[#FAF9F6]/70' : 'text-[#1A1A1A]/60'
                        }`}
                      >
                        {bottom.colorName} · <span className="tabular-nums">{formatPkr(bottom.pricePkr)}</span>
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3.5 rounded-md bg-[#EFECE6] flex items-center justify-between gap-3 text-xs text-[#1A1A1A]/80">
              <span>Want to try both fits before paying?</span>
              <a
                href="#visit-store"
                className="font-semibold text-[#111111] hover:text-[#FF5A1F] underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                Try in {storeSettings.area}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
