import { useState } from 'react';
import {
  Heart,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { ActivePage, PublicUser } from '../types.ts';

interface NavbarProps {
  activePage: ActivePage;
  cartCount: number;
  wishlistCount: number;
  user: PublicUser | null;
  onNavigateHome: () => void;
  onNavigateShop: (filter?: { audience?: string; category?: string; tag?: 'new' }) => void;
  onScrollToSection: (sectionId: string) => void;
  onOpenSearch: () => void;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
  onOpenAdmin: () => void;
  onOpenOrders: () => void;
  onLogout: () => void;
}

export function Navbar({
  activePage,
  cartCount,
  wishlistCount,
  user,
  onNavigateHome,
  onNavigateShop,
  onScrollToSection,
  onOpenSearch,
  onOpenWishlist,
  onOpenCart,
  onOpenAuth,
  onOpenAdmin,
  onOpenOrders,
  onLogout,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { label: string; action: () => void }[] = [
    { label: 'Home', action: onNavigateHome },
    { label: 'Shop', action: () => onNavigateShop() },
    { label: 'Men', action: () => onNavigateShop({ audience: 'Men' }) },
    { label: 'Women', action: () => onNavigateShop({ audience: 'Women' }) },
    { label: 'Kids', action: () => onNavigateShop({ audience: 'Kids' }) },
    { label: 'New Arrivals', action: () => onNavigateShop({ tag: 'new' }) },
    { label: 'About Us', action: () => onScrollToSection('about-section') },
    { label: 'Contact', action: () => onScrollToSection('contact-section') },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#07070B]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={onNavigateHome}
          className="font-display text-xl font-extrabold tracking-[0.14em] text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-md px-1"
        >
          STEP<span className="bg-gradient-to-r from-violet-400 via-blue-400 to-pink-400 bg-clip-text text-transparent">ZONE</span>
        </button>

        {/* Desktop Single-Line Navigation */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-6">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              className={`relative text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 hover:text-white ${
                item.label === 'Shop' && activePage === 'shop'
                  ? 'text-white'
                  : 'text-zinc-300'
              }`}
            >
              {item.label}
              <span
                className={`absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-violet-500 via-blue-500 to-pink-500 transition-opacity ${
                  (item.label === 'Home' && activePage === 'home') ||
                  (item.label === 'Shop' && activePage === 'shop')
                    ? 'opacity-100'
                    : 'opacity-0'
                }`}
              />
            </button>
          ))}
        </nav>

        {/* Action Cluster */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search shoes"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:border-violet-500/50 hover:text-white transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenWishlist}
            aria-label="Open wishlist"
            className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:border-pink-500/50 hover:text-white transition-colors"
          >
            <Heart className="w-4 h-4" />
            {wishlistCount > 0 && (
              <span className="font-mono-num absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-pink-500 px-1 text-[10px] font-semibold text-white">
                {wishlistCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Open shopping cart"
            className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:border-blue-500/50 hover:text-white transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            {cartCount > 0 && (
              <span className="font-mono-num absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-violet-500 px-1 text-[10px] font-semibold text-white">
                {cartCount}
              </span>
            )}
          </button>

          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              {user.role === 'admin' ? (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:brightness-110 transition"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Admin Panel
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onOpenOrders}
                    className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-zinc-200 hover:border-violet-400/50 hover:text-white whitespace-nowrap shrink-0 transition"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-violet-400" />
                    {user.name.split(' ')[0]}
                  </button>
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="flex items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-500/10 px-3 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/20 hover:text-white whitespace-nowrap shrink-0 transition"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Admin
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onLogout}
                className="rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-zinc-400 hover:text-white hover:border-white/25 whitespace-nowrap shrink-0 transition"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-500/10 px-3 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/20 hover:text-white whitespace-nowrap shrink-0 transition"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin
              </button>
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-3.5 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(139,92,246,0.35)] hover:brightness-110 transition whitespace-nowrap shrink-0"
              >
                Login
              </button>
            </div>
          )}

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="flex lg:hidden h-10 w-10 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-200"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-white/[0.08] bg-[#0B0B12] px-4 py-4 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  item.action();
                  setMobileOpen(false);
                }}
                className="flex items-center justify-start rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-200 bg-white/[0.03] hover:bg-white/[0.07]"
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="pt-2 border-t border-white/[0.06] flex flex-wrap gap-2">
            {user ? (
              <>
                {user.role === 'admin' ? (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAdmin();
                      setMobileOpen(false);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Admin Panel
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenOrders();
                        setMobileOpen(false);
                      }}
                      className="flex-1 rounded-lg border border-white/10 px-4 py-2.5 text-xs font-semibold text-white"
                    >
                      My Orders ({user.name.split(' ')[0]})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenAdmin();
                        setMobileOpen(false);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-500/10 px-4 py-2.5 text-xs font-semibold text-violet-200"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Admin
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    setMobileOpen(false);
                  }}
                  className="rounded-lg border border-white/10 px-4 py-2.5 text-xs font-medium text-zinc-300"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onOpenAdmin();
                    setMobileOpen(false);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-500/10 px-4 py-2.5 text-xs font-semibold text-violet-200"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Admin Panel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenAuth();
                    setMobileOpen(false);
                  }}
                  className="flex-1 rounded-lg bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-4 py-2.5 text-xs font-semibold text-white"
                >
                  Login / Sign Up
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
