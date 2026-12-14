import { RefreshCw, ShieldCheck, Star, Truck } from 'lucide-react';
import { CUSTOMER_REVIEWS, formatPkr, StoreSettings } from '../data/catalog';

interface TrustAndReviewsProps {
  storeSettings: StoreSettings;
}

export default function TrustAndReviews({ storeSettings }: TrustAndReviewsProps) {
  return (
    <section
      aria-labelledby="trust-reviews-heading"
      className="py-12 sm:py-16 bg-[#FAF9F6] border-t border-[#1A1A1A]/10"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-12">
        {/* Trust Guarantees Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          <div className="p-5 rounded-lg bg-[#EFECE6] border border-[#1A1A1A]/10 flex items-start gap-4">
            <div className="w-10 h-10 rounded-md bg-[#111111] text-[#FAF9F6] flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#111111]">
                Cash on Delivery Nationwide
              </h3>
              <p className="text-xs text-[#1A1A1A]/75 mt-1 leading-relaxed">
                Pay in cash at your doorstep anywhere in Pakistan. Free shipping on orders {formatPkr(storeSettings.freeDeliveryThreshold)} and above.
              </p>
            </div>
          </div>

          <div className="p-5 rounded-lg bg-[#EFECE6] border border-[#1A1A1A]/10 flex items-start gap-4">
            <div className="w-10 h-10 rounded-md bg-[#111111] text-[#FAF9F6] flex items-center justify-center shrink-0">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#111111]">
                7-Day Easy Size Exchange
              </h3>
              <p className="text-xs text-[#1A1A1A]/75 mt-1 leading-relaxed">
                Need a looser waist or shorter length? Swap sizes within 7 days via courier pickup or at our {storeSettings.area} counter.
              </p>
            </div>
          </div>

          <div className="p-5 rounded-lg bg-[#EFECE6] border border-[#1A1A1A]/10 flex items-start gap-4">
            <div className="w-10 h-10 rounded-md bg-[#111111] text-[#FAF9F6] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#111111]">
                Fair PKR 2,000+ Direct Pricing
              </h3>
              <p className="text-xs text-[#1A1A1A]/75 mt-1 leading-relaxed">
                Heavyweight twill, ring-spun denim, and structured pique knits cut in Karachi without retail middleman markups.
              </p>
            </div>
          </div>
        </div>

        {/* Customer Fit Reviews */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <p className="text-xs font-medium text-[#1A1A1A]/60 mb-1">
                Verified Karachi, Lahore &amp; Islamabad Orders
              </p>
              <h2
                id="trust-reviews-heading"
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111111]"
              >
                Real Fit Reviews
              </h2>
            </div>
            <p className="text-xs font-medium text-[#1A1A1A]/70 tabular-nums">
              4.9 / 5 Average Fit Rating across 1,400+ COD dispatches
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {CUSTOMER_REVIEWS.map((review) => (
              <article
                key={review.id}
                className="p-5 sm:p-6 rounded-lg bg-white border border-[#1A1A1A]/10 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5 text-[#FF5A1F]" aria-label="5 out of 5 stars">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <Star className="w-3.5 h-3.5 fill-current" />
                    </div>
                    <span className="text-[11px] font-medium text-[#1A1A1A]/60">
                      {review.fitVerdict}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-[#1A1A1A]/85 leading-relaxed">
                    &ldquo;{review.quote}&rdquo;
                  </p>
                </div>

                <div className="pt-3 border-t border-[#1A1A1A]/10">
                  <p className="text-xs font-bold text-[#111111]">
                    {review.name} · <span className="font-medium text-[#1A1A1A]/65">{review.location}</span>
                  </p>
                  <p className="text-[11px] text-[#1A1A1A]/60 mt-0.5">
                    Bought: {review.itemBought} ({review.sizeBought})
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
