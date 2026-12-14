import { ArrowDownRight, MapPin } from 'lucide-react';
import { ASSETS, StoreSettings } from '../data/catalog';

interface HeroProps {
  storeSettings: StoreSettings;
  onShopClick: () => void;
  onVisitStoreClick: () => void;
}

export default function Hero({ storeSettings, onShopClick, onVisitStoreClick }: HeroProps) {
  return (
    <section
      id="top"
      className="relative bg-[#111111] text-[#FAF9F6] overflow-hidden min-h-[78vh] lg:min-h-[84vh] flex items-end"
    >
      {/* Full-bleed campaign photography */}
      <div className="absolute inset-0">
        <img
          src={ASSETS.hero}
          alt={`Models wearing ${storeSettings.brand} oversized charcoal cargo pants, washed baggy jeans, and cropped utility jackets`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/60 to-[#111111]/25"
        />
        <div
          aria-hidden="true"
          className="hidden lg:block absolute inset-0 bg-gradient-to-r from-[#111111]/90 via-[#111111]/45 to-transparent"
        />
      </div>

      {/* Foreground Content */}
      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-8 py-12 sm:py-16 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs sm:text-sm font-medium tracking-wide text-[#FAF9F6]/80 mb-3">
            {storeSettings.area} · Everyday Streetwear &amp; Smart-Casual
          </p>

          <h1
            className="font-display font-extrabold tracking-tight text-[#FAF9F6] leading-[0.96] mb-5"
            style={{ fontSize: 'clamp(2.65rem, 5.4vw, 4.75rem)', textWrap: 'balance' }}
          >
            Sharp Fits. Street Vibes. Starting PKR 2,000.
          </h1>

          <p className="text-sm sm:text-base text-[#FAF9F6]/85 leading-relaxed max-w-xl mb-8">
            Baggy pants, bellow cargos, tailored kittos, vintage-wash denim, crisp formal shirts, knit polos, and heavy utility jackets—priced fairly for everyone with Cash on Delivery across Pakistan.
          </p>

          <div className="flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={onShopClick}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#FAF9F6] text-[#111111] text-sm font-semibold rounded-md hover:bg-[#EFECE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Shop Collection</span>
              <ArrowDownRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onVisitStoreClick}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#FF5A1F] text-white text-sm font-semibold rounded-md hover:bg-[#e44d17] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MapPin className="w-4 h-4" />
              <span>Pull Up to Our Store</span>
            </button>
          </div>

          <div className="mt-8 pt-5 border-t border-white/15 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#FAF9F6]/75">
            <span className="tabular-nums">Flat PKR 2,000 Core Lineup</span>
            <span aria-hidden="true">·</span>
            <span>Nationwide Cash on Delivery</span>
            <span aria-hidden="true">·</span>
            <span>Free Alteration In-Store</span>
          </div>
        </div>
      </div>
    </section>
  );
}
