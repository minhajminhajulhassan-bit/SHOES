import { motion, AnimatePresence } from 'motion/react';

interface LoadingSplashProps {
  visible: boolean;
}

export function LoadingSplash({ visible }: LoadingSplashProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#07070B]"
        >
          <div className="relative flex items-center justify-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 2.2, ease: 'linear' }}
              className="w-24 h-24 rounded-full border-2 border-transparent border-t-violet-500 border-r-blue-500 border-b-pink-500"
            />
            <motion.svg
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.4 }}
              viewBox="0 0 64 40"
              fill="none"
              className="w-12 h-8 absolute text-white"
              aria-hidden="true"
            >
              <path
                d="M6 27c0-2 1.2-3.5 3.5-3.8l8.5-1.2 9.5-11.5c1.1-1.3 3-1.4 4.3-.3 4.2 3.6 9.8 5.8 15.7 5.8 4.2 0 7.5 2.7 8.4 6.5.6 2.6-1.1 5.5-3.9 5.5H10c-2.2 0-4-1.8-4-4v3Z"
                stroke="url(#splashGrad)"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M11 32h42" stroke="#EC4899" strokeWidth="2.4" strokeLinecap="round" />
              <defs>
                <linearGradient id="splashGrad" x1="6" y1="10" x2="56" y2="28" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#8B5CF6" />
                  <stop offset="0.5" stopColor="#3B82F6" />
                  <stop offset="1" stopColor="#EC4899" />
                </linearGradient>
              </defs>
            </motion.svg>
          </div>
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-5 font-display text-xl font-bold tracking-[0.22em] text-white"
          >
            STEPZONE
          </motion.p>
          <p className="mt-1 text-xs text-zinc-400 tracking-wide">Step Into Your Style.</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
