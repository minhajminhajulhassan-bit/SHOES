import { useState } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import type { Product, SiteContent } from '../types.ts';
import { ProductCard } from './ProductCard.tsx';

interface FeaturedCollectionProps {
  products: Product[];
  siteContent?: SiteContent | null;
  wishlist: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onQuickView: (product: Product) => void;
  onOpenDetail: (product: Product) => void;
  onViewAllShop: () => void;
}

type CollectionTab = 'featured' | 'bestsellers' | 'new' | 'trending';

export function FeaturedCollection({
  products,
  siteContent,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onQuickView,
  onOpenDetail,
  onViewAllShop,
}: FeaturedCollectionProps) {
  const [tab, setTab] = useState<CollectionTab>('featured');
  const [copiedCode, setCopiedCode] = useState(false);
  const promoCode = siteContent?.bannerCode || 'NEON20';

  const filtered = products
    .filter((p) => {
      if (tab === 'featured') return p.isFeatured;
      if (tab === 'bestsellers') return p.isBestSeller;
      if (tab === 'new') return p.isNewArrival;
      return p.isTrending;
    })
    .slice(0, 6);

  const displayList = filtered.length > 0 ? filtered : products.slice(0, 6);

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(promoCode).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const tabs: { id: CollectionTab; label: string }[] = [
    { id: 'featured', label: 'Featured Drops' },
    { id: 'bestsellers', label: 'Best Sellers' },
    { id: 'new', label: 'New Arrivals' },
    { id: 'trending', label: 'Trending Sneakers' },
  ];

  return (
    <section className="py-16 sm:py-20 bg-[#08080D] border-y border-white/[0.06]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header + Tabbed Collection Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-pink-400">
              Curated Selection
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Signature Footwear Rotation
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#11111A] p-1.5">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                  tab === item.id
                    ? 'bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 text-white shadow-md'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayList.map((product) => (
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

        {/* Special Discount Banner */}
        <div className="mt-14 relative overflow-hidden rounded-3xl border border-violet-500/30 bg-gradient-to-r from-[#130E24] via-[#0F172A] to-[#230E22] p-6 sm:p-10">
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-pink-300">
                {siteContent?.bannerEyebrow || 'Limited Season Offer'}
              </p>
              <h3 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white">
                {siteContent?.bannerTitle || 'Unlock 20% Off Neon Collection Drops'}
              </h3>
              <p className="mt-2 text-sm text-zinc-300 leading-relaxed">
                {siteContent?.bannerDescription ||
                  'Apply promo code NEON20 at checkout plus complimentary express delivery on orders over $150.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-black/40 px-4 py-3 font-mono-num text-sm font-semibold text-white hover:border-pink-400 transition whitespace-nowrap"
              >
                {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-violet-300" />}
                {copiedCode ? `Copied ${promoCode}` : `Code: ${promoCode}`}
              </button>
              <button
                type="button"
                onClick={onViewAllShop}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 hover:bg-zinc-200 transition whitespace-nowrap"
              >
                Shop All Pairs
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
