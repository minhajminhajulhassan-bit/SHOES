import { motion } from 'motion/react';
import { Eye, Heart, ShoppingBag, Star } from 'lucide-react';
import type { Product } from '../types.ts';
import { ShoeImage } from './ShoeImage.tsx';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onQuickView: (product: Product) => void;
  onOpenDetail: (product: Product) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onQuickView,
  onOpenDetail,
}: ProductCardProps) {
  const discountPct =
    product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101018]/90 backdrop-blur-md transition-colors hover:border-violet-500/45"
    >
      {/* Image Container */}
      <div
        onClick={() => onOpenDetail(product)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#07070B] cursor-pointer"
      >
        <div className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-108">
          <ShoeImage src={product.images[0]} alt={product.name} />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101018] via-transparent to-transparent opacity-60" />

        {/* Subtle single corner text tag if discounted */}
        {discountPct > 0 && (
          <span className="font-mono-num absolute top-3 left-3 rounded-md bg-black/75 border border-pink-500/40 px-2 py-0.5 text-[11px] font-semibold text-pink-300 backdrop-blur-md">
            -{discountPct}%
          </span>
        )}

        {/* Quick Actions Top Right */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product.id);
            }}
            aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`flex h-9 w-9 items-center justify-center rounded-lg border backdrop-blur-md transition ${
              isWishlisted
                ? 'border-pink-500/60 bg-pink-500/20 text-pink-400'
                : 'border-white/10 bg-black/60 text-zinc-300 hover:border-pink-400/50 hover:text-white'
            }`}
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(product);
            }}
            aria-label={`Quick view ${product.name}`}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-black/60 text-zinc-300 backdrop-blur-md hover:border-blue-400/50 hover:text-white transition"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Product Body */}
      <div className="flex flex-1 flex-col p-5">
        {/* Clean Unboxed Metadata */}
        <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
          <span className="uppercase tracking-wider font-medium text-zinc-400 truncate">
            {product.brand}
          </span>
          <span className="flex items-center gap-1 text-zinc-300 shrink-0 font-mono-num">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            {product.rating.toFixed(1)}
            <span className="text-zinc-500">({product.reviewCount})</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          className="mt-1.5 text-left font-display text-base font-semibold text-white hover:text-violet-300 transition-colors line-clamp-1"
        >
          {product.name}
        </button>

        <p className="mt-0.5 text-xs text-zinc-500">
          {product.audience} · {product.category}
        </p>

        {/* Price + Add to Cart */}
        <div className="mt-auto pt-4 flex items-center justify-between gap-3 border-t border-white/[0.06]">
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-lg font-bold text-white">${product.price}</span>
            {product.originalPrice > product.price && (
              <span className="font-mono-num text-xs text-zinc-500 line-through">
                ${product.originalPrice}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onAddToCart(product)}
            disabled={product.stock === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-40 transition whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {product.stock === 0 ? 'Sold Out' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
