import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ShieldCheck, X } from 'lucide-react';
import { api, setAuthToken } from '../api/client.ts';
import type { PublicUser } from '../types.ts';

interface AuthModalProps {
  open: boolean;
  adminConfigured: boolean;
  adminEmailRequired?: boolean;
  onClose: () => void;
  onAuthenticated: (user: PublicUser) => void;
}

export function AuthModal({
  open,
  adminConfigured,
  adminEmailRequired = false,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = adminConfigured
        ? await api.adminLogin({ email: email.trim() || undefined, password })
        : await api.adminBootstrap({ email: email.trim() || 'owner@stepzone.store', password });
      setAuthToken(res.token);
      setPassword('');
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[85] flex items-center justify-center p-4">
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
          className="relative z-10 w-full max-w-md rounded-3xl border border-white/15 bg-[#101018] p-6 sm:p-8 shadow-2xl"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin access modal"
            className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="mb-6">
            <p className="font-display text-lg font-extrabold tracking-[0.14em] text-white">
              STEP<span className="text-violet-400">ZONE</span>
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              {adminConfigured ? 'Owner Admin Access' : 'Claim Owner Admin Access'}
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!adminConfigured && (
              <div className="rounded-xl border border-pink-500/30 bg-pink-950/20 p-3.5 text-xs text-pink-200 leading-relaxed">
                First-run setup: choose an Owner Admin password below to claim your store dashboard.
              </div>
            )}

            {(!adminConfigured || adminEmailRequired) && (
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Owner Email</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your admin email"
                  className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-pink-500 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Admin Password / Passcode
              </label>
              <input
                required
                type="password"
                minLength={adminConfigured ? 1 : 6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
            </div>

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-pink-600 px-5 py-3 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50 transition"
            >
              <ShieldCheck className="w-4 h-4" />
              {loading
                ? 'Please wait...'
                : adminConfigured
                  ? 'Unlock Admin Console'
                  : 'Set Admin Password & Enter'}
            </button>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
