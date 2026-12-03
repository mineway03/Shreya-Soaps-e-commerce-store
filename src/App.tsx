import { useCallback, useEffect, useState } from 'react';
import type { CartItem, OrderRecord, PromoRule, SoapCategory, SoapProduct } from './types';
import { Navbar, type ActiveView } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ProductCatalog } from './components/ProductCatalog';
import { AboutSection } from './components/AboutSection';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { OrderTrackingView } from './components/OrderTrackingView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { Footer } from './components/Footer';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('storefront');
  const [products, setProducts] = useState<SoapProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  const [selectedCategory, setSelectedCategory] = useState<'All' | SoapCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<SoapProduct | null>(null);

  const [cart, setCart] = useState<CartItem[]>([
    { productId: 'soap-tulsi-neem', quantity: 1 },
  ]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState<PromoRule | null>(null);

  const [trackingOrderId, setTrackingOrderId] = useState('');
  const [recentOrderIds, setRecentOrderIds] = useState<string[]>([]);

  const loadCatalog = useCallback(async () => {
    setLoadingProducts(true);
    setCatalogError('');
    try {
      const res = await fetch('/api/products');
      const data = await res.json();
      if (!res.ok) {
        setCatalogError(data.error || 'Could not load soap catalog.');
      } else if (Array.isArray(data.products)) {
        setProducts(data.products);
      }
    } catch {
      setCatalogError('Unable to reach Shreya Soaps store server.');
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const handleNavigate = (view: ActiveView, sectionId?: string) => {
    setActiveView(view);
    if (view === 'storefront' && sectionId) {
      requestAnimationFrame(() => {
        if (sectionId === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddToCart = (product: SoapProduct, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + quantity);
        return prev.map((item) =>
          item.productId === product.id ? { ...item, quantity: nextQty } : item
        );
      }
      return [...prev, { productId: product.id, quantity: Math.min(product.stock, quantity) }];
    });
  };

  const handleUpdateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, quantity } : item))
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const handleOrderPlaced = (order: OrderRecord) => {
    setCart([]);
    setAppliedPromo(null);
    setRecentOrderIds((prev) => [order.orderId, ...prev]);
    loadCatalog();
  };

  const handleTrackOrder = (orderId: string) => {
    setCheckoutOpen(false);
    setCartOpen(false);
    setTrackingOrderId(orderId);
    setActiveView('track');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const featuredProducts = products.filter((p) => p.featured);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#1F2421]">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'storefront' && (
          <>
            <HeroSection
              onShopNow={() => handleNavigate('storefront', 'shop')}
              onExploreBundles={() => {
                setSelectedCategory('Gift Bundles');
                handleNavigate('storefront', 'shop');
              }}
              featuredProducts={featuredProducts}
              onSelectProduct={(p) => setSelectedProduct(p)}
            />

            {loadingProducts ? (
              <div className="mx-auto max-w-7xl px-4 py-20 text-center text-sm text-[#5C635E]">
                Loading handcrafted botanical soaps...
              </div>
            ) : catalogError ? (
              <div className="mx-auto max-w-xl px-4 py-16 text-center">
                <p className="text-sm text-[#9B3B32]">{catalogError}</p>
                <button
                  type="button"
                  onClick={loadCatalog}
                  className="mt-4 h-10 rounded-lg bg-[#2D4F3E] px-5 text-xs font-semibold text-white cursor-pointer"
                >
                  Retry Loading Catalog
                </button>
              </div>
            ) : (
              <ProductCatalog
                products={products}
                selectedCategory={selectedCategory}
                onCategoryChange={setSelectedCategory}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onSelectProduct={(p) => setSelectedProduct(p)}
                onAddToCart={handleAddToCart}
              />
            )}

            <AboutSection />
          </>
        )}

        {activeView === 'track' && (
          <OrderTrackingView
            initialOrderId={trackingOrderId}
            recentOrderIds={recentOrderIds}
          />
        )}

        {activeView === 'admin' && (
          <AdminDashboardView
            products={products}
            onProductsChanged={(updated) => setProducts(updated)}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={(p, qty) => handleAddToCart(p, qty)}
          onProductUpdated={(updated) => {
            setSelectedProduct(updated);
            setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
          }}
        />
      )}

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        products={products}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        appliedPromo={appliedPromo}
        onApplyPromo={setAppliedPromo}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        cart={cart}
        products={products}
        appliedPromo={appliedPromo}
        onOrderPlaced={handleOrderPlaced}
        onTrackOrder={handleTrackOrder}
      />
    </div>
  );
}
