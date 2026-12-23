import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-react';
import type { Product, SiteContent } from '../types.ts';
import { ShoeImage } from './ShoeImage.tsx';

interface Hero3DCarouselProps {
  products: Product[];
  siteContent?: SiteContent | null;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onExploreShop: () => void;
}

const PARTICLES = [
  { id: 1, left: '8%', top: '22%', size: 4, color: 'bg-violet-400', duration: 6, delay: 0 },
  { id: 2, left: '19%', top: '74%', size: 3, color: 'bg-blue-400', duration: 7.5, delay: 1.2 },
  { id: 3, left: '34%', top: '16%', size: 5, color: 'bg-pink-400', duration: 8, delay: 0.6 },
  { id: 4, left: '66%', top: '19%', size: 4, color: 'bg-blue-400', duration: 6.5, delay: 1.8 },
  { id: 5, left: '82%', top: '68%', size: 5, color: 'bg-violet-400', duration: 7, delay: 0.4 },
  { id: 6, left: '91%', top: '28%', size: 3, color: 'bg-pink-400', duration: 8.5, delay: 2.1 },
  { id: 7, left: '49%', top: '84%', size: 4, color: 'bg-violet-300', duration: 6.8, delay: 0.9 },
];

export function Hero3DCarousel({
  products,
  siteContent,
  onSelectProduct,
  onQuickAdd,
  onExploreShop,
}: Hero3DCarouselProps) {
  const slides = products.slice(0, 6);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [slides.length, isPaused]);

  if (slides.length === 0) return null;

  const activeProduct = slides[activeIndex] ?? slides[0];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  const getRelativeOffset = (idx: number) => {
    const total = slides.length;
    let diff = idx - activeIndex;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  return (
    <section className="relative overflow-hidden bg-[#07070B] pt-10 pb-16 sm:pt-14 sm:pb-24 border-b border-white/[0.06]">
      {/* Ambient Radial Neon Backdrops */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-[520px] w-[900px] rounded-full bg-gradient-to-r from-violet-600/20 via-blue-600/15 to-pink-600/20 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/4 h-[280px] w-[480px] rounded-full bg-blue-600/10 blur-[120px]"
      />

      {/* Subtle Floating Particles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {PARTICLES.map((p) => (
          <motion.span
            key={p.id}
            style={{ left: p.left, top: p.top, width: p.size, height: p.size }}
            animate={{ y: [-12, 14, -12], opacity: [0.25, 0.75, 0.25] }}
            transition={{ repeat: Infinity, duration: p.duration, delay: p.delay, ease: 'easeInOut' }}
            className={`absolute rounded-full ${p.color} blur-[0.5px]`}
          />
        ))}
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Editorial Hero Header */}
        <div className="mx-auto max-w-3xl text-center mb-10 sm:mb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-violet-300/90 mb-3">
            {siteContent?.heroEyebrow || 'STEPZONE Flagship Showcase'}
          </p>
          <h1
            className="font-display font-extrabold tracking-tight text-white leading-[1.06]"
            style={{ fontSize: 'clamp(2.35rem, 4.5vw, 4rem)', textWrap: 'balance' }}
          >
            {siteContent?.heroTitlePrefix || 'Step Into'}{' '}
            <span className="bg-gradient-to-r from-violet-400 via-blue-400 to-pink-400 bg-clip-text text-transparent">
              {siteContent?.heroTitleAccent || 'Your Style.'}
            </span>
          </h1>
          <p className="mt-4 text-sm sm:text-base text-zinc-400 max-w-xl mx-auto leading-relaxed">
            {siteContent?.heroSubtitle ||
              'Precision-crafted silhouettes, translucent energy soles, and limited-run drops engineered for city motion.'}
          </p>
        </div>

        {/* 3D Perspective Carousel Stage */}
        <div
          className="relative mx-auto h-[410px] sm:h-[460px] flex items-center justify-center select-none"
          style={{ perspective: '1300px' }}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {slides.map((product, idx) => {
            const offset = getRelativeOffset(idx);
            const absOffset = Math.abs(offset);
            if (absOffset > 2) return null;

            const isCenter = offset === 0;
            const translateX = offset * 265;
            const translateZ = isCenter ? 0 : absOffset === 1 ? -170 : -320;
            const rotateY = offset === 0 ? 0 : offset > 0 ? -24 : 24;
            const scale = isCenter ? 1 : absOffset === 1 ? 0.8 : 0.64;
            const opacity = isCenter ? 1 : absOffset === 1 ? 0.68 : 0.32;
            const zIndex = 30 - absOffset * 10;

            return (
              <motion.div
                key={product.id}
                initial={false}
                animate={{
                  x: translateX,
                  z: translateZ,
                  rotateY,
                  scale,
                  opacity,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 220,
                  damping: 26,
                  mass: 0.9,
                }}
                style={{
                  zIndex,
                  transformStyle: 'preserve-3d',
                }}
                onClick={() => {
                  if (isCenter) {
                    onSelectProduct(product);
                  } else {
                    setActiveIndex(idx);
                  }
                }}
                className={`absolute w-[280px] sm:w-[340px] md:w-[380px] cursor-pointer rounded-3xl transition-shadow ${
                  isCenter
                    ? 'p-[2px] bg-gradient-to-br from-violet-500 via-blue-500 to-pink-500 animate-neon-border shadow-[0_0_55px_rgba(139,92,246,0.38)]'
                    : 'p-[1px] bg-white/10'
                }`}
              >
                <div
                  className={`group relative overflow-hidden rounded-[22px] bg-[#0D0D14]/95 backdrop-blur-xl p-5 sm:p-6 ${
                    isCenter ? '' : 'pointer-events-none sm:pointer-events-auto'
                  }`}
                >
                  {/* Subtle top glow reflection inside card */}
                  {isCenter && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 h-32 w-56 rounded-full bg-gradient-to-r from-violet-500/25 via-blue-500/20 to-pink-500/25 blur-2xl"
                    />
                  )}

                  {/* Top Row Metadata */}
                  <div className="relative flex items-center justify-between text-xs text-zinc-400 mb-3">
                    <span className="font-medium tracking-wider uppercase text-zinc-300">
                      {product.brand}
                    </span>
                    <span>{product.category}</span>
                  </div>

                  {/* Floating Shoe Image */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#07070B] mb-4 flex items-center justify-center">
                    <div
                      className={`w-full h-full transition-transform duration-500 ease-out ${
                        isCenter
                          ? 'animate-float-shoe group-hover:scale-110 group-hover:-rotate-6'
                          : ''
                      }`}
                    >
                      <ShoeImage
                        src={product.images[0]}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
                        {product.name}
                      </h2>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="font-mono-num text-base sm:text-lg font-semibold text-white">
                          ${product.price}
                        </span>
                        {product.originalPrice > product.price && (
                          <span className="font-mono-num text-xs text-zinc-500 line-through">
                            ${product.originalPrice}
                          </span>
                        )}
                      </div>
                    </div>

                    {isCenter && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickAdd(product);
                        }}
                        aria-label={`Add ${product.name} to cart`}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 text-white shadow-lg hover:brightness-110 transition"
                      >
                        <ShoppingBag className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}

          {/* Left / Right Controls */}
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous shoe"
            className="absolute left-1 sm:left-6 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#0D0D16]/85 text-white backdrop-blur-md hover:border-violet-400 hover:bg-violet-600/20 transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next shoe"
            className="absolute right-1 sm:right-6 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#0D0D16]/85 text-white backdrop-blur-md hover:border-pink-400 hover:bg-pink-600/20 transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Active Shoe Action Bar + Slide Dots */}
        <div className="mt-8 flex flex-col items-center gap-6">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onSelectProduct(activeProduct)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-6 py-3 text-sm font-semibold text-white shadow-[0_0_28px_rgba(139,92,246,0.4)] hover:brightness-110 transition whitespace-nowrap"
            >
              Shop {activeProduct.name}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onExploreShop}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-semibold text-zinc-200 hover:border-violet-400/60 hover:text-white transition whitespace-nowrap"
            >
              Explore Full Catalog
            </button>
          </div>

          {/* Slide Indicators */}
          <div className="flex items-center gap-2" role="tablist" aria-label="Featured shoes">
            {slides.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                aria-label={`View ${p.name}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === activeIndex
                    ? 'w-8 bg-gradient-to-r from-violet-500 via-blue-500 to-pink-500'
                    : 'w-2 bg-zinc-700 hover:bg-zinc-500'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
