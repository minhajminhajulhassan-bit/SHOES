import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Filter, RotateCcw, Search, X } from 'lucide-react';
import type { Product } from '../types.ts';
import { ProductCard } from './ProductCard.tsx';

export interface ShopFilterState {
  search: string;
  category: string;
  audience: string;
  brand: string;
  maxPrice: number;
  size: number | null;
  color: string;
  onlyNew: boolean;
  sortBy: 'popularity' | 'latest' | 'price-asc' | 'price-desc';
}

interface ShopPageProps {
  products: Product[];
  wishlist: string[];
  initialFilter?: Partial<ShopFilterState>;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onQuickView: (product: Product) => void;
  onOpenDetail: (product: Product) => void;
}

const ITEMS_PER_PAGE = 6;
const UK_SIZES = [6, 7, 8, 9, 10, 11];

export function ShopPage({
  products,
  wishlist,
  initialFilter,
  onToggleWishlist,
  onAddToCart,
  onQuickView,
  onOpenDetail,
}: ShopPageProps) {
  const [filters, setFilters] = useState<ShopFilterState>({
    search: '',
    category: 'All',
    audience: 'All',
    brand: 'All',
    maxPrice: 350,
    size: null,
    color: 'All',
    onlyNew: false,
    sortBy: 'popularity',
    ...initialFilter,
  });

  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    if (initialFilter) {
      setFilters((prev) => ({
        ...prev,
        search: initialFilter.search ?? prev.search,
        category: initialFilter.category ?? 'All',
        audience: initialFilter.audience ?? 'All',
        brand: initialFilter.brand ?? 'All',
        onlyNew: initialFilter.onlyNew ?? false,
      }));
      setPage(1);
    }
  }, [initialFilter]);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(products.map((p) => p.category)))],
    [products]
  );

  const brands = useMemo(
    () => ['All', ...Array.from(new Set(products.map((p) => p.brand)))],
    [products]
  );

  const colorOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) {
      for (const c of p.colors) {
        if (!map.has(c.name)) map.set(c.name, c.hex);
      }
    }
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.brand} ${p.category} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.category !== 'All' && p.category !== filters.category) return false;
      if (filters.audience !== 'All' && p.audience !== filters.audience && p.audience !== 'Unisex') {
        return false;
      }
      if (filters.brand !== 'All' && p.brand !== filters.brand) return false;
      if (p.price > filters.maxPrice) return false;
      if (filters.size !== null && !p.sizes.includes(filters.size)) return false;
      if (filters.color !== 'All' && !p.colors.some((c) => c.name === filters.color)) return false;
      if (filters.onlyNew && !p.isNewArrival) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (filters.sortBy === 'price-asc') return a.price - b.price;
      if (filters.sortBy === 'price-desc') return b.price - a.price;
      if (filters.sortBy === 'latest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return b.popularity - a.popularity;
    });
  }, [products, filters]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginated = filteredProducts.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const resetFilters = () => {
    setFilters({
      search: '',
      category: 'All',
      audience: 'All',
      brand: 'All',
      maxPrice: 350,
      size: null,
      color: 'All',
      onlyNew: false,
      sortBy: 'popularity',
    });
    setPage(1);
  };

  const FilterPanel = (
    <div className="space-y-6 rounded-2xl border border-white/[0.08] bg-[#101018] p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-bold text-white">Filter Catalog</h2>
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1 text-xs font-medium text-violet-400 hover:text-violet-300"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      {/* Audience */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5">
          Department
        </label>
        <div className="flex flex-wrap gap-1.5">
          {['All', 'Men', 'Women', 'Kids', 'Unisex'].map((aud) => (
            <button
              key={aud}
              type="button"
              onClick={() => {
                setFilters((f) => ({ ...f, audience: aud }));
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                filters.audience === aud
                  ? 'bg-violet-600 text-white'
                  : 'bg-white/[0.04] text-zinc-400 hover:text-white'
              }`}
            >
              {aud}
            </button>
          ))}
        </div>
      </div>

      {/* Category */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5">
          Category
        </label>
        <select
          value={filters.category}
          onChange={(e) => {
            setFilters((f) => ({ ...f, category: e.target.value }));
            setPage(1);
          }}
          className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Brand */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5">
          Brand
        </label>
        <select
          value={filters.brand}
          onChange={(e) => {
            setFilters((f) => ({ ...f, brand: e.target.value }));
            setPage(1);
          }}
          className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
        >
          {brands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div>
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-semibold uppercase tracking-wider text-zinc-400">Max Price</span>
          <span className="font-mono-num font-semibold text-white">${filters.maxPrice}</span>
        </div>
        <input
          type="range"
          min={60}
          max={350}
          step={5}
          value={filters.maxPrice}
          onChange={(e) => {
            setFilters((f) => ({ ...f, maxPrice: Number(e.target.value) }));
            setPage(1);
          }}
          className="w-full accent-violet-500 cursor-pointer"
        />
      </div>

      {/* UK Size */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5">
          UK Size
        </label>
        <div className="grid grid-cols-3 gap-2">
          {UK_SIZES.map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => {
                setFilters((f) => ({ ...f, size: f.size === sz ? null : sz }));
                setPage(1);
              }}
              className={`font-mono-num rounded-lg border py-2 text-xs font-semibold transition ${
                filters.size === sz
                  ? 'border-blue-500 bg-blue-500/20 text-white'
                  : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white'
              }`}
            >
              UK {sz}
            </button>
          ))}
        </div>
      </div>

      {/* Color Filter */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5">
          Colorway
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setFilters((f) => ({ ...f, color: 'All' }));
              setPage(1);
            }}
            className={`rounded-lg px-2.5 py-1.5 text-xs border transition ${
              filters.color === 'All'
                ? 'border-violet-500 bg-violet-500/20 text-white'
                : 'border-white/10 text-zinc-400 hover:text-white'
            }`}
          >
            All
          </button>
          {colorOptions.map((c) => (
            <button
              key={c.name}
              type="button"
              title={c.name}
              onClick={() => {
                setFilters((f) => ({ ...f, color: f.color === c.name ? 'All' : c.name }));
                setPage(1);
              }}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs border transition ${
                filters.color === c.name
                  ? 'border-pink-500 bg-pink-500/20 text-white'
                  : 'border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              <span
                className="h-3 w-3 rounded-full border border-white/20"
                style={{ backgroundColor: c.hex }}
              />
              <span className="truncate max-w-[90px]">{c.name.split(' ')[0]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* New Arrivals Toggle */}
      <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-white/[0.06]">
        <span className="text-xs font-medium text-zinc-300">New Arrivals Only</span>
        <input
          type="checkbox"
          checked={filters.onlyNew}
          onChange={(e) => {
            setFilters((f) => ({ ...f, onlyNew: e.target.checked }));
            setPage(1);
          }}
          className="h-4 w-4 accent-pink-500 rounded"
        />
      </label>
    </div>
  );

  return (
    <section className="py-10 sm:py-14 min-h-[80vh] bg-[#07070B]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Shop Toolbar */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-violet-400">
              STEPZONE Storefront
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-white tracking-tight">
              Explore Footwear Collection
            </h1>
            <p className="mt-1 text-sm text-zinc-400 font-mono-num">
              Showing {filteredProducts.length} {filteredProducts.length === 1 ? 'pair' : 'pairs'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => {
                  setFilters((f) => ({ ...f, search: e.target.value }));
                  setPage(1);
                }}
                placeholder="Search shoes, brands..."
                className="w-full rounded-xl border border-white/10 bg-[#101018] pl-10 pr-8 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none"
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, search: '' }))}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Sort Select */}
            <select
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  sortBy: e.target.value as ShopFilterState['sortBy'],
                }))
              }
              aria-label="Sort products"
              className="rounded-xl border border-white/10 bg-[#101018] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="popularity">Sort: Popularity</option>
              <option value="latest">Sort: Latest Drops</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="lg:hidden inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#101018] px-4 py-2.5 text-sm font-medium text-white"
            >
              <Filter className="w-4 h-4 text-violet-400" />
              Filters
            </button>
          </div>
        </div>

        {/* Mobile Filter Drawer */}
        {mobileFiltersOpen && <div className="lg:hidden mb-6">{FilterPanel}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-24">{FilterPanel}</aside>

          {/* Product Grid + Pagination */}
          <div className="lg:col-span-9">
            {paginated.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#101018] p-12 text-center">
                <p className="font-display text-lg font-semibold text-white">
                  No footwear matches those filters
                </p>
                <p className="mt-2 text-sm text-zinc-400">
                  Try widening your price range, clearing size restrictions, or resetting filters.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {paginated.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      isWishlisted={wishlist.includes(product.id)}
                      onToggleWishlist={onToggleWishlist}
                      onAddToCart={onAddToCart}
                      onQuickView={onQuickView}
                      onOpenDetail={onOpenDetail}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-10 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#101018] text-zinc-300 hover:border-violet-500 disabled:opacity-40"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setPage(pageNum)}
                        className={`font-mono-num h-10 w-10 rounded-xl text-sm font-semibold transition ${
                          pageNum === safePage
                            ? 'bg-gradient-to-r from-violet-600 to-pink-600 text-white'
                            : 'border border-white/10 bg-[#101018] text-zinc-400 hover:text-white'
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#101018] text-zinc-300 hover:border-violet-500 disabled:opacity-40"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
