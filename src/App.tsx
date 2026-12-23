import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Heart, Search, ShoppingBag, X } from 'lucide-react';
import { api, setAuthToken } from './api/client.ts';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { CategoryShowcase } from './components/CategoryShowcase.tsx';
import { CheckoutView } from './components/CheckoutView.tsx';
import { EditorialSections } from './components/EditorialSections.tsx';
import { FeaturedCollection } from './components/FeaturedCollection.tsx';
import { Hero3DCarousel } from './components/Hero3DCarousel.tsx';
import { LoadingSplash } from './components/LoadingSplash.tsx';
import { Navbar } from './components/Navbar.tsx';
import { ProductDetailView } from './components/ProductDetailView.tsx';
import { QuickViewModal } from './components/QuickViewModal.tsx';
import { ShoeImage } from './components/ShoeImage.tsx';
import { ShopPage, type ShopFilterState } from './components/ShopPage.tsx';
import type {
  ActivePage,
  CartItem,
  CategoryItem,
  Order,
  Product,
  PublicUser,
  SiteContent,
} from './types.ts';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [activePage, setActivePage] = useState<ActivePage>('home');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [siteContent, setSiteContent] = useState<SiteContent | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const [shopFilter, setShopFilter] = useState<Partial<ShopFilterState> | undefined>(undefined);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [discountType, setDiscountType] = useState<'percent' | 'flat'>('percent');

  const [wishlist, setWishlist] = useState<string[]>([]);
  const [wishlistOpen, setWishlistOpen] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [user, setUser] = useState<PublicUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<'login' | 'signup' | 'admin'>('login');
  const [adminConfigured, setAdminConfigured] = useState(false);
  const [paymentIntegrations, setPaymentIntegrations] = useState({
    cod: true,
    jazzcashConfigured: false,
    easypaisaConfigured: false,
  });

  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const fetchCatalog = useCallback(async () => {
    try {
      const [prodRes, catRes, healthRes, contentRes] = await Promise.all([
        api.getProducts(),
        api.getCategories(),
        api.getHealth(),
        api.getSiteContent().catch(() => null),
      ]);
      setProducts(prodRes.products);
      setCategories(catRes.categories);
      if (contentRes) setSiteContent(contentRes.siteContent);
      setAdminConfigured(healthRes.adminConfigured);
      setPaymentIntegrations(healthRes.paymentIntegrations);
    } catch (err) {
      console.error('Failed to load catalog:', err);
    }
  }, []);

  useEffect(() => {
    fetchCatalog();
    const t = window.setTimeout(() => setShowSplash(false), 850);
    return () => window.clearTimeout(t);
  }, [fetchCatalog]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateHome = () => {
    setActivePage('home');
    scrollToTop();
  };

  const handleNavigateShop = (filter?: { audience?: string; category?: string; tag?: 'new'; search?: string }) => {
    setShopFilter({
      audience: filter?.audience ?? 'All',
      category: filter?.category ?? 'All',
      onlyNew: filter?.tag === 'new',
      search: filter?.search ?? '',
    });
    setActivePage('shop');
    scrollToTop();
  };

  const handleScrollToSection = (sectionId: string) => {
    if (activePage !== 'home') {
      setActivePage('home');
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleExploreCategory = (cat: CategoryItem) => {
    if (cat.filterType === 'audience') {
      handleNavigateShop({ audience: cat.filterValue });
    } else {
      handleNavigateShop({ category: cat.filterValue });
    }
  };

  const handleOpenProduct = (product: Product) => {
    setSelectedProduct(product);
    setActivePage('product');
    scrollToTop();
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      showToast(exists ? 'Removed from Wishlist' : 'Saved to Wishlist');
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const handleAddToCart = (
    product: Product,
    size = product.sizes[0] ?? 8,
    color = product.colors[0]?.name ?? 'Standard',
    quantity = 1
  ) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product.id && i.size === size && i.color === color
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          brand: product.brand,
          image: product.images[0],
          size,
          color,
          price: product.price,
          quantity,
        },
      ];
    });
    showToast(`Added ${product.name} (UK ${size}) to bag`);
  };

  const handleBuyNow = (product: Product, size: number, color: string, quantity: number) => {
    handleAddToCart(product, size, color, quantity);
    setCartOpen(false);
    setActivePage('checkout');
    scrollToTop();
  };

  const handleUpdateCartQty = (productId: string, size: number, color: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId === productId && item.size === size && item.color === color) {
            return { ...item, quantity: item.quantity + delta };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (productId: string, size: number, color: string) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.size === size && item.color === color)
      )
    );
  };

  const handleOrderSuccess = () => {
    setCart([]);
    setCouponCode('');
    setDiscountPercent(0);
    setDiscountType('percent');
    fetchCatalog();
  };

  const handleAuthenticated = (authedUser: PublicUser, goAdmin?: boolean) => {
    setUser(authedUser);
    if (authedUser.role === 'admin') {
      setAdminConfigured(true);
      if (goAdmin) {
        setActivePage('admin');
        scrollToTop();
      }
    } else {
      showToast(`Welcome, ${authedUser.name.split(' ')[0]}`);
    }
  };

  const handleOpenAdmin = () => {
    if (user?.role === 'admin') {
      setActivePage('admin');
      scrollToTop();
    } else {
      setAuthInitialTab('admin');
      setAuthModalOpen(true);
    }
  };

  const handleOpenOrders = async () => {
    try {
      const res = await api.getMyOrders();
      setMyOrders(res.orders);
      setActivePage('orders');
      scrollToTop();
    } catch {
      showToast('Sign in to view your orders');
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    if (activePage === 'admin' || activePage === 'orders') {
      setActivePage('home');
    }
    showToast('Signed out');
  };

  const totalCartItems = cart.reduce((sum, i) => sum + i.quantity, 0);
  const wishlistedProducts = products.filter((p) => wishlist.includes(p.id));
  const searchResults = searchQuery.trim()
    ? products
        .filter((p) =>
          `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(searchQuery.toLowerCase())
        )
        .slice(0, 6)
    : [];

  return (
    <div className="min-h-screen bg-[#07070B] text-zinc-100 flex flex-col">
      <LoadingSplash visible={showSplash} />

      <Navbar
        activePage={activePage}
        cartCount={totalCartItems}
        wishlistCount={wishlist.length}
        user={user}
        onNavigateHome={handleNavigateHome}
        onNavigateShop={handleNavigateShop}
        onScrollToSection={handleScrollToSection}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        onOpenAuth={() => {
          setAuthInitialTab('login');
          setAuthModalOpen(true);
        }}
        onOpenAdmin={handleOpenAdmin}
        onOpenOrders={handleOpenOrders}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          {activePage === 'home' && (
            <motion.div
              key="page-home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <Hero3DCarousel
                products={products}
                siteContent={siteContent}
                onSelectProduct={handleOpenProduct}
                onQuickAdd={(p) => handleAddToCart(p)}
                onExploreShop={() => handleNavigateShop()}
              />

              <CategoryShowcase
                categories={categories}
                onExploreCategory={handleExploreCategory}
              />

              <FeaturedCollection
                products={products}
                siteContent={siteContent}
                wishlist={wishlist}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={(p) => handleAddToCart(p)}
                onQuickView={(p) => setQuickViewProduct(p)}
                onOpenDetail={handleOpenProduct}
                onViewAllShop={() => handleNavigateShop()}
              />

              <EditorialSections
                siteContent={siteContent}
                onExploreShop={() => handleNavigateShop()}
                onOpenAdminPortal={handleOpenAdmin}
                onNavigateDepartment={(aud) => handleNavigateShop({ audience: aud })}
              />
            </motion.div>
          )}

          {activePage === 'shop' && (
            <motion.div
              key="page-shop"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <ShopPage
                products={products}
                wishlist={wishlist}
                initialFilter={shopFilter}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={(p) => handleAddToCart(p)}
                onQuickView={(p) => setQuickViewProduct(p)}
                onOpenDetail={handleOpenProduct}
              />
            </motion.div>
          )}

          {activePage === 'product' && selectedProduct && (
            <motion.div
              key={`page-product-${selectedProduct.id}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <ProductDetailView
                product={selectedProduct}
                allProducts={products}
                wishlist={wishlist}
                onBack={() => setActivePage('shop')}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
                onSelectProduct={handleOpenProduct}
                onProductUpdated={(updated) => {
                  setSelectedProduct(updated);
                  setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
                }}
              />
            </motion.div>
          )}

          {activePage === 'checkout' && (
            <motion.div
              key="page-checkout"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <CheckoutView
                items={cart}
                couponCode={couponCode}
                discountPercent={discountPercent}
                discountType={discountType}
                user={user}
                paymentIntegrations={paymentIntegrations}
                onBack={() => setActivePage('shop')}
                onOrderSuccess={handleOrderSuccess}
              />
            </motion.div>
          )}

          {activePage === 'admin' && user?.role === 'admin' && (
            <motion.div
              key="page-admin"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <AdminDashboard
                products={products}
                categories={categories}
                onBack={handleNavigateHome}
                onRefreshCatalog={fetchCatalog}
              />
            </motion.div>
          )}

          {activePage === 'orders' && (
            <motion.div
              key="page-orders"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="py-12 mx-auto max-w-4xl px-4 sm:px-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h1 className="font-display text-2xl font-bold text-white">Your Orders</h1>
                <button
                  type="button"
                  onClick={() => setActivePage('shop')}
                  className="text-sm text-violet-400 hover:text-violet-300"
                >
                  Continue Shopping
                </button>
              </div>
              {myOrders.length === 0 ? (
                <div className="rounded-2xl border border-white/[0.08] bg-[#101018] p-10 text-center text-sm text-zinc-400">
                  No orders found for {user?.email}. Place an order to track deliveries here.
                </div>
              ) : (
                <div className="space-y-4">
                  {myOrders.map((o) => (
                    <div
                      key={o.id}
                      className="rounded-2xl border border-white/[0.08] bg-[#101018] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <p className="font-mono-num text-sm font-bold text-white">{o.orderNumber}</p>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          {new Date(o.createdAt).toLocaleDateString()} · {o.paymentMethod} ({o.paymentStatus})
                        </p>
                        <p className="text-xs text-zinc-300 mt-1">
                          {o.items.map((i) => `${i.name} (UK ${i.size} × ${i.quantity})`).join(', ')}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="inline-block rounded-lg border border-violet-500/40 bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-200">
                          {o.status}
                        </span>
                        <p className="font-mono-num text-base font-bold text-white mt-1.5">
                          ${o.total.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        couponCode={couponCode}
        discountPercent={discountPercent}
        discountType={discountType}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onApplyCoupon={(code, value, type) => {
          setCouponCode(code);
          setDiscountPercent(value);
          setDiscountType(type);
        }}
        onCheckout={() => {
          setCartOpen(false);
          setActivePage('checkout');
          scrollToTop();
        }}
      />

      {/* Quick View Modal */}
      <QuickViewModal
        product={quickViewProduct}
        isWishlisted={quickViewProduct ? wishlist.includes(quickViewProduct.id) : false}
        onClose={() => setQuickViewProduct(null)}
        onToggleWishlist={handleToggleWishlist}
        onAddToCart={(p, size, color) => handleAddToCart(p, size, color, 1)}
        onViewDetails={handleOpenProduct}
      />

      {/* Auth Modal */}
      <AuthModal
        open={authModalOpen}
        initialTab={authInitialTab}
        adminConfigured={adminConfigured}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      {/* Search Overlay */}
      <AnimatePresence>
        {searchOpen && (
          <div className="fixed inset-0 z-[80] flex items-start justify-center pt-20 p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSearchOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="relative z-10 w-full max-w-xl rounded-2xl border border-white/15 bg-[#101018] p-5 shadow-2xl"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSearchOpen(false);
                  handleNavigateShop({ search: searchQuery });
                }}
                className="flex items-center gap-3 border-b border-white/[0.08] pb-3"
              >
                <Search className="w-5 h-5 text-violet-400 shrink-0" />
                <input
                  autoFocus
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search sneakers, running shoes, brands..."
                  className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="text-zinc-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </form>

              <div className="mt-4 space-y-2">
                {searchQuery.trim() === '' ? (
                  <p className="text-xs text-zinc-500 py-2">
                    Try searching &ldquo;Phantom&rdquo;, &ldquo;Running&rdquo;, or &ldquo;Velora&rdquo;...
                  </p>
                ) : searchResults.length === 0 ? (
                  <p className="text-xs text-zinc-400 py-3">No matching shoes found.</p>
                ) : (
                  searchResults.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        handleOpenProduct(p);
                      }}
                      className="w-full flex items-center gap-3 rounded-xl p-2 hover:bg-white/[0.05] text-left transition"
                    >
                      <div className="h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-[#07070B]">
                        <ShoeImage src={p.images[0]} alt={p.name} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{p.name}</p>
                        <p className="text-xs text-zinc-400">
                          {p.brand} · {p.category}
                        </p>
                      </div>
                      <span className="font-mono-num text-sm font-bold text-white">${p.price}</span>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Wishlist Modal */}
      <AnimatePresence>
        {wishlistOpen && (
          <div className="fixed inset-0 z-[80] flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setWishlistOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 32 }}
              className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#0B0B12] p-6"
            >
              <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                <div className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-pink-400" />
                  <h2 className="font-display text-lg font-bold text-white">Saved Wishlist</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setWishlistOpen(false)}
                  aria-label="Close wishlist"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-5 space-y-3">
                {wishlistedProducts.length === 0 ? (
                  <p className="text-sm text-zinc-400 text-center py-14">
                    Tap the heart icon on any shoe to save your favorite pairs here.
                  </p>
                ) : (
                  wishlistedProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#12121B] p-3"
                    >
                      <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-[#07070B]">
                        <ShoeImage src={p.images[0]} alt={p.name} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            setWishlistOpen(false);
                            handleOpenProduct(p);
                          }}
                          className="font-display text-sm font-semibold text-white truncate block text-left hover:text-violet-300"
                        >
                          {p.name}
                        </button>
                        <p className="font-mono-num text-xs text-zinc-300 mt-0.5">${p.price}</p>
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              handleAddToCart(p);
                              setWishlistOpen(false);
                              setCartOpen(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-violet-500"
                          >
                            <ShoppingBag className="w-3 h-3" />
                            Move to Bag
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleWishlist(p.id)}
                            className="text-[11px] text-zinc-400 hover:text-rose-400"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-5 right-5 z-[95] flex items-center gap-2 rounded-xl border border-violet-500/40 bg-[#12121D]/95 px-4 py-3 text-xs font-semibold text-white shadow-[0_0_25px_rgba(139,92,246,0.35)] backdrop-blur-md"
          >
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
