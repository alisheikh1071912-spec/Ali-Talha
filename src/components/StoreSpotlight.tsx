import { useState } from 'react';
import { Clock, MapPin, Navigation, Scissors, ShieldCheck, Tag } from 'lucide-react';
import { ASSETS, StoreSettings } from '../data/catalog';

interface StoreSpotlightProps {
  storeSettings: StoreSettings;
}

export default function StoreSpotlight({ storeSettings }: StoreSpotlightProps) {
  const [showCounterPass, setShowCounterPass] = useState(false);

  return (
    <section
      id="visit-store"
      aria-labelledby="store-spotlight-heading"
      className="bg-[#111111] text-[#FAF9F6] border-t border-white/10"
    >
      <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left: Storefront & Interior Visual */}
        <div className="lg:col-span-6 relative min-h-[340px] sm:min-h-[440px] lg:min-h-full overflow-hidden bg-[#1A1A1A]">
          <img
            src={ASSETS.store}
            alt={`${storeSettings.brand} ${storeSettings.area} flagship store interior featuring matte-black racks with cargos, denim, chinos, and jackets`}
            referrerPolicy="no-referrer"
            className="w-full h-full lg:h-full object-cover object-[50%_78%]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/25 to-[#111111]/55"
          />
          <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#FF5A1F]">{storeSettings.area} Flagship</p>
              <p className="text-sm font-medium text-[#FAF9F6]">
                Full PKR 2,000+ Lineup Ready to Try On
              </p>
            </div>
            <span className="text-xs text-[#FAF9F6]/80 tabular-nums">
              {storeSettings.hours}
            </span>
          </div>
        </div>

        {/* Right: Store Details, Perks & Directions */}
        <div className="lg:col-span-6 p-6 sm:p-10 lg:p-14 flex flex-col justify-between gap-8">
          <div className="space-y-5">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#FAF9F6]/65 mb-2">
                {storeSettings.area} · Walk-In Experience
              </p>
              <h2
                id="store-spotlight-heading"
                className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#FAF9F6] leading-[0.98]"
                style={{ textWrap: 'balance' }}
              >
                Pull Up In Person.
              </h2>
            </div>

            <p className="text-sm sm:text-base text-[#FAF9F6]/80 leading-relaxed max-w-xl">
              Skip guessing your waist or drape online—drop by our North Nazimabad store to feel the fabric weight, compare baggy cargos side-by-side with tailored kittos, and walk out wearing your exact fit.
            </p>

            {/* Address & Opening Hours */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-lg bg-white/5 border border-white/10 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#FAF9F6]">
                  <MapPin className="w-4 h-4 text-[#FF5A1F] shrink-0" />
                  <span>Store Address</span>
                </div>
                <p className="text-xs text-[#FAF9F6]/75 leading-relaxed">
                  {storeSettings.address}
                </p>
              </div>

              <div className="p-4 rounded-lg bg-white/5 border border-white/10 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#FAF9F6]">
                  <Clock className="w-4 h-4 text-[#FF5A1F] shrink-0" />
                  <span>Daily Opening Hours</span>
                </div>
                <p className="text-xs text-[#FAF9F6]/75 leading-relaxed tabular-nums">
                  {storeSettings.hours}
                </p>
                <p className="text-[11px] text-[#FAF9F6]/55">
                  Walk-in alterations on the spot
                </p>
              </div>
            </div>

            {/* In-Store Perks */}
            <div className="p-4 sm:p-5 rounded-lg bg-white/5 border border-white/10 space-y-3">
              <p className="text-xs font-semibold text-[#FAF9F6]">
                Exclusive In-Store Perks
              </p>
              <p className="text-xs sm:text-sm text-[#FAF9F6]/85 leading-relaxed">
                Try before you buy, free instant length/waist alteration, and an extra 10% off when you show this website at the counter.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-white/10 text-xs text-[#FAF9F6]/75">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#FF5A1F] shrink-0" />
                  <span>Try before you buy</span>
                </div>
                <div className="flex items-center gap-2">
                  <Scissors className="w-4 h-4 text-[#FF5A1F] shrink-0" />
                  <span>Free instant alteration</span>
                </div>
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[#FF5A1F] shrink-0" />
                  <span>Extra 10% off at counter</span>
                </div>
              </div>
            </div>
          </div>

          {/* CTAs + Optional Counter Pass Reveal */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={storeSettings.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#FF5A1F] hover:bg-[#e44d17] text-white text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Navigation className="w-4 h-4" />
                <span>Get Google Maps Directions</span>
              </a>

              <button
                type="button"
                onClick={() => setShowCounterPass((v) => !v)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-white/10 hover:bg-white/15 text-[#FAF9F6] text-xs sm:text-sm font-semibold rounded-md border border-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Tag className="w-4 h-4 text-[#FF5A1F]" />
                <span>{showCounterPass ? 'Hide 10% Counter Pass' : 'Show 10% Counter Pass'}</span>
              </button>
            </div>

            {showCounterPass && (
              <div className="p-4 rounded-md bg-[#FAF9F6] text-[#111111] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold text-[#1A1A1A]/60">
                    Show this screen at the {storeSettings.area} counter
                  </p>
                  <p className="font-display text-2xl font-extrabold tracking-wide text-[#111111]">
                    CODE: {storeSettings.counterCode} · EXTRA 10% OFF
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#FF5A1F]">
                  Valid In-Store Daily
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
