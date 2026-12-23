import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  Instagram,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { api } from '../api/client.ts';
import type { SiteContent } from '../types.ts';
import { ShoeImage } from './ShoeImage.tsx';

interface EditorialSectionsProps {
  siteContent?: SiteContent | null;
  onExploreShop: () => void;
  onOpenAdminPortal: () => void;
  onNavigateDepartment: (audience: string) => void;
}

const TESTIMONIALS = [
  {
    name: 'Zainab Tariq',
    role: 'Half-Marathon Pacer · Lahore Track Club',
    quote:
      'Before switching to Carb-X 01, long tempo sessions left my calves drained. The carbon propulsion plate feels effortless past kilometer 16.',
    pair: 'Carb-X 01 Cobalt Velocity',
  },
  {
    name: 'Hamza Raza',
    role: 'Creative Director · Studio Kinetix',
    quote:
      'The Aether-X Phantom Neon turns heads on every evening shoot. Translucent midsole glow paired with genuine marathon-grade comfort.',
    pair: 'Aether-X Phantom Neon',
  },
  {
    name: 'Maya Lin',
    role: 'Footwear Archivist · Urban Collector',
    quote:
      'Packaging, stitching precision, and true UK sizing accuracy put STEPZONE right alongside international flagship houses.',
    pair: 'NB-01 Midnight Iridescent',
  },
];

const IG_GALLERY = [
  {
    image: '/src/assets/images/shoe_phantom_neon_1795699382972.jpg',
    handle: '@stepzone.lab',
    caption: 'Aether-X ultraviolet sole study',
  },
  {
    image: '/src/assets/images/shoe_crimson_air_1795699384074.jpg',
    handle: '@nightshift.kicks',
    caption: 'NB-01 Midnight Iridescent on concrete',
  },
  {
    image: '/src/assets/images/shoe_womens_lumina_1795699387048.jpg',
    handle: '@velora.studio',
    caption: 'Lumina Wave lilac edition',
  },
  {
    image: '/src/assets/images/shoe_cobalt_sprint_1795699383053.jpg',
    handle: '@aether.run',
    caption: 'Carbon-plate morning tempo miles',
  },
];

const FAQS = [
  {
    q: 'How accurate are STEPZONE UK sizes?',
    a: 'All STEPZONE models follow true-to-size standard UK sizing (UK 6 through UK 11). For wide feet on carbon-plate runners, we recommend ordering half or one size up if you prefer extra toe-box room.',
  },
  {
    q: 'Which payment methods do you support?',
    a: 'You can pay via Cash on Delivery (COD) nationwide, JazzCash mobile wallet, or Easypaisa mobile account. Express shipping is complimentary on all orders over $150.',
  },
  {
    q: 'What is your return & size-exchange policy?',
    a: 'Every unworn pair in original packaging qualifies for a 30-day complimentary size exchange or full refund.',
  },
  {
    q: 'How fast is order dispatch and tracking?',
    a: 'Orders placed before 4 PM dispatch the same business day with instant SMS and email tracking updates.',
  },
];

export function EditorialSections({
  siteContent,
  onExploreShop,
  onOpenAdminPortal,
  onNavigateDepartment,
}: EditorialSectionsProps) {
  const testimonials =
    siteContent?.testimonials && siteContent.testimonials.length > 0
      ? siteContent.testimonials
      : TESTIMONIALS;
  const igGallery =
    siteContent?.gallery && siteContent.gallery.length > 0 ? siteContent.gallery : IG_GALLERY;
  const faqs = siteContent?.faqs && siteContent.faqs.length > 0 ? siteContent.faqs : FAQS;
  const aboutStats =
    siteContent?.aboutStats && siteContent.aboutStats.length > 0
      ? siteContent.aboutStats
      : [
          { value: '48h', label: 'Express Dispatch' },
          { value: '30-Day', label: 'Free Size Exchange' },
          { value: '4.9★', label: 'Verified Rating' },
        ];
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState('');

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactStatus, setContactStatus] = useState('');

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterMsg('');
    try {
      const res = await api.subscribeNewsletter(newsletterEmail);
      setNewsletterMsg(res.message);
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterMsg(err instanceof Error ? err.message : 'Subscription failed');
    }
  };

  const handleContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactStatus('');
    try {
      const res = await api.submitContact({
        name: contactName,
        email: contactEmail,
        subject: contactSubject,
        message: contactMsg,
      });
      setContactStatus(res.message);
      setContactName('');
      setContactEmail('');
      setContactSubject('');
      setContactMsg('');
    } catch (err) {
      setContactStatus(err instanceof Error ? err.message : 'Unable to send message');
    }
  };

  return (
    <>
      {/* ABOUT US & CRAFTSMANSHIP */}
      <section id="about-section" className="py-16 sm:py-20 bg-[#07070B]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch rounded-3xl border border-white/[0.08] bg-[#101018] overflow-hidden">
            <div className="lg:col-span-6 relative min-h-[280px]">
              <ShoeImage
                src={
                  siteContent?.aboutImage ||
                  '/src/assets/images/banner_campaign_drop_1795699387711.jpg'
                }
                alt="STEPZONE Campaign"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#101018]/90 hidden lg:block" />
            </div>

            <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-center">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-violet-400">
                {siteContent?.aboutEyebrow || 'About STEPZONE'}
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-4xl font-bold text-white tracking-tight">
                {siteContent?.aboutTitle || 'Engineered for Motion. Built for Presence.'}
              </h2>
              <p className="mt-4 text-sm sm:text-base text-zinc-300 leading-relaxed">
                {siteContent?.aboutDescription ||
                  'STEPZONE bridges biomechanics with bold nocturnal design. Every silhouette is tested for energy return, breathable structure, and street-ready durability—from sub-3 marathon plates to hand-burnished formal calfskin.'}
              </p>

              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-white/[0.08] pt-6">
                {aboutStats.map((stat, idx) => (
                  <div key={`${stat.label}-${idx}`}>
                    <p className="font-mono-num text-2xl font-bold text-white">{stat.value}</p>
                    <p className="text-xs text-zinc-400">{stat.label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-8">
                <button
                  type="button"
                  onClick={onExploreShop}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-5 py-3 text-sm font-semibold text-white hover:brightness-110 transition"
                >
                  Explore Full Collection
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS & INSTAGRAM GALLERY */}
      <section className="py-16 sm:py-20 bg-[#08080D] border-y border-white/[0.06]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          {/* Customer Testimonials */}
          <div>
            <div className="mb-8">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-400">
                Community Proof
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white">
                Worn on Tracks & Streets
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((t, idx) => (
                <motion.div
                  key={`${t.name}-${idx}`}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.08 }}
                  className="rounded-2xl border border-white/[0.08] bg-[#101018] p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex gap-1 mb-4">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className="w-4 h-4 text-amber-400 fill-amber-400" />
                      ))}
                    </div>
                    <p className="text-sm text-zinc-200 leading-relaxed">“{t.quote}”</p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-white/[0.06]">
                    <p className="text-sm font-semibold text-white">{t.name}</p>
                    <p className="text-xs text-zinc-400">{t.role}</p>
                    <p className="mt-1 text-xs text-violet-400 font-medium">{t.pair}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Instagram Lookbook */}
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-pink-400">
                  {siteContent?.instagramHandle || '@STEPZONE.OFFICIAL'}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-white">
                  Instagram Style Gallery
                </h2>
              </div>
              <Instagram className="w-6 h-6 text-pink-400" />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {igGallery.map((item, idx) => (
                <div
                  key={`${item.caption}-${idx}`}
                  onClick={onExploreShop}
                  className="group relative aspect-square overflow-hidden rounded-2xl border border-white/[0.08] bg-[#07070B] cursor-pointer"
                >
                  <div className="h-full w-full transition-transform duration-500 group-hover:scale-110">
                    <ShoeImage src={item.image} alt={item.caption} />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-4 flex flex-col justify-end">
                    <p className="text-xs font-semibold text-violet-300">{item.handle}</p>
                    <p className="text-xs text-white mt-0.5">{item.caption}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ + NEWSLETTER + CONTACT */}
      <section id="contact-section" className="py-16 sm:py-20 bg-[#07070B]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* FAQ Accordion */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-violet-400">
                Support & Sizing
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="space-y-3">
              {faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={`${item.q}-${idx}`}
                    className="rounded-2xl border border-white/[0.08] bg-[#101018] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-white hover:text-violet-300 transition-colors"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180 text-violet-400' : 'text-zinc-400'
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-zinc-400 leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Newsletter Box */}
            <div className="rounded-2xl border border-violet-500/30 bg-gradient-to-br from-[#120E20] to-[#0E1322] p-6">
              <h3 className="font-display text-lg font-bold text-white">
                Join STEPZONE Drop Alerts
              </h3>
              <p className="mt-1 text-xs text-zinc-300">
                Get early access to limited neon releases and subscriber-only promo codes.
              </p>
              <form onSubmit={handleNewsletter} className="mt-4 flex flex-col sm:flex-row gap-2.5">
                <input
                  required
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="flex-1 rounded-xl border border-white/15 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 transition whitespace-nowrap"
                >
                  Subscribe
                </button>
              </form>
              {newsletterMsg && (
                <p className="mt-2.5 text-xs text-emerald-400">{newsletterMsg}</p>
              )}
            </div>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-white/[0.08] bg-[#101018] p-6 sm:p-8 space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-pink-400">
                  Concierge Desk
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-white">Contact Us</h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Questions on sizing, bulk club orders, or delivery? Write directly to our team.
                </p>
              </div>

              <form onSubmit={handleContact} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    required
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Your Name"
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                  <input
                    required
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="Your Email"
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  value={contactSubject}
                  onChange={(e) => setContactSubject(e.target.value)}
                  placeholder="Subject (Sizing, Order Support, Wholesale)"
                  className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                />
                <textarea
                  required
                  rows={4}
                  value={contactMsg}
                  onChange={(e) => setContactMsg(e.target.value)}
                  placeholder="How can we help?"
                  className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-5 py-3 text-sm font-semibold text-white hover:brightness-110 transition"
                >
                  Send Message
                </button>
                {contactStatus && (
                  <p className="text-xs text-emerald-400">{contactStatus}</p>
                )}
              </form>

              <div className="pt-4 border-t border-white/[0.06] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-zinc-400">
                <span className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-violet-400" />
                  {siteContent?.contactEmail || 'care@stepzone.store'}
                </span>
                <span className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-blue-400" />
                  {siteContent?.contactPhone || '+92 300 8451200'}
                </span>
                <span className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-pink-400" />
                  {siteContent?.contactAddress || 'Gulberg Flagship, LHR'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROFESSIONAL FOOTER */}
      <footer className="border-t border-white/[0.08] bg-[#050508] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-white/[0.06]">
            <div className="space-y-3">
              <p className="font-display text-xl font-extrabold tracking-[0.14em] text-white">
                STEP<span className="text-violet-400">ZONE</span>
              </p>
              <p className="text-xs text-zinc-400 leading-relaxed max-w-xs">
                {siteContent?.footerTagline ||
                  'Step Into Your Style. Premium performance footwear, sculptural sneakers, and tailored leather silhouettes.'}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-3">
                Shop Departments
              </h3>
              <ul className="space-y-2 text-xs text-zinc-400">
                {['Men', 'Women', 'Kids'].map((dept) => (
                  <li key={dept}>
                    <button
                      type="button"
                      onClick={() => onNavigateDepartment(dept)}
                      className="hover:text-white transition-colors"
                    >
                      {dept}&apos;s Footwear
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={onExploreShop}
                    className="hover:text-white transition-colors"
                  >
                    Full Catalog
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-3">
                Payment Partners
              </h3>
              <ul className="space-y-2 text-xs text-zinc-400">
                <li>Cash on Delivery (Nationwide)</li>
                <li>JazzCash Mobile Wallet</li>
                <li>Easypaisa Store Wallet</li>
                <li>30-Day Easy Exchanges</li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300 mb-3">
                Store Operations
              </h3>
              <button
                type="button"
                onClick={onOpenAdminPortal}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:border-violet-500/50 hover:text-white transition"
              >
                <ShieldCheck className="w-4 h-4 text-violet-400" />
                Owner Admin Console
              </button>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
            <p>© {new Date().getFullYear()} STEPZONE Footwear. All rights reserved.</p>
            <p>{siteContent?.brandTagline || 'Step Into Your Style.'}</p>
          </div>
        </div>
      </footer>
    </>
  );
}
