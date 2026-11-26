import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Lock, ShieldCheck, User, X } from 'lucide-react';
import { api, setAuthToken } from '../api/client.ts';
import type { PublicUser } from '../types.ts';

interface AuthModalProps {
  open: boolean;
  initialTab?: 'login' | 'signup' | 'admin';
  adminConfigured: boolean;
  onClose: () => void;
  onAuthenticated: (user: PublicUser, goAdmin?: boolean) => void;
}

export function AuthModal({
  open,
  initialTab = 'login',
  adminConfigured,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [tab, setTab] = useState<'login' | 'signup' | 'admin'>(initialTab);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (tab === 'login') {
        const res = await api.login({ email, password });
        setAuthToken(res.token);
        onAuthenticated(res.user);
        onClose();
      } else if (tab === 'signup') {
        const res = await api.register({ name, email, phone, password });
        setAuthToken(res.token);
        onAuthenticated(res.user);
        onClose();
      } else {
        // Admin login or first-run claim
        const res = adminConfigured
          ? await api.adminLogin({ password })
          : await api.adminBootstrap({ email: email || 'owner@stepzone.store', password });
        setAuthToken(res.token);
        onAuthenticated(res.user, true);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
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
            aria-label="Close login modal"
            className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="mb-6">
            <p className="font-display text-lg font-extrabold tracking-[0.14em] text-white">
              STEP<span className="text-violet-400">ZONE</span>
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              {tab === 'login'
                ? 'Welcome Back'
                : tab === 'signup'
                  ? 'Create Your Account'
                  : adminConfigured
                    ? 'Owner Admin Sign-In'
                    : 'Claim Owner Admin Access'}
            </h2>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-[#07070B] p-1 mb-6">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError('');
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                tab === 'login' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('signup');
                setError('');
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                tab === 'signup' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('admin');
                setError('');
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                tab === 'admin' ? 'bg-pink-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Admin
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'signup' && (
              <>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Full Name</label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ayesha Tariq"
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Phone (Optional)</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
              </>
            )}

            {tab !== 'admin' && (
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Email Address</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
            )}

            {tab === 'admin' && !adminConfigured && (
              <div className="rounded-xl border border-pink-500/30 bg-pink-950/20 p-3.5 text-xs text-pink-200 leading-relaxed">
                First-run setup: choose an Owner Admin password below to claim your store dashboard.
              </div>
            )}

            {tab === 'admin' && !adminConfigured && (
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Owner Email</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@stepzone.store"
                  className="w-full rounded-xl border border-white/10 bg-[#07070B] px-3.5 py-2.5 text-sm text-white focus:border-pink-500 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                {tab === 'admin' ? 'Admin Password / Passcode' : 'Password'}
              </label>
              <input
                required
                type="password"
                minLength={tab === 'login' ? 1 : 6}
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
              {tab === 'admin' ? <ShieldCheck className="w-4 h-4" /> : tab === 'signup' ? <User className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              {loading
                ? 'Please wait...'
                : tab === 'login'
                  ? 'Sign In'
                  : tab === 'signup'
                    ? 'Create Account'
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
