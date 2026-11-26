import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import { api } from '../api/client.ts';
import type { Product, Review } from '../types.ts';
import { ProductCard } from './ProductCard.tsx';
import { ShoeImage } from './ShoeImage.tsx';

interface ProductDetailViewProps {
  product: Product;
  allProducts: Product[];
  wishlist: string[];
  onBack: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, size: number, color: string, qty: number) => void;
  onBuyNow: (product: Product, size: number, color: string, qty: number) => void;
  onSelectProduct: (product: Product) => void;
  onProductUpdated: (product: Product) => void;
}

export function ProductDetailView({
  product,
  allProducts,
  wishlist,
  onBack,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onSelectProduct,
  onProductUpdated,
}: ProductDetailViewProps) {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<number>(product.sizes[0] ?? 8);
  const [selectedColor, setSelectedColor] = useState<string>(
    product.colors[0]?.name ?? 'Standard'
  );
  const [quantity, setQuantity] = useState(1);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);

  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    setActiveImageIdx(0);
    setSelectedSize(product.sizes[0] ?? 8);
    setSelectedColor(product.colors[0]?.name ?? 'Standard');
    setQuantity(1);
    setLoadingReviews(true);
    api
      .getReviews(product.id)
      .then((res) => setReviews(res.reviews))
      .catch(() => setReviews([]))
      .finally(() => setLoadingReviews(false));
  }, [product]);

  const discountPct =
    product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const related = allProducts
    .filter((p) => p.id !== product.id && (p.category === product.category || p.audience === product.audience))
    .slice(0, 3);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    if (!reviewAuthor.trim() || !reviewComment.trim()) {
      setReviewError('Please enter your name and review comment.');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await api.addReview(product.id, {
        author: reviewAuthor.trim(),
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setReviews((prev) => [res.review, ...prev]);
      onProductUpdated(res.product);
      setReviewAuthor('');
      setReviewComment('');
      setReviewRating(5);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Unable to post review');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <section className="py-10 sm:py-14 bg-[#07070B]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Back Button */}
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Footwear
        </button>

        {/* Main 2-Column Contiguous PDP */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Sticky Gallery */}
          <div className="lg:col-span-7 space-y-4">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0D0D15]">
              <ShoeImage
                src={product.images[activeImageIdx] ?? product.images[0]}
                alt={product.name}
                className="w-full h-full object-cover"
              />
              {discountPct > 0 && (
                <span className="font-mono-num absolute top-4 left-4 rounded-lg bg-black/75 border border-pink-500/40 px-3 py-1 text-xs font-semibold text-pink-300 backdrop-blur-md">
                  Save {discountPct}%
                </span>
              )}
            </div>

            {product.images.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {product.images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`aspect-[4/3] overflow-hidden rounded-xl border transition ${
                      idx === activeImageIdx
                        ? 'border-violet-500 ring-2 ring-violet-500/30'
                        : 'border-white/10 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <ShoeImage src={img} alt={`${product.name} view ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Contiguous Purchase Module */}
          <div className="lg:col-span-5 rounded-3xl border border-white/[0.08] bg-[#101018] p-6 sm:p-8 space-y-6">
            <div>
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="uppercase tracking-widest font-semibold text-violet-400">
                  {product.brand}
                </span>
                <span>
                  {product.audience} · {product.category}
                </span>
              </div>
              <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {product.name}
              </h1>

              <div className="mt-3 flex items-center gap-4">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono-num text-3xl font-bold text-white">
                    ${product.price}
                  </span>
                  {product.originalPrice > product.price && (
                    <span className="font-mono-num text-base text-zinc-500 line-through">
                      ${product.originalPrice}
                    </span>
                  )}
                </div>
                <span className="flex items-center gap-1 text-sm text-zinc-300 font-mono-num">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  {product.rating.toFixed(1)} ({product.reviewCount} reviews)
                </span>
              </div>
            </div>

            <p className="text-sm text-zinc-300 leading-relaxed">{product.description}</p>

            {/* Specs */}
            <ul className="space-y-1.5 text-xs text-zinc-400">
              {product.specs.map((spec) => (
                <li key={spec} className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>{spec}</span>
                </li>
              ))}
            </ul>

            {/* Colors */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5">
                Colorway: <span className="text-white">{selectedColor}</span>
              </span>
              <div className="flex flex-wrap gap-2.5">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c.name)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                      selectedColor === c.name
                        ? 'border-violet-500 bg-violet-500/15 text-white'
                        : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-white/25"
                      style={{ backgroundColor: c.hex }}
                    />
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {/* UK Sizes */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Select UK Size
                </span>
                <span className="font-mono-num text-xs text-zinc-400">
                  {product.stock > 0 ? `${product.stock} pairs in stock` : 'Out of stock'}
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {product.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`font-mono-num rounded-xl border py-2.5 text-xs font-semibold transition ${
                      selectedSize === sz
                        ? 'border-pink-500 bg-gradient-to-r from-violet-600/30 to-pink-600/30 text-white'
                        : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/30'
                    }`}
                  >
                    UK {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity & CTA Buttons */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3">
                <div className="flex items-center rounded-xl border border-white/10 bg-[#07070B]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="p-3 text-zinc-400 hover:text-white"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="font-mono-num w-9 text-center text-sm font-semibold text-white">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(product.stock || 10, q + 1))}
                    aria-label="Increase quantity"
                    className="p-3 text-zinc-400 hover:text-white"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onAddToCart(product, selectedSize, selectedColor, quantity)}
                  disabled={product.stock === 0}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-violet-500/50 bg-violet-600/20 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-600/35 disabled:opacity-40 transition"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add to Cart
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  aria-label="Toggle wishlist"
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border transition ${
                    wishlist.includes(product.id)
                      ? 'border-pink-500 bg-pink-500/20 text-pink-400'
                      : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:text-white'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${wishlist.includes(product.id) ? 'fill-current' : ''}`} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onBuyNow(product, selectedSize, selectedColor, quantity)}
                disabled={product.stock === 0}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_25px_rgba(139,92,246,0.35)] hover:brightness-110 disabled:opacity-40 transition"
              >
                <Zap className="w-4 h-4" />
                Buy Now — Instant Checkout
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/[0.06] text-xs text-zinc-400">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Free express shipping $150+</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-violet-400 shrink-0" />
                <span>COD, JazzCash & Easypaisa</span>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Reviews Section */}
        <div className="mt-16 pt-12 border-t border-white/[0.06] grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl font-bold text-white">Customer Reviews</h2>
            <p className="mt-1 text-sm text-zinc-400">
              Verified feedback from runners, collectors, and everyday wearers.
            </p>

            <form
              onSubmit={handleSubmitReview}
              className="mt-6 rounded-2xl border border-white/[0.08] bg-[#101018] p-5 space-y-4"
            >
              <h3 className="font-display text-base font-semibold text-white">Write a Review</h3>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Your Name</label>
                <input
                  type="text"
                  value={reviewAuthor}
                  onChange={(e) => setReviewAuthor(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Rating</label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setReviewRating(num)}
                      className="p-1"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          num <= reviewRating ? 'text-amber-400 fill-amber-400' : 'text-zinc-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Review</label>
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share comfort, fit, and style impressions..."
                  className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
              {reviewError && <p className="text-xs text-rose-400">{reviewError}</p>}
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200 disabled:opacity-50 transition"
              >
                {submittingReview ? 'Posting...' : 'Post Review'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {loadingReviews ? (
              <p className="text-sm text-zinc-400">Loading reviews...</p>
            ) : reviews.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#101018] p-8 text-center">
                <p className="text-sm text-zinc-400">
                  No reviews yet for this model. Be the first to review it.
                </p>
              </div>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl border border-white/[0.08] bg-[#101018] p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-white">{rev.author}</p>
                      <p className="text-xs text-zinc-500">
                        Verified Buyer · {new Date(rev.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      ))}
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-zinc-300 leading-relaxed">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <div className="mt-16 pt-12 border-t border-white/[0.06]">
            <h2 className="font-display text-2xl font-bold text-white mb-6">Related Pairs</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {related.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  isWishlisted={wishlist.includes(item.id)}
                  onToggleWishlist={onToggleWishlist}
                  onAddToCart={(p) => onAddToCart(p, p.sizes[0] ?? 8, p.colors[0]?.name ?? 'Standard', 1)}
                  onQuickView={onSelectProduct}
                  onOpenDetail={onSelectProduct}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
