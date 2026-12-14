import { MessageCircle, PhoneCall } from 'lucide-react';
import { formatPkr, StoreSettings } from '../data/catalog';
import { CartItem } from './CartDrawer';

interface WhatsAppFloatProps {
  cartItems: CartItem[];
  storeSettings: StoreSettings;
  onOpenAgent: () => void;
}

export default function WhatsAppFloat({ cartItems, storeSettings, onOpenAgent }: WhatsAppFloatProps) {
  const buildHref = () => {
    if (cartItems.length === 0) {
      return `https://wa.me/${storeSettings.whatsappNumber}?text=${encodeURIComponent(
        `Assalam-o-Alaikum ${storeSettings.brand}! I want to inquire about your PKR 2,000 collection and ${storeSettings.area} store.`
      )}`;
    }
    const itemsText = cartItems
      .map(
        (i) =>
          `${i.quantity}x ${i.product.name} (${i.size}) - ${formatPkr(
            i.product.pricePkr * i.quantity
          )}`
      )
      .join(', ');
    return `https://wa.me/${storeSettings.whatsappNumber}?text=${encodeURIComponent(
      `Assalam-o-Alaikum ${storeSettings.brand}! I want to quick-order via WhatsApp (COD): ${itemsText}`
    )}`;
  };

  return (
    <div className="fixed bottom-4 right-4 z-30 flex items-center gap-2">
      <button
        type="button"
        onClick={onOpenAgent}
        aria-label={`Call ${storeSettings.brand} Support Agent`}
        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#111111] hover:bg-[#1A1A1A] text-[#FAF9F6] text-xs font-semibold rounded-md border border-white/15 shadow-lg transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap cursor-pointer"
      >
        <PhoneCall className="w-3.5 h-3.5 text-[#FF5A1F] shrink-0" />
        <span>Call Agent</span>
      </button>

      <a
        href={buildHref()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Order via WhatsApp"
        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-[#FF5A1F] hover:bg-[#e44d17] text-white text-xs font-semibold rounded-md shadow-lg transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap"
      >
        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">Order via WhatsApp</span>
        <span className="sm:hidden">WhatsApp</span>
      </a>
    </div>
  );
}
