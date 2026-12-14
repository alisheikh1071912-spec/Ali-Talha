import { useState } from 'react';
import { Check, MapPin, MessageCircle, Ruler, ShoppingBag, X } from 'lucide-react';
import { formatPkr, Product, StoreSettings } from '../data/catalog';

interface QuickViewModalProps {
  product: Product | null;
  storeSettings: StoreSettings;
  onClose: () => void;
  onAddToCart: (product: Product, size: string) => void;
}

export default function QuickViewModal({
  product,
  storeSettings,
  onClose,
  onAddToCart,
}: QuickViewModalProps) {
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [showDetailShot, setShowDetailShot] = useState(false);
  const [added, setAdded] = useState(false);

  if (!product) return null;

  const activeSize = selectedSize && product.sizes.includes(selectedSize)
    ? selectedSize
    : product.sizes[1] ?? product.sizes[0];

  const handleAdd = () => {
    onAddToCart(product, activeSize);
    setAdded(true);
    window.setTimeout(() => {
      setAdded(false);
      onClose();
    }, 650);
  };

  const whatsappText = encodeURIComponent(
    `Assalam-o-Alaikum ${storeSettings.brand}! I'd like to order ${product.name} (Size ${activeSize}) — ${formatPkr(
      product.pricePkr
    )} via Cash on Delivery.`
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-[#111111]/70 backdrop-blur-xs"
      />

      <div className="relative z-10 w-full max-w-3xl bg-[#FAF9F6] rounded-lg border border-[#1A1A1A]/15 overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2 max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product view"
          className="absolute top-3 right-3 z-20 w-8 h-8 rounded-md bg-[#FAF9F6]/90 text-[#111111] hover:bg-[#111111] hover:text-[#FAF9F6] flex items-center justify-center border border-[#1A1A1A]/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left Image + View Toggle */}
        <div className="relative aspect-[3/4] md:aspect-auto bg-[#EFECE6]">
          <img
            src={product.image}
            alt={product.name}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover transition-transform duration-300 ${
              showDetailShot
                ? product.detailZoomClass ?? 'scale-125 object-center'
                : product.imageCropClass ?? 'object-center'
            }`}
          />
          <div className="absolute bottom-3 left-3 flex items-center gap-1.5 bg-[#111111]/85 p-1 rounded-md">
            <button
              type="button"
              onClick={() => setShowDetailShot(false)}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                !showDetailShot ? 'bg-[#FAF9F6] text-[#111111]' : 'text-[#FAF9F6]/80'
              }`}
            >
              Front Fit
            </button>
            <button
              type="button"
              onClick={() => setShowDetailShot(true)}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                showDetailShot ? 'bg-[#FAF9F6] text-[#111111]' : 'text-[#FAF9F6]/80'
              }`}
            >
              Fabric Detail
            </button>
          </div>
        </div>

        {/* Right Purchase Module */}
        <div className="p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <p className="text-xs font-medium text-[#1A1A1A]/60">
              {product.categoryLabel} · {product.colorName}
            </p>
            <h3 className="font-display text-3xl font-bold text-[#111111] leading-tight">
              {product.name}
            </h3>
            <p className="text-xl font-bold text-[#111111] tabular-nums">
              {formatPkr(product.pricePkr)}
            </p>
            <p className="text-xs sm:text-sm text-[#1A1A1A]/80 leading-relaxed">
              {product.fitNote}
            </p>

            <div className="pt-3 border-t border-[#1A1A1A]/10 space-y-1.5 text-xs text-[#1A1A1A]/75">
              <p>
                <span className="font-semibold text-[#111111]">Fabric:</span> {product.fabricSpec}
              </p>
              <p>
                <span className="font-semibold text-[#111111]">Construction:</span> {product.stitchDetail}
              </p>
              <p>
                <span className="font-semibold text-[#111111]">Fit Note:</span> {product.modelSpec}
              </p>
            </div>

            {/* Size Selector */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#111111]">Select Size</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#1A1A1A]/60">
                  <Ruler className="w-3 h-3" />
                  Free alteration at {storeSettings.area} store
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {product.sizes.map((size) => {
                  const active = activeSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`py-2 text-xs font-semibold rounded-md border transition-colors cursor-pointer tabular-nums ${
                        active
                          ? 'bg-[#111111] text-[#FAF9F6] border-[#111111]'
                          : 'bg-[#EFECE6] text-[#111111] border-[#1A1A1A]/10 hover:border-[#111111]'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[#1A1A1A]/10">
            <button
              type="button"
              onClick={handleAdd}
              className="w-full py-3 bg-[#FF5A1F] hover:bg-[#e44d17] text-white text-xs sm:text-sm font-semibold rounded-md inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {added ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Added to Bag</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Cart · {formatPkr(product.pricePkr)}</span>
                </>
              )}
            </button>

            <a
              href={`https://wa.me/${storeSettings.whatsappNumber}?text=${whatsappText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 bg-[#111111] hover:bg-[#1A1A1A] text-[#FAF9F6] text-xs font-semibold rounded-md inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#FF5A1F]" />
              <span>Order via WhatsApp (COD)</span>
            </a>

            <p className="text-[11px] text-[#1A1A1A]/60 flex items-center justify-center gap-1.5 pt-1">
              <MapPin className="w-3 h-3" />
              <span>{product.inStockCount} units ready at {storeSettings.area} Flagship</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
