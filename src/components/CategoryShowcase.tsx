import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import type { CategoryItem } from '../types.ts';
import { ShoeImage } from './ShoeImage.tsx';

interface CategoryShowcaseProps {
  categories: CategoryItem[];
  onExploreCategory: (category: CategoryItem) => void;
}

export function CategoryShowcase({ categories, onExploreCategory }: CategoryShowcaseProps) {
  return (
    <section className="py-16 sm:py-20 bg-[#07070B]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-400">
              Curated Departments
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Shop by Category
            </h2>
          </div>
          <p className="text-sm text-zinc-400 max-w-md">
            From carbon-plated marathon runners to Italian box-calfskin formals, find your silhouette.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((cat, idx) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.3) }}
              whileHover={{ y: -4 }}
              onClick={() => onExploreCategory(cat)}
              className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101018] cursor-pointer hover:border-blue-500/50 transition-colors"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#07070B]">
                <div className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-110">
                  <ShoeImage src={cat.image} alt={cat.name} />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A10] via-[#0A0A10]/45 to-transparent" />
              </div>

              <div className="p-5 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold text-white group-hover:text-violet-300 transition-colors">
                    {cat.name}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-400 line-clamp-1">{cat.subtitle}</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-zinc-200 group-hover:border-violet-500/60 group-hover:bg-violet-600/20 group-hover:text-white transition whitespace-nowrap shrink-0">
                  Explore
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
