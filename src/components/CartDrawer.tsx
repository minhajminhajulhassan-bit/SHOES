import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { api } from '../api/client.ts';
import type { CartItem } from '../types.ts';
import { ShoeImage } from './ShoeImage.tsx';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  couponCode: string;
  discountPercent: number;
  discountType?: 'percent' | 'flat';
  onClose: () => void;
  onUpdateQty: (productId: string, size: number, color: string, delta: number) => void;
  onRemoveItem: (productId: string, size: number, color: string) => void;
  onApplyCoupon: (code: string, value: number, type: 'percent' | 'flat') => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  couponCode,
  discountPercent,
  discountType = 'percent',
  onClose,
  onUpdateQty,
  onRemoveItem,
  onApplyCoupon,
  onCheckout,
}: CartDrawerProps) {
  const [promoInput, setPromoInput] = useState(couponCode);
  const [promoMsg, setPromoMsg] = useState('');
  const [promoErr, setPromoErr] = useState('');
  const [applying, setApplying] = useState(false);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountAmount =
    discountType === 'flat'
      ? Number(Math.min(subtotal, discountPercent).toFixed(2))
      : Number(((subtotal * discountPercent) / 100).toFixed(2));
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const shipping = afterDiscount >= 150 || afterDiscount === 0 ? 0 : 12;
  const total = Number((afterDiscount + shipping).toFixed(2));

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoErr('');
    setPromoMsg('');
    if (!promoInput.trim()) return;
    setApplying(true);
    try {
      const res = await api.validateCoupon(promoInput.trim());
      onApplyCoupon(res.code, res.value, res.type);
      setPromoMsg(`${res.code} applied (${res.label})`);
    } catch (err) {
      setPromoErr(err instanceof Error ? err.message : 'Invalid coupon');
      onApplyCoupon('', 0, 'percent');
    } finally {
      setApplying(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          {/* Drawer */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#0B0B12] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-5">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-violet-400" />
                <h2 className="font-display text-lg font-bold text-white">Your Shopping Bag</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close cart"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Items List */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {items.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <ShoppingBag className="w-10 h-10 text-zinc-600 mx-auto" />
                  <p className="font-display text-base font-semibold text-white">Your bag is empty</p>
                  <p className="text-sm text-zinc-400">
                    Explore our 3D flagship showcase or browse the catalog to add your pair.
                  </p>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={`${item.productId}-${item.size}-${item.color}`}
                    className="flex gap-4 rounded-2xl border border-white/[0.08] bg-[#12121B] p-3.5"
                  >
                    <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-[#07070B]">
                      <ShoeImage src={item.image} alt={item.name} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-display text-sm font-semibold text-white truncate">
                          {item.name}
                        </p>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.productId, item.size, item.color)}
                          aria-label={`Remove ${item.name}`}
                          className="text-zinc-500 hover:text-rose-400 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        UK {item.size} · {item.color}
                      </p>
                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center rounded-lg border border-white/10 bg-[#07070B]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, item.size, item.color, -1)}
                            aria-label="Decrease quantity"
                            className="p-1.5 text-zinc-400 hover:text-white"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono-num w-7 text-center text-xs font-semibold text-white">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, item.size, item.color, 1)}
                            aria-label="Increase quantity"
                            className="p-1.5 text-zinc-400 hover:text-white"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="font-mono-num text-sm font-bold text-white">
                          ${(item.price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Totals & Coupon */}
            {items.length > 0 && (
              <div className="border-t border-white/[0.08] bg-[#0D0D15] px-6 py-5 space-y-4">
                <form onSubmit={handleApplyPromo} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Promo code (NEON20 / STEP10)"
                      className="w-full rounded-xl border border-white/10 bg-[#07070B] pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={applying}
                    className="rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-semibold text-white hover:bg-white/15 transition"
                  >
                    Apply
                  </button>
                </form>
                {promoMsg && <p className="text-xs text-emerald-400">{promoMsg}</p>}
                {promoErr && <p className="text-xs text-rose-400">{promoErr}</p>}

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-zinc-400">
                    <span>Subtotal</span>
                    <span className="font-mono-num text-white">${subtotal.toFixed(2)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Discount ({couponCode})</span>
                      <span className="font-mono-num">-${discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-zinc-400">
                    <span>Express Shipping</span>
                    <span className="font-mono-num text-white">
                      {shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-white/[0.08] text-base font-bold text-white">
                    <span>Total</span>
                    <span className="font-mono-num">${total.toFixed(2)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onCheckout}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-5 py-3.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(139,92,246,0.35)] hover:brightness-110 transition"
                >
                  Proceed to Checkout
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
