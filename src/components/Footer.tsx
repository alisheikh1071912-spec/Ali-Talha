import { Lock, MapPin, MessageCircle, Navigation, PhoneCall } from 'lucide-react';
import { CategoryId, StoreSettings } from '../data/catalog';

interface FooterProps {
  storeSettings: StoreSettings;
  onSelectCategory: (cat: CategoryId) => void;
  onOpenAdmin: () => void;
  onOpenCallAgent: () => void;
}

export default function Footer({
  storeSettings,
  onSelectCategory,
  onOpenAdmin,
  onOpenCallAgent,
}: FooterProps) {
  const jumpToCategory = (cat: CategoryId) => {
    onSelectCategory(cat);
    document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#111111] text-[#FAF9F6] border-t border-white/10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 sm:py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-white/10">
          <div className="space-y-3">
            <span className="font-display text-3xl font-extrabold tracking-tight text-[#FAF9F6]">
              {storeSettings.brand}
            </span>
            <p className="text-xs text-[#FAF9F6]/70 leading-relaxed max-w-xs">
              Affordable everyday streetwear and smart-casual apparel based in {storeSettings.area}. Built for comfort, sharp fits, and fair PKR pricing.
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[#FAF9F6]">Categories</h3>
            <ul className="space-y-2 text-xs text-[#FAF9F6]/70">
              <li>
                <button
                  type="button"
                  onClick={() => jumpToCategory('cargos')}
                  className="hover:text-[#FAF9F6] transition-colors cursor-pointer"
                >
                  Baggy &amp; Cargo Pants
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => jumpToCategory('jeans-kittos')}
                  className="hover:text-[#FAF9F6] transition-colors cursor-pointer"
                >
                  Jeans &amp; Kittos
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => jumpToCategory('shirts-polos')}
                  className="hover:text-[#FAF9F6] transition-colors cursor-pointer"
                >
                  Formal &amp; Polo Shirts
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => jumpToCategory('jackets')}
                  className="hover:text-[#FAF9F6] transition-colors cursor-pointer"
                >
                  Jackets &amp; Outerwear
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[#FAF9F6]">{storeSettings.area} Flagship</h3>
            <p className="text-xs text-[#FAF9F6]/70 leading-relaxed flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#FF5A1F] shrink-0 mt-0.5" />
              <span>{storeSettings.address}</span>
            </p>
            <p className="text-xs text-[#FAF9F6]/70 tabular-nums">{storeSettings.hours}</p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-[#FAF9F6]">Direct Orders &amp; Store</h3>
            <div className="flex flex-col gap-2">
              <a
                href={`https://wa.me/${storeSettings.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#FF5A1F] hover:bg-[#e44d17] text-white text-xs font-semibold rounded-md transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Order via WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={onOpenCallAgent}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-[#FAF9F6] text-xs font-semibold rounded-md transition-colors cursor-pointer"
              >
                <PhoneCall className="w-3.5 h-3.5 text-[#FF5A1F]" />
                <span>Call Support &amp; Verify COD</span>
              </button>
              <a
                href={storeSettings.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-[#FAF9F6] text-xs font-semibold rounded-md transition-colors"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Visit Store</span>
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#FAF9F6]/55">
          <p>© {new Date().getFullYear()} {storeSettings.brand} Apparel · {storeSettings.area}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span>Nationwide Cash on Delivery · 7-Day Easy Size Exchange</span>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1 text-[#FAF9F6]/75 hover:text-[#FF5A1F] font-semibold transition-colors cursor-pointer"
            >
              <Lock className="w-3 h-3" />
              <span>Store Owner Admin</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
