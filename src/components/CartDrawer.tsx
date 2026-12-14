import { FormEvent, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Minus,
  PhoneCall,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { formatPkr, Product, StoreSettings } from '../data/catalog';
import {
  createCallLogInFirestore,
  createOrderInFirestore,
  VerificationStatus,
} from '../lib/firebase';

export interface CartItem {
  product: Product;
  size: string;
  quantity: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  storeSettings: StoreSettings;
  onClose: () => void;
  onUpdateQty: (productId: string, size: string, delta: number) => void;
  onRemoveItem: (productId: string, size: string) => void;
  onClearCart: () => void;
  onOpenCallAgent: (orderCode: string) => void;
}

interface OrderConfirmation {
  orderId: string;
  customerName: string;
  city: string;
  totalPkr: number;
  itemCount: number;
  verificationStatus: VerificationStatus;
  verificationMessage: string;
}

export default function CartDrawer({
  isOpen,
  items,
  storeSettings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOpenCallAgent,
}: CartDrawerProps) {
  const [checkoutMode, setCheckoutMode] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Karachi');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.product.pricePkr * item.quantity, 0);
  const topQty = items
    .filter((i) => i.product.slotType === 'top')
    .reduce((sum, i) => sum + i.quantity, 0);
  const bottomQty = items
    .filter((i) => i.product.slotType === 'bottom')
    .reduce((sum, i) => sum + i.quantity, 0);

  const bundlePairs = Math.min(topQty, bottomQty);
  const bundleDiscount = bundlePairs * storeSettings.bundleDiscountPkr;
  const discountedSubtotal = Math.max(0, subtotal - bundleDiscount);
  const qualifiesFreeDelivery = discountedSubtotal >= storeSettings.freeDeliveryThreshold;
  const deliveryFee =
    items.length === 0 ? 0 : qualifiesFreeDelivery ? 0 : storeSettings.standardDeliveryFee;
  const grandTotal = discountedSubtotal + deliveryFee;
  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const remainingForFreeDelivery = Math.max(
    0,
    storeSettings.freeDeliveryThreshold - discountedSubtotal
  );

  const buildWhatsAppLink = () => {
    const lines = items.map(
      (i) =>
        `• ${i.quantity}x ${i.product.name} (Size: ${i.size}) — ${formatPkr(
          i.product.pricePkr * i.quantity
        )}`
    );
    const summary = [
      `Assalam-o-Alaikum ${storeSettings.brand} Store! I want to place a Cash on Delivery order:`,
      '',
      ...lines,
      bundleDiscount > 0 ? `Mix & Match Bundle Savings: -${formatPkr(bundleDiscount)}` : '',
      `Delivery: ${deliveryFee === 0 ? 'FREE' : formatPkr(deliveryFee)}`,
      `Total COD Payable: ${formatPkr(grandTotal)}`,
    ]
      .filter(Boolean)
      .join('\n');

    return `https://wa.me/${storeSettings.whatsappNumber}?text=${encodeURIComponent(summary)}`;
  };

  const handlePlaceCodOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !address.trim()) {
      setFormError('Please enter your full name, mobile number, and delivery address.');
      return;
    }
    setFormError('');
    setSubmitting(true);

    const orderNumber = `ALI-${Math.floor(1000 + Math.random() * 9000)}`;
    const itemSummaries = items.map(
      (i) => `${i.quantity}x ${i.product.name} (${i.size})`
    );

    let verificationStatus: VerificationStatus = 'unverified';
    let aiConfidence = 50;
    let verificationNotes = 'Pending dispatch verification.';
    let confirmationMessage = 'Your order has been logged for Cash on Delivery dispatch.';

    try {
      const verifyRes = await fetch('/api/agent/verify-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderCode: orderNumber,
          customerName: name.trim(),
          phone: phone.trim(),
          city,
          address: address.trim(),
          itemSummaries,
          totalPkr: grandTotal,
        }),
      });
      if (verifyRes.ok) {
        const verifyData = (await verifyRes.json()) as {
          verificationStatus?: VerificationStatus;
          confidence?: number;
          notes?: string;
          confirmationMessage?: string;
        };
        verificationStatus = verifyData.verificationStatus ?? 'ai_verified';
        aiConfidence = verifyData.confidence ?? 85;
        verificationNotes = verifyData.notes ?? 'Verified by COD agent.';
        confirmationMessage = verifyData.confirmationMessage ?? confirmationMessage;
      } else {
        const errBody = (await verifyRes.json().catch(() => ({}))) as { error?: string };
        verificationNotes = errBody.error
          ? `Verification service note: ${errBody.error}`
          : 'Queued for manual verification call.';
      }
    } catch {
      verificationNotes = 'Queued for manual verification call.';
    }

    try {
      await createOrderInFirestore({
        orderCode: orderNumber,
        customerName: name.trim(),
        phone: phone.trim(),
        city,
        address: address.trim(),
        itemSummaries,
        itemCount: totalCount,
        subtotalPkr: subtotal,
        bundleDiscountPkr: bundleDiscount,
        deliveryFeePkr: deliveryFee,
        totalPkr: grandTotal,
        verificationStatus,
        aiConfidence,
        verificationNotes,
      });

      await createCallLogInFirestore({
        orderCode: orderNumber,
        callerName: name.trim(),
        agentChannel: 'cod_verifier',
        outcome: verificationStatus === 'ai_verified' ? 'verified' : 'flagged',
        summary: `${city} COD Order (${formatPkr(grandTotal)}): ${verificationNotes}`.slice(0, 480),
      }).catch(() => undefined);

      setConfirmation({
        orderId: orderNumber,
        customerName: name.trim(),
        city,
        totalPkr: grandTotal,
        itemCount: totalCount,
        verificationStatus,
        verificationMessage: confirmationMessage,
      });
      onClearCart();
      setCheckoutMode(false);
    } catch (err: unknown) {
      setFormError(
        err instanceof Error
          ? `Could not save order: ${err.message}`
          : 'Could not save order to database. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseDrawer = () => {
    setConfirmation(null);
    setCheckoutMode(false);
    setFormError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag and COD Checkout"
    >
      <div
        onClick={handleCloseDrawer}
        aria-hidden="true"
        className="fixed inset-0 bg-[#111111]/60 backdrop-blur-xs"
      />

      <div className="relative z-10 w-full max-w-md bg-[#FAF9F6] text-[#1A1A1A] h-full flex flex-col border-l border-[#1A1A1A]/15 shadow-2xl">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-[#1A1A1A]/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#111111]" />
            <h2 className="font-display text-2xl font-bold text-[#111111]">
              Your Bag ({totalCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCloseDrawer}
            aria-label="Close shopping bag"
            className="p-1.5 rounded-md text-[#1A1A1A]/70 hover:text-[#111111] hover:bg-[#EFECE6] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Delivery Progress Strip */}
        {items.length > 0 && !confirmation && (
          <div className="px-5 py-2.5 bg-[#EFECE6] border-b border-[#1A1A1A]/10 flex items-center gap-2.5 text-xs">
            <Truck className="w-4 h-4 text-[#111111] shrink-0" />
            {qualifiesFreeDelivery ? (
              <p className="font-medium text-[#111111]">
                Free Cash on Delivery unlocked across Pakistan!
              </p>
            ) : (
              <p className="text-[#1A1A1A]/80">
                Add <span className="font-semibold tabular-nums">{formatPkr(remainingForFreeDelivery)}</span> more for FREE Nationwide COD.
              </p>
            )}
          </div>
        )}

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {confirmation ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#111111] text-[#FF5A1F] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#1A1A1A]/60">
                  Cash on Delivery Confirmed
                </p>
                <h3 className="font-display text-3xl font-bold text-[#111111] mt-1">
                  Order #{confirmation.orderId}
                </h3>
                <p className="text-sm text-[#1A1A1A]/80 mt-2 leading-relaxed">
                  Thank you, <span className="font-semibold">{confirmation.customerName}</span>. Your {confirmation.itemCount} item(s) are packed for dispatch to <span className="font-semibold">{confirmation.city}</span>.
                </p>
              </div>
              <div className="p-4 bg-[#EFECE6] rounded-lg border border-[#1A1A1A]/10 text-left text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#1A1A1A]/70">Payment Method</span>
                  <span className="font-semibold text-[#111111]">Cash on Delivery (COD)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#1A1A1A]/70">Estimated Arrival</span>
                  <span className="font-semibold text-[#111111]">
                    {confirmation.city === 'Karachi' ? 'Same / Next Day' : '2–3 Working Days'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#1A1A1A]/70">Verification Agent</span>
                  <span className="font-semibold text-[#111111] inline-flex items-center gap-1">
                    <Bot className="w-3.5 h-3.5 text-[#FF5A1F]" />
                    {confirmation.verificationStatus === 'ai_verified'
                      ? 'AI Verified for Dispatch'
                      : 'Needs Quick Call Confirm'}
                  </span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-[#1A1A1A]/10">
                  <span className="font-semibold text-[#111111]">Payable on Delivery</span>
                  <span className="font-bold text-[#111111] tabular-nums">
                    {formatPkr(confirmation.totalPkr)}
                  </span>
                </div>
              </div>
              <p className="text-xs text-[#1A1A1A]/75 leading-relaxed">
                {confirmation.verificationMessage}
              </p>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => onOpenCallAgent(confirmation.orderId)}
                  className="w-full py-2.5 bg-[#FF5A1F] hover:bg-[#e44d17] text-white text-xs font-semibold rounded-md inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Verify or Ask Support Agent</span>
                </button>
                <button
                  type="button"
                  onClick={handleCloseDrawer}
                  className="w-full py-3 bg-[#111111] text-[#FAF9F6] text-xs font-semibold rounded-md hover:bg-[#1A1A1A] cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <ShoppingBag className="w-10 h-10 text-[#1A1A1A]/30 mx-auto" />
              <div>
                <h3 className="font-display text-2xl font-bold text-[#111111]">
                  Your bag is empty
                </h3>
                <p className="text-xs text-[#1A1A1A]/65 mt-1 max-w-xs mx-auto">
                  Explore our flat PKR 2,000 cargos, baggy denim, tailored kittos, and smart-casual tops.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseDrawer}
                className="px-5 py-2.5 bg-[#111111] text-[#FAF9F6] text-xs font-semibold rounded-md cursor-pointer"
              >
                Browse Collection
              </button>
            </div>
          ) : checkoutMode ? (
            <form id="cod-checkout-form" onSubmit={handlePlaceCodOrder} className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-[#111111]">
                  Cash on Delivery Details
                </h3>
                <button
                  type="button"
                  onClick={() => setCheckoutMode(false)}
                  className="text-xs font-semibold text-[#1A1A1A]/70 hover:text-[#111111] underline underline-offset-4 cursor-pointer"
                >
                  Edit Bag
                </button>
              </div>

              {formError && (
                <p className="p-3 rounded-md bg-[#FF5A1F]/10 border border-[#FF5A1F]/30 text-xs font-medium text-[#111111]">
                  {formError}
                </p>
              )}

              <div>
                <label htmlFor="cod-name" className="block text-xs font-semibold text-[#111111] mb-1">
                  Full Name
                </label>
                <input
                  id="cod-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Saad Ahmed"
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#1A1A1A]/15 rounded-md focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div>
                <label htmlFor="cod-phone" className="block text-xs font-semibold text-[#111111] mb-1">
                  Mobile / WhatsApp Number
                </label>
                <input
                  id="cod-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0300-1234567"
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#1A1A1A]/15 rounded-md focus:outline-none focus:border-[#111111] tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="cod-city" className="block text-xs font-semibold text-[#111111] mb-1">
                  City
                </label>
                <select
                  id="cod-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#1A1A1A]/15 rounded-md focus:outline-none focus:border-[#111111]"
                >
                  <option value="Karachi">Karachi (Same/Next Day COD)</option>
                  <option value="Lahore">Lahore</option>
                  <option value="Islamabad">Islamabad</option>
                  <option value="Rawalpindi">Rawalpindi</option>
                  <option value="Faisalabad">Faisalabad</option>
                  <option value="Multan">Multan</option>
                  <option value="Hyderabad">Hyderabad</option>
                  <option value="Peshawar">Peshawar</option>
                </select>
              </div>

              <div>
                <label htmlFor="cod-address" className="block text-xs font-semibold text-[#111111] mb-1">
                  Complete Street Address
                </label>
                <textarea
                  id="cod-address"
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House / Flat #, Block, Sector or Landmark"
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#1A1A1A]/15 rounded-md focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div className="p-3 bg-[#EFECE6] rounded-md text-xs text-[#1A1A1A]/80">
                Payment Mode: <span className="font-semibold text-[#111111]">Cash on Delivery</span> · 7-Day Easy Size Exchange included.
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={`${item.product.id}-${item.size}`}
                  className="flex gap-3 p-3 bg-white rounded-lg border border-[#1A1A1A]/10"
                >
                  <div className="w-16 h-20 rounded overflow-hidden bg-[#EFECE6] shrink-0">
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${item.product.imageCropClass ?? 'object-center'}`}
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="text-xs font-semibold text-[#111111] truncate">
                          {item.product.name}
                        </h4>
                        <p className="text-[11px] text-[#1A1A1A]/60 mt-0.5">
                          Size: <span className="font-semibold text-[#111111]">{item.size}</span> · {item.product.colorName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.product.id, item.size)}
                        aria-label={`Remove ${item.product.name}`}
                        className="text-[#1A1A1A]/45 hover:text-[#111111] p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      <div className="inline-flex items-center border border-[#1A1A1A]/15 rounded-md">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.product.id, item.size, -1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 hover:bg-[#EFECE6] text-[#111111] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.product.id, item.size, 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 hover:bg-[#EFECE6] text-[#111111] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="text-xs font-bold text-[#111111] tabular-nums">
                        {formatPkr(item.product.pricePkr * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Drawer Footer Totals & Actions */}
        {items.length > 0 && !confirmation && (
          <div className="p-5 border-t border-[#1A1A1A]/10 bg-[#FAF9F6] space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#1A1A1A]/75">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium">{formatPkr(subtotal)}</span>
              </div>
              {bundleDiscount > 0 && (
                <div className="flex justify-between text-[#FF5A1F] font-semibold">
                  <span>Mix &amp; Match Bundle ({bundlePairs} pair)</span>
                  <span className="tabular-nums">-{formatPkr(bundleDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#1A1A1A]/75">
                <span>Nationwide COD Delivery</span>
                <span className="tabular-nums font-medium">
                  {deliveryFee === 0 ? 'FREE' : formatPkr(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#1A1A1A]/10 text-sm font-bold text-[#111111]">
                <span>Total Payable (COD)</span>
                <span className="tabular-nums">{formatPkr(grandTotal)}</span>
              </div>
            </div>

            {checkoutMode ? (
              <button
                type="submit"
                disabled={submitting}
                form="cod-checkout-form"
                className="w-full py-3 bg-[#FF5A1F] hover:bg-[#e44d17] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-md inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying &amp; Saving COD Order...</span>
                  </>
                ) : (
                  <span>Confirm COD Order · {formatPkr(grandTotal)}</span>
                )}
              </button>
            ) : (
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => setCheckoutMode(true)}
                  className="w-full py-3 bg-[#111111] hover:bg-[#1A1A1A] text-[#FAF9F6] text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer"
                >
                  Checkout with Cash on Delivery
                </button>
                <a
                  href={buildWhatsAppLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 bg-[#FF5A1F] hover:bg-[#e44d17] text-white text-xs font-semibold rounded-md inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Order via WhatsApp</span>
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
