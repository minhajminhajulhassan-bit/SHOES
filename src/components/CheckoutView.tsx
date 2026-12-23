import { useState } from 'react';
import { ArrowLeft, CheckCircle2, CreditCard, Lock, Smartphone, Truck } from 'lucide-react';
import { api } from '../api/client.ts';
import type { CartItem, Order, PaymentMethod, PublicUser } from '../types.ts';
import { ShoeImage } from './ShoeImage.tsx';

interface CheckoutViewProps {
  items: CartItem[];
  couponCode: string;
  discountPercent: number;
  discountType?: 'percent' | 'flat';
  user: PublicUser | null;
  paymentIntegrations: { cod: boolean; jazzcashConfigured: boolean; easypaisaConfigured: boolean };
  onBack: () => void;
  onOrderSuccess: (order: Order) => void;
}

export function CheckoutView({
  items,
  couponCode,
  discountPercent,
  discountType = 'percent',
  user,
  paymentIntegrations,
  onBack,
  onOrderSuccess,
}: CheckoutViewProps) {
  const [customerName, setCustomerName] = useState(user?.name ?? '');
  const [customerEmail, setCustomerEmail] = useState(user?.email ?? '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone ?? '');
  const [shippingAddress, setShippingAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [walletNumber, setWalletNumber] = useState('');
  const [paymentVerificationCode, setPaymentVerificationCode] = useState('');
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `ord-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountAmount =
    discountType === 'flat'
      ? Number(Math.min(subtotal, discountPercent).toFixed(2))
      : Number(((subtotal * discountPercent) / 100).toFixed(2));
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const shipping = afterDiscount >= 150 || afterDiscount === 0 ? 0 : 12;
  const total = Number((afterDiscount + shipping).toFixed(2));

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.createOrder({
        idempotencyKey,
        customerName,
        customerEmail,
        customerPhone,
        shippingAddress,
        city,
        postalCode,
        paymentMethod,
        walletNumber: paymentMethod === 'COD' ? undefined : walletNumber,
        paymentVerificationCode:
          paymentMethod === 'COD' ? undefined : paymentVerificationCode,
        couponCode: couponCode || undefined,
        items: items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          size: i.size,
          color: i.color,
        })),
      });
      setConfirmedOrder(res.order);
      onOrderSuccess(res.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <section className="py-16 bg-[#07070B] min-h-[75vh]">
        <div className="mx-auto max-w-2xl px-4">
          <div className="rounded-3xl border border-emerald-500/30 bg-[#101018] p-8 sm:p-10 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
              Order Confirmed
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold text-white">
              Order {confirmedOrder.orderNumber}
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              Thank you, {confirmedOrder.customerName}. Your pair is being prepared for dispatch to{' '}
              {confirmedOrder.city}.
            </p>

            <div className="mt-8 rounded-2xl border border-white/[0.08] bg-[#07070B] p-5 text-left space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-400">Payment Method</span>
                <span className="font-semibold text-white">
                  {confirmedOrder.paymentMethod}{' '}
                  {confirmedOrder.paymentReference ? `(${confirmedOrder.paymentReference})` : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Payment Status</span>
                <span className="font-semibold text-violet-300">{confirmedOrder.paymentStatus}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Shipping Address</span>
                <span className="text-right text-zinc-200 max-w-xs">
                  {confirmedOrder.shippingAddress}, {confirmedOrder.city} {confirmedOrder.postalCode}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-white/[0.08] text-base font-bold">
                <span className="text-white">Total Amount</span>
                <span className="font-mono-num text-white">${confirmedOrder.total.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onBack}
              className="mt-8 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-6 py-3 text-sm font-semibold text-white hover:brightness-110 transition"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-10 sm:py-14 bg-[#07070B] min-h-[80vh]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-white mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Storefront
        </button>

        <h1 className="font-display text-3xl font-bold text-white mb-8">Secure Checkout</h1>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Shipping & Payment */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-3xl border border-white/[0.08] bg-[#101018] p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-lg font-bold text-white">1. Shipping Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Full Name</label>
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Muhammad Bilal"
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Email Address</label>
                  <input
                    required
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Phone Number</label>
                  <input
                    required
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">City</label>
                  <input
                    required
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Lahore / Karachi / Islamabad"
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-zinc-400 mb-1.5">Street Address</label>
                  <input
                    required
                    type="text"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="House / Apartment, Street, Sector"
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Postal Code</label>
                  <input
                    required
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="54000"
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="rounded-3xl border border-white/[0.08] bg-[#101018] p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-lg font-bold text-white">2. Payment Method</h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: 'COD' as const,
                    title: 'Cash on Delivery',
                    sub: 'Pay courier on arrival',
                    icon: Truck,
                  },
                  {
                    id: 'JazzCash' as const,
                    title: 'JazzCash',
                    sub: paymentIntegrations.jazzcashConfigured
                      ? 'Merchant Gateway Active'
                      : 'Mobile Wallet Payment',
                    icon: Smartphone,
                  },
                  {
                    id: 'Easypaisa' as const,
                    title: 'Easypaisa',
                    sub: paymentIntegrations.easypaisaConfigured
                      ? 'Store Gateway Active'
                      : 'Mobile Wallet Payment',
                    icon: CreditCard,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`rounded-2xl border p-4 text-left transition ${
                        active
                          ? 'border-violet-500 bg-violet-500/15'
                          : 'border-white/10 bg-[#07070B] hover:border-white/25'
                      }`}
                    >
                      <Icon className={`w-5 h-5 mb-2 ${active ? 'text-violet-400' : 'text-zinc-400'}`} />
                      <p className="text-sm font-semibold text-white">{opt.title}</p>
                      <p className="mt-0.5 text-xs text-zinc-400">{opt.sub}</p>
                    </button>
                  );
                })}
              </div>

              {(paymentMethod === 'JazzCash' || paymentMethod === 'Easypaisa') && (
                <div className="rounded-2xl border border-blue-500/30 bg-blue-950/20 p-4 space-y-3">
                  <p className="text-xs text-blue-200">
                    Enter your registered {paymentMethod} mobile account number and transaction / OTP verification code to verify payment before order confirmation.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      type="tel"
                      value={walletNumber}
                      onChange={(e) => setWalletNumber(e.target.value)}
                      placeholder="03XX XXXXXXX"
                      className="w-full rounded-xl border border-white/15 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
                    />
                    <input
                      required
                      type="text"
                      value={paymentVerificationCode}
                      onChange={(e) => setPaymentVerificationCode(e.target.value)}
                      placeholder="Transaction Ref / 4+ digit PIN"
                      className="w-full rounded-xl border border-white/15 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Order Summary */}
          <div className="lg:col-span-5 rounded-3xl border border-white/[0.08] bg-[#101018] p-6 sm:p-8 space-y-5 sticky top-24">
            <h2 className="font-display text-lg font-bold text-white">Order Summary</h2>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {items.map((item) => (
                <div
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="flex items-center gap-3 text-sm"
                >
                  <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-[#07070B]">
                    <ShoeImage src={item.image} alt={item.name} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white truncate">{item.name}</p>
                    <p className="text-xs text-zinc-400">
                      UK {item.size} · {item.color} · Qty {item.quantity}
                    </p>
                  </div>
                  <span className="font-mono-num font-semibold text-white">
                    ${(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-4 border-t border-white/[0.08] text-sm">
              <div className="flex justify-between text-zinc-400">
                <span>Subtotal</span>
                <span className="font-mono-num text-white">${subtotal.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Promo ({couponCode})</span>
                  <span className="font-mono-num">-${discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-400">
                <span>Delivery</span>
                <span className="font-mono-num text-white">
                  {shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-white/[0.08] text-lg font-bold text-white">
                <span>Total</span>
                <span className="font-mono-num">${total.toFixed(2)}</span>
              </div>
            </div>

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <button
              type="submit"
              disabled={submitting || items.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(139,92,246,0.35)] hover:brightness-110 disabled:opacity-40 transition"
            >
              <Lock className="w-4 h-4" />
              {submitting ? 'Processing Order...' : `Confirm Order · $${total.toFixed(2)}`}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
