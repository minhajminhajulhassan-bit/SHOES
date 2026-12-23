import { useState } from 'react';
import { Edit3, Mail, Plus, Star, Trash2 } from 'lucide-react';
import { api } from '../../api/client.ts';
import type {
  ContactSubmission,
  Coupon,
  NewsletterSubscriber,
  Product,
  Review,
} from '../../types.ts';

interface CouponsTabProps {
  coupons: Coupon[];
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string) => void;
}

export function CouponsTab({ coupons, onRefresh, onFeedback }: CouponsTabProps) {
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [type, setType] = useState<'percent' | 'flat'>('percent');
  const [value, setValue] = useState('15');
  const [label, setLabel] = useState('');
  const [active, setActive] = useState(true);

  const reset = () => {
    setEditingCode(null);
    setCode('');
    setType('percent');
    setValue('15');
    setLabel('');
    setActive(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCode) {
        await api.updateCoupon(editingCode, {
          type,
          value: Number(value),
          label,
          active,
        });
        onFeedback(`Coupon ${editingCode} updated.`);
      } else {
        await api.createCoupon({
          code: code.trim().toUpperCase(),
          type,
          value: Number(value),
          label: label.trim() || (type === 'percent' ? `${value}% Off` : `$${value} Off`),
          active,
        });
        onFeedback(`Coupon ${code.trim().toUpperCase()} created.`);
      }
      reset();
      await onRefresh();
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Failed to save coupon');
    }
  };

  const handleDelete = async (target: string) => {
    try {
      await api.deleteCoupon(target);
      onFeedback(`Coupon ${target} deleted.`);
      await onRefresh();
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Failed to delete coupon');
    }
  };

  const handleToggle = async (c: Coupon) => {
    try {
      await api.updateCoupon(c.code, { active: !c.active });
      await onRefresh();
      onFeedback(`Coupon ${c.code} ${!c.active ? 'activated' : 'disabled'}.`);
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Failed to update coupon');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-4 rounded-2xl border border-white/[0.08] bg-[#101018] p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">
            {editingCode ? `Edit ${editingCode}` : 'Add Promo Coupon'}
          </h2>
          {editingCode && (
            <button type="button" onClick={reset} className="text-xs text-zinc-400 hover:text-white">
              Cancel
            </button>
          )}
        </div>
        <div>
          <label className="block text-xs text-zinc-400 mb-1">Coupon Code</label>
          <input
            required
            disabled={Boolean(editingCode)}
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="VIP25"
            className="font-mono-num w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white disabled:opacity-60"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Discount Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as 'percent' | 'flat')}
              className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white"
            >
              <option value="percent">Percent (%)</option>
              <option value="flat">Flat Amount ($)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Value</label>
            <input
              required
              type="number"
              min={1}
              max={type === 'percent' ? 95 : 10000}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="font-mono-num w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs text-zinc-400 mb-1">Label</label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="25% Holiday Offer"
            className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="h-4 w-4 accent-violet-500 rounded"
          />
          Active at checkout
        </label>
        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-4 py-3 text-sm font-semibold text-white"
        >
          <Plus className="w-4 h-4" />
          {editingCode ? 'Save Coupon' : 'Create Coupon'}
        </button>
      </form>

      <div className="lg:col-span-8 space-y-3">
        {coupons.map((c) => (
          <div
            key={c.code}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#101018] p-4"
          >
            <div>
              <div className="flex items-center gap-3">
                <span className="font-mono-num text-base font-bold text-white">{c.code}</span>
                <span className="font-mono-num text-xs font-semibold text-violet-300">
                  {c.type === 'percent' ? `${c.value}% OFF` : `$${c.value} OFF`}
                </span>
                <button
                  type="button"
                  onClick={() => handleToggle(c)}
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-lg border ${
                    c.active
                      ? 'border-emerald-500/40 text-emerald-300 bg-emerald-500/10'
                      : 'border-zinc-700 text-zinc-400 bg-zinc-900'
                  }`}
                >
                  {c.active ? 'Active' : 'Paused'}
                </button>
              </div>
              <p className="text-xs text-zinc-400 mt-1">{c.label}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setEditingCode(c.code);
                  setCode(c.code);
                  setType(c.type);
                  setValue(String(c.value));
                  setLabel(c.label);
                  setActive(c.active);
                }}
                aria-label={`Edit ${c.code}`}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-300 hover:border-blue-400 hover:text-white"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(c.code)}
                aria-label={`Delete ${c.code}`}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:border-rose-500 hover:text-rose-400"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface ReviewsTabProps {
  reviews: Review[];
  products: Product[];
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string) => void;
}

export function ReviewsTab({ reviews, products, onRefresh, onFeedback }: ReviewsTabProps) {
  const [editing, setEditing] = useState<Review | null>(null);
  const productMap = new Map(products.map((p) => [p.id, p.name]));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await api.updateReview(editing.id, {
        author: editing.author,
        rating: editing.rating,
        comment: editing.comment,
        verified: editing.verified,
      });
      setEditing(null);
      await onRefresh();
      onFeedback('Review updated.');
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Failed to update review');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteReview(id);
      await onRefresh();
      onFeedback('Review deleted.');
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Failed to delete review');
    }
  };

  return (
    <div className="space-y-4">
      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-violet-500/40 bg-[#101018] p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-white">Edit Review</h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs text-zinc-400 hover:text-white"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={editing.author}
              onChange={(e) => setEditing({ ...editing, author: e.target.value })}
              className="rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2 text-sm text-white"
            />
            <select
              value={editing.rating}
              onChange={(e) => setEditing({ ...editing, rating: Number(e.target.value) })}
              className="rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2 text-sm text-white"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} Stars
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-2 text-xs text-zinc-200 px-2">
              <input
                type="checkbox"
                checked={editing.verified}
                onChange={(e) => setEditing({ ...editing, verified: e.target.checked })}
                className="h-4 w-4 accent-emerald-500"
              />
              Verified Purchase
            </label>
          </div>
          <textarea
            rows={2}
            value={editing.comment}
            onChange={(e) => setEditing({ ...editing, comment: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2 text-sm text-white"
          />
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Save Review Changes
          </button>
        </form>
      )}

      {reviews.length === 0 ? (
        <p className="text-sm text-zinc-400">No reviews yet.</p>
      ) : (
        reviews.map((rev) => (
          <div
            key={rev.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#101018] p-5"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="font-semibold text-white">{rev.author}</span>
                <span className="inline-flex items-center gap-1 text-amber-400 font-mono-num">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  {rev.rating}
                </span>
                <span className="text-violet-300">
                  {productMap.get(rev.productId) || rev.productId}
                </span>
              </div>
              <p className="text-sm text-zinc-300">{rev.comment}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setEditing(rev)}
                aria-label="Edit review"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-300 hover:border-blue-400 hover:text-white"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(rev.id)}
                aria-label="Delete review"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:border-rose-500 hover:text-rose-400"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

interface InboxTabProps {
  newsletter: NewsletterSubscriber[];
  contacts: ContactSubmission[];
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string) => void;
}

export function InboxTab({ newsletter, contacts, onRefresh, onFeedback }: InboxTabProps) {
  const handleDeleteSub = async (id: string) => {
    try {
      await api.deleteSubscriber(id);
      await onRefresh();
      onFeedback('Subscriber removed.');
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Failed to remove subscriber');
    }
  };

  const handleDeleteContact = async (id: string) => {
    try {
      await api.deleteContact(id);
      await onRefresh();
      onFeedback('Message deleted.');
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Failed to delete message');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#101018] p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-white">
          Contact Messages ({contacts.length})
        </h2>
        {contacts.length === 0 ? (
          <p className="text-sm text-zinc-400">No contact inquiries received yet.</p>
        ) : (
          <div className="space-y-3">
            {contacts.map((msg) => (
              <div
                key={msg.id}
                className="rounded-xl border border-white/[0.06] bg-[#07070B] p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-white">
                    {msg.subject}{' '}
                    <span className="text-xs font-normal text-zinc-400">
                      — {msg.name} ({msg.email})
                    </span>
                  </p>
                  <p className="text-xs text-zinc-300 leading-relaxed">{msg.message}</p>
                  <p className="text-[11px] text-zinc-500">
                    {new Date(msg.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteContact(msg.id)}
                  aria-label="Delete message"
                  className="text-zinc-500 hover:text-rose-400 shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#101018] p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
          <Mail className="w-4 h-4 text-violet-400" />
          Newsletter Subscribers ({newsletter.length})
        </h2>
        {newsletter.length === 0 ? (
          <p className="text-sm text-zinc-400">No newsletter signups yet.</p>
        ) : (
          <div className="space-y-2">
            {newsletter.map((sub) => (
              <div
                key={sub.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#07070B] px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="text-white font-medium">{sub.email}</p>
                  <p className="text-[11px] text-zinc-500">
                    {new Date(sub.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteSub(sub.id)}
                  aria-label={`Remove ${sub.email}`}
                  className="text-zinc-500 hover:text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
