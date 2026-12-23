import { useEffect, useState } from 'react';
import { ImagePlus, Plus, Save, Trash2 } from 'lucide-react';
import { api } from '../../api/client.ts';
import type { SiteContent } from '../../types.ts';

interface SiteContentEditorProps {
  initialContent: SiteContent | null;
  onSaved: (updated: SiteContent) => Promise<void>;
  onFeedback: (msg: string) => void;
}

export function SiteContentEditor({
  initialContent,
  onSaved,
  onFeedback,
}: SiteContentEditorProps) {
  const [form, setForm] = useState<SiteContent | null>(initialContent);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  useEffect(() => {
    if (initialContent) setForm(initialContent);
  }, [initialContent]);

  if (!form) {
    return <p className="text-sm text-zinc-400">Loading site content...</p>;
  }

  const updateField = <K extends keyof SiteContent>(key: K, value: SiteContent[K]) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    fieldKey: string,
    onDone: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(fieldKey);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await api.uploadAdminImage(String(reader.result));
        onDone(res.url);
        onFeedback('Image uploaded. Click Save All Site Content to publish.');
      } catch (err) {
        onFeedback(err instanceof Error ? err.message : 'Image upload failed');
      } finally {
        setUploadingField(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const res = await api.updateSiteContent(form);
      setForm(res.siteContent);
      await onSaved(res.siteContent);
      onFeedback('All storefront content updated live.');
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Failed to save site content');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none';
  const labelCls = 'block text-xs text-zinc-400 mb-1';

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-violet-500/30 bg-[#101018] p-5">
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            Storefront Content Editor
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Modify hero headlines, promo banner, About Us story, contact details, testimonials, gallery, and FAQs.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50 transition whitespace-nowrap"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save All Site Content'}
        </button>
      </div>

      {/* Hero & Promo Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-white/[0.08] bg-[#101018] p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-white">Hero Section</h3>
          <div>
            <label className={labelCls}>Eyebrow Label</label>
            <input
              type="text"
              value={form.heroEyebrow}
              onChange={(e) => updateField('heroEyebrow', e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Headline Prefix</label>
              <input
                type="text"
                value={form.heroTitlePrefix}
                onChange={(e) => updateField('heroTitlePrefix', e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Headline Neon Accent</label>
              <input
                type="text"
                value={form.heroTitleAccent}
                onChange={(e) => updateField('heroTitleAccent', e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Hero Subtitle</label>
            <textarea
              rows={3}
              value={form.heroSubtitle}
              onChange={(e) => updateField('heroSubtitle', e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#101018] p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-white">Discount Promo Banner</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Eyebrow</label>
              <input
                type="text"
                value={form.bannerEyebrow}
                onChange={(e) => updateField('bannerEyebrow', e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Featured Promo Code</label>
              <input
                type="text"
                value={form.bannerCode}
                onChange={(e) => updateField('bannerCode', e.target.value.toUpperCase())}
                className={`${inputCls} font-mono-num`}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Banner Headline</label>
            <input
              type="text"
              value={form.bannerTitle}
              onChange={(e) => updateField('bannerTitle', e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Banner Description</label>
            <textarea
              rows={3}
              value={form.bannerDescription}
              onChange={(e) => updateField('bannerDescription', e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {/* About Us & Contact / Footer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-white/[0.08] bg-[#101018] p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-white">About Us & Stats</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>About Eyebrow</label>
              <input
                type="text"
                value={form.aboutEyebrow}
                onChange={(e) => updateField('aboutEyebrow', e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>About Image URL</label>
              <input
                type="text"
                value={form.aboutImage}
                onChange={(e) => updateField('aboutImage', e.target.value)}
                className={`${inputCls} text-xs`}
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-white/[0.08]">
            <ImagePlus className="w-4 h-4 text-violet-400" />
            {uploadingField === 'aboutImage' ? 'Uploading...' : 'Upload About Image'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) =>
                handleImageUpload(e, 'aboutImage', (url) => updateField('aboutImage', url))
              }
              className="hidden"
            />
          </label>
          <div>
            <label className={labelCls}>About Headline</label>
            <input
              type="text"
              value={form.aboutTitle}
              onChange={(e) => updateField('aboutTitle', e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>About Description</label>
            <textarea
              rows={3}
              value={form.aboutDescription}
              onChange={(e) => updateField('aboutDescription', e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="space-y-2">
            <label className={labelCls}>Highlight Stats</label>
            {form.aboutStats.map((stat, idx) => (
              <div key={idx} className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={stat.value}
                  placeholder="48h"
                  onChange={(e) => {
                    const next = [...form.aboutStats];
                    next[idx] = { ...next[idx], value: e.target.value };
                    updateField('aboutStats', next);
                  }}
                  className={`${inputCls} font-mono-num`}
                />
                <input
                  type="text"
                  value={stat.label}
                  placeholder="Express Dispatch"
                  onChange={(e) => {
                    const next = [...form.aboutStats];
                    next[idx] = { ...next[idx], label: e.target.value };
                    updateField('aboutStats', next);
                  }}
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#101018] p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-white">Contact & Footer Info</h3>
          <div>
            <label className={labelCls}>Contact Email</label>
            <input
              type="email"
              value={form.contactEmail}
              onChange={(e) => updateField('contactEmail', e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Contact Phone</label>
              <input
                type="text"
                value={form.contactPhone}
                onChange={(e) => updateField('contactPhone', e.target.value)}
                className={`${inputCls} font-mono-num`}
              />
            </div>
            <div>
              <label className={labelCls}>Instagram Handle</label>
              <input
                type="text"
                value={form.instagramHandle}
                onChange={(e) => updateField('instagramHandle', e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Store Address</label>
            <input
              type="text"
              value={form.contactAddress}
              onChange={(e) => updateField('contactAddress', e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Brand Tagline</label>
            <input
              type="text"
              value={form.brandTagline}
              onChange={(e) => updateField('brandTagline', e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Footer Description</label>
            <textarea
              rows={3}
              value={form.footerTagline}
              onChange={(e) => updateField('footerTagline', e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {/* Testimonials */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#101018] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-white">Customer Testimonials</h3>
          <button
            type="button"
            onClick={() =>
              updateField('testimonials', [
                ...form.testimonials,
                {
                  id: `test-${Date.now()}`,
                  name: 'New Customer',
                  role: 'Verified Buyer',
                  quote: 'Amazing fit and quality!',
                  pair: 'Aether-X Phantom Neon',
                },
              ])
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-violet-400"
          >
            <Plus className="w-3.5 h-3.5" /> Add Testimonial
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {form.testimonials.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-xl border border-white/[0.08] bg-[#07070B] p-4 space-y-2.5"
            >
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-semibold text-violet-300">#{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    updateField(
                      'testimonials',
                      form.testimonials.filter((_, i) => i !== idx)
                    )
                  }
                  className="text-zinc-500 hover:text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={item.name}
                placeholder="Customer Name"
                onChange={(e) => {
                  const next = [...form.testimonials];
                  next[idx] = { ...next[idx], name: e.target.value };
                  updateField('testimonials', next);
                }}
                className={`${inputCls} text-xs py-2`}
              />
              <input
                type="text"
                value={item.role}
                placeholder="Role / City"
                onChange={(e) => {
                  const next = [...form.testimonials];
                  next[idx] = { ...next[idx], role: e.target.value };
                  updateField('testimonials', next);
                }}
                className={`${inputCls} text-xs py-2`}
              />
              <input
                type="text"
                value={item.pair}
                placeholder="Shoe Model"
                onChange={(e) => {
                  const next = [...form.testimonials];
                  next[idx] = { ...next[idx], pair: e.target.value };
                  updateField('testimonials', next);
                }}
                className={`${inputCls} text-xs py-2`}
              />
              <textarea
                rows={3}
                value={item.quote}
                placeholder="Quote"
                onChange={(e) => {
                  const next = [...form.testimonials];
                  next[idx] = { ...next[idx], quote: e.target.value };
                  updateField('testimonials', next);
                }}
                className={`${inputCls} text-xs py-2`}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Instagram Gallery */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#101018] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-white">Instagram Style Gallery</h3>
          <button
            type="button"
            onClick={() =>
              updateField('gallery', [
                ...form.gallery,
                {
                  id: `gal-${Date.now()}`,
                  image: '/src/assets/images/shoe_phantom_neon_1795699382972.jpg',
                  handle: '@stepzone.official',
                  caption: 'New arrival spotlight',
                },
              ])
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-pink-400"
          >
            <Plus className="w-3.5 h-3.5" /> Add Photo
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {form.gallery.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-xl border border-white/[0.08] bg-[#07070B] p-3.5 space-y-2"
            >
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-semibold text-pink-300">Tile #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    updateField(
                      'gallery',
                      form.gallery.filter((_, i) => i !== idx)
                    )
                  }
                  className="text-zinc-500 hover:text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={item.image}
                placeholder="Image URL"
                onChange={(e) => {
                  const next = [...form.gallery];
                  next[idx] = { ...next[idx], image: e.target.value };
                  updateField('gallery', next);
                }}
                className={`${inputCls} text-xs py-1.5`}
              />
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] text-violet-300 hover:text-white">
                <ImagePlus className="w-3.5 h-3.5" />
                {uploadingField === item.id ? 'Uploading...' : 'Upload'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) =>
                    handleImageUpload(e, item.id, (url) => {
                      const next = [...form.gallery];
                      next[idx] = { ...next[idx], image: url };
                      updateField('gallery', next);
                    })
                  }
                  className="hidden"
                />
              </label>
              <input
                type="text"
                value={item.handle}
                placeholder="@handle"
                onChange={(e) => {
                  const next = [...form.gallery];
                  next[idx] = { ...next[idx], handle: e.target.value };
                  updateField('gallery', next);
                }}
                className={`${inputCls} text-xs py-1.5`}
              />
              <input
                type="text"
                value={item.caption}
                placeholder="Caption"
                onChange={(e) => {
                  const next = [...form.gallery];
                  next[idx] = { ...next[idx], caption: e.target.value };
                  updateField('gallery', next);
                }}
                className={`${inputCls} text-xs py-1.5`}
              />
            </div>
          ))}
        </div>
      </div>

      {/* FAQs */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#101018] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-white">FAQs</h3>
          <button
            type="button"
            onClick={() =>
              updateField('faqs', [
                ...form.faqs,
                { id: `faq-${Date.now()}`, q: 'New Question?', a: 'Answer details here.' },
              ])
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-blue-400"
          >
            <Plus className="w-3.5 h-3.5" /> Add FAQ
          </button>
        </div>
        <div className="space-y-3">
          {form.faqs.map((faq, idx) => (
            <div
              key={faq.id}
              className="rounded-xl border border-white/[0.08] bg-[#07070B] p-4 space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={faq.q}
                  placeholder="Question"
                  onChange={(e) => {
                    const next = [...form.faqs];
                    next[idx] = { ...next[idx], q: e.target.value };
                    updateField('faqs', next);
                  }}
                  className={`${inputCls} text-sm py-2 font-semibold`}
                />
                <button
                  type="button"
                  onClick={() =>
                    updateField(
                      'faqs',
                      form.faqs.filter((_, i) => i !== idx)
                    )
                  }
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={2}
                value={faq.a}
                placeholder="Answer"
                onChange={(e) => {
                  const next = [...form.faqs];
                  next[idx] = { ...next[idx], a: e.target.value };
                  updateField('faqs', next);
                }}
                className={`${inputCls} text-xs py-2`}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-6 py-3 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50 transition"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save All Site Content'}
        </button>
      </div>
    </form>
  );
}
