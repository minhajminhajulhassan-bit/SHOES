import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Heart, ShoppingBag, Star, X } from 'lucide-react';
import type { Product } from '../types.ts';
import { ShoeImage } from './ShoeImage.tsx';

interface QuickViewModalProps {
  product: Product | null;
  isWishlisted: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, size: number, color: string) => void;
  onViewDetails: (product: Product) => void;
}

export function QuickViewModal({
  product,
  isWishlisted,
  onClose,
  onToggleWishlist,
  onAddToCart,
  onViewDetails,
}: QuickViewModalProps) {
  const [selectedSize, setSelectedSize] = useState<number>(8);
  const [selectedColor, setSelectedColor] = useState<string>('');

  if (!product) return null;

  const activeSize = product.sizes.includes(selectedSize)
    ? selectedSize
    : (product.sizes[0] ?? 8);
  const activeColor =
    selectedColor && product.colors.some((c) => c.name === selectedColor)
      ? selectedColor
      : (product.colors[0]?.name ?? 'Standard');

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          className="relative z-10 w-full max-w-3xl overflow-hidden rounded-3xl border border-white/15 bg-[#101018] shadow-2xl grid grid-cols-1 md:grid-cols-2"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick view"
            className="absolute top-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-black/70 text-zinc-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="aspect-[4/3] md:aspect-auto md:h-full bg-[#07070B]">
            <ShoeImage src={product.images[0]} alt={product.name} />
          </div>

          <div className="p-6 sm:p-7 flex flex-col justify-between space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">
                {product.brand} · {product.category}
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-white">{product.name}</h2>
              <div className="mt-2 flex items-center gap-3">
                <span className="font-mono-num text-2xl font-bold text-white">${product.price}</span>
                {product.originalPrice > product.price && (
                  <span className="font-mono-num text-sm text-zinc-500 line-through">
                    ${product.originalPrice}
                  </span>
                )}
                <span className="flex items-center gap-1 text-xs text-zinc-300 font-mono-num ml-auto">
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  {product.rating.toFixed(1)}
                </span>
              </div>
              <p className="mt-3 text-xs text-zinc-400 leading-relaxed line-clamp-3">
                {product.description}
              </p>

              {/* Sizes */}
              <div className="mt-4">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                  UK Size
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {product.sizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`font-mono-num rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                        activeSize === sz
                          ? 'border-violet-500 bg-violet-500/20 text-white'
                          : 'border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      UK {sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* Colors */}
              <div className="mt-4">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                  Colorway
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColor(c.name)}
                      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition ${
                        activeColor === c.name
                          ? 'border-pink-500 bg-pink-500/15 text-white'
                          : 'border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(product, activeSize, activeColor);
                    onClose();
                  }}
                  disabled={product.stock === 0}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-4 py-3 text-xs font-semibold text-white hover:brightness-110 transition"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add to Cart
                </button>
                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  aria-label="Toggle wishlist"
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border transition ${
                    isWishlisted
                      ? 'border-pink-500 bg-pink-500/20 text-pink-400'
                      : 'border-white/10 text-zinc-300 hover:text-white'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewDetails(product);
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-semibold text-zinc-200 hover:border-white/25 hover:text-white transition"
              >
                Full Specifications & Reviews
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
