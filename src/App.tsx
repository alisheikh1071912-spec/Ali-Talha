import { useEffect, useState } from 'react';
import AdminDashboardModal from './components/AdminDashboardModal';
import CartDrawer, { CartItem } from './components/CartDrawer';
import CategoryGrid from './components/CategoryGrid';
import CustomerAgentModal from './components/CustomerAgentModal';
import ErrorBoundary from './components/ErrorBoundary';
import Footer from './components/Footer';
import Hero from './components/Hero';
import LookbookBuilder from './components/LookbookBuilder';
import Navbar from './components/Navbar';
import ProductGrid from './components/ProductGrid';
import QuickViewModal from './components/QuickViewModal';
import StoreSpotlight from './components/StoreSpotlight';
import TrustAndReviews from './components/TrustAndReviews';
import WhatsAppFloat from './components/WhatsAppFloat';
import { CategoryId, Product, PRODUCTS, STORE_INFO, StoreSettings } from './data/catalog';
import { fetchFirestoreProducts, fetchStoreSettings } from './lib/firebase';

const CART_STORAGE_KEY = 'ali_karachi_bag_v1';

export default function App() {
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(STORE_INFO);
  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [agentOpen, setAgentOpen] = useState(false);
  const [agentOrderCode, setAgentOrderCode] = useState('');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved) as { id: string; size: string; quantity: number }[];
      return parsed
        .map((entry) => {
          const prod = PRODUCTS.find((p) => p.id === entry.id);
          if (!prod) return null;
          return { product: prod, size: entry.size, quantity: Math.max(1, entry.quantity) };
        })
        .filter((x): x is CartItem => x !== null);
    } catch {
      return [];
    }
  });

  const refreshCatalogFromFirestore = async () => {
    try {
      const cloudProducts = await fetchFirestoreProducts();
      if (cloudProducts.length > 0) {
        setProducts(cloudProducts);
      } else {
        setProducts(PRODUCTS);
      }
    } catch {
      // Keep starter catalog if Firestore is unreachable or empty
    }
  };

  const refreshStoreSettingsFromFirestore = async () => {
    try {
      const liveSettings = await fetchStoreSettings();
      setStoreSettings(liveSettings);
    } catch {
      // Keep default STORE_INFO fallback if Firestore is unreachable
    }
  };

  useEffect(() => {
    refreshCatalogFromFirestore();
    refreshStoreSettingsFromFirestore();
  }, []);

  useEffect(() => {
    try {
      const compact = cartItems.map((i) => ({
        id: i.product.id,
        size: i.size,
        quantity: i.quantity,
      }));
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  const addItemToCart = (product: Product, size: string, openDrawer = false) => {
    setCartItems((prev) => {
      const idx = prev.findIndex(
        (item) => item.product.id === product.id && item.size === size
      );
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { product, size, quantity: 1 }];
    });
    if (openDrawer) {
      setCartOpen(true);
    }
  };

  const handleAddBundle = (
    top: Product,
    topSize: string,
    bottom: Product,
    bottomSize: string
  ) => {
    addItemToCart(top, topSize, false);
    addItemToCart(bottom, bottomSize, true);
  };

  const handleUpdateQty = (productId: string, size: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId && item.size === size) {
            return { ...item, quantity: item.quantity + delta };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (productId: string, size: string) => {
    setCartItems((prev) =>
      prev.filter((item) => !(item.product.id === productId && item.size === size))
    );
  };

  const openAgentModal = (orderCode = '') => {
    setAgentOrderCode(orderCode);
    setAgentOpen(true);
  };

  const totalCartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1A1A1A]">
        <Navbar
          cartCount={totalCartCount}
          searchQuery={searchQuery}
          storeSettings={storeSettings}
          onSearchChange={setSearchQuery}
          onOpenCart={() => setCartOpen(true)}
          onSelectCategory={setActiveCategory}
        />

        <main className="flex-1">
          <Hero
            storeSettings={storeSettings}
            onShopClick={() =>
              document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' })
            }
            onVisitStoreClick={() =>
              document.getElementById('visit-store')?.scrollIntoView({ behavior: 'smooth' })
            }
          />

          <CategoryGrid
            activeCategory={activeCategory}
            onSelectCategory={setActiveCategory}
          />

          <ProductGrid
            products={products}
            activeCategory={activeCategory}
            searchQuery={searchQuery}
            onSelectCategory={setActiveCategory}
            onClearSearch={() => setSearchQuery('')}
            onQuickAdd={(product, size) => addItemToCart(product, size, false)}
            onOpenQuickView={(product) => setQuickViewProduct(product)}
          />

          <LookbookBuilder
            products={products}
            storeSettings={storeSettings}
            onAddBundle={handleAddBundle}
          />

          <StoreSpotlight storeSettings={storeSettings} />

          <TrustAndReviews storeSettings={storeSettings} />
        </main>

        <Footer
          storeSettings={storeSettings}
          onSelectCategory={setActiveCategory}
          onOpenAdmin={() => setAdminOpen(true)}
          onOpenCallAgent={() => openAgentModal('')}
        />

        <WhatsAppFloat
          cartItems={cartItems}
          storeSettings={storeSettings}
          onOpenAgent={() => openAgentModal('')}
        />

        <CartDrawer
          isOpen={cartOpen}
          items={cartItems}
          storeSettings={storeSettings}
          onClose={() => setCartOpen(false)}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onClearCart={() => setCartItems([])}
          onOpenCallAgent={(orderCode) => {
            setCartOpen(false);
            openAgentModal(orderCode);
          }}
        />

        <QuickViewModal
          product={quickViewProduct}
          storeSettings={storeSettings}
          onClose={() => setQuickViewProduct(null)}
          onAddToCart={(product, size) => addItemToCart(product, size, true)}
        />

        <CustomerAgentModal
          isOpen={agentOpen}
          storeSettings={storeSettings}
          initialOrderCode={agentOrderCode}
          onClose={() => setAgentOpen(false)}
        />

        <AdminDashboardModal
          isOpen={adminOpen}
          products={products}
          storeSettings={storeSettings}
          onClose={() => setAdminOpen(false)}
          onProductsChanged={refreshCatalogFromFirestore}
          onStoreSettingsChanged={refreshStoreSettingsFromFirestore}
        />
      </div>
    </ErrorBoundary>
  );
}
