import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { ThemeMode } from '../../types';
import {
  getActiveAdminSession,
  verifyAndSignInAdmin,
  type AdminSessionRecord,
} from '../../utils/adminAuth';
import { BrandLogo } from '../ui/BrandLogo';
import { CuteStudioCursor } from '../ui/CuteStudioCursor';
import { LiquidBackdrop } from '../ui/LiquidBackdrop';

const MAX_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 30;

function formatLiveTime(now: Date): string {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatShortDate(now: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(now);
}

interface AdminLoginGateProps {
  children: React.ReactNode;
}

/**
 * Apple-inspired Administrator Lock Screen for Ruma Diary Studio.
 * Protects private workspace views (Dashboard, Projects, Invoices, Finance, Clients, Settings)
 * while public client routes (/track/:id and /invoice/view) stay directly accessible.
 */
export function AdminLoginGate({ children }: AdminLoginGateProps) {
  const { settings, setTheme } = useApp();
  const [session, setSession] = useState<AdminSessionRecord | null>(() =>
    getActiveAdminSession()
  );

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeCount, setShakeCount] = useState(0);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [now, setNow] = useState(() => new Date());

  // Listen to global manual lock/sign-out events
  useEffect(() => {
    const handleLock = () => {
      setSession(null);
      setPassword('');
      setErrorMsg(null);
    };
    const handleStorage = () => {
      setSession(getActiveAdminSession());
    };
    window.addEventListener('rumadiary-admin-lock', handleLock);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('rumadiary-admin-lock', handleLock);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // Live clock on lock screen
  useEffect(() => {
    if (session) return;
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, [session]);

  // Brute-force cooldown countdown
  useEffect(() => {
    if (cooldownSec <= 0) return;
    const id = window.setInterval(() => {
      setCooldownSec((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownSec]);

  if (session) {
    return <>{children}</>;
  }

  const cycleTheme = () => {
    const order: ThemeMode[] = ['light', 'dark', 'system'];
    const idx = order.indexOf(settings.theme || 'system');
    setTheme(order[(idx + 1) % order.length]);
  };

  const ThemeIcon =
    settings.theme === 'dark'
      ? Moon
      : settings.theme === 'light'
        ? Sun
        : Monitor;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || cooldownSec > 0) return;

    setSubmitting(true);
    setErrorMsg(null);

    const result = await verifyAndSignInAdmin(username, password, rememberDevice);
    setSubmitting(false);

    if (result.ok && result.session) {
      setFailedAttempts(0);
      setPassword('');
      setSession(result.session);
      return;
    }

    const nextFails = failedAttempts + 1;
    setFailedAttempts(nextFails);
    setShakeCount((c) => c + 1);
    setPassword('');

    if (nextFails >= MAX_ATTEMPTS) {
      setCooldownSec(LOCKOUT_SECONDS);
      setFailedAttempts(0);
      setErrorMsg(
        `Terlalu banyak percobaan gagal. Coba lagi dalam ${LOCKOUT_SECONDS} detik.`
      );
    } else {
      setErrorMsg(result.error || 'Akses ditolak. Periksa kembali kredensial Anda.');
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full flex flex-col justify-between bg-[var(--bg-grouped)] text-[var(--label-primary)] px-4 sm:px-6 py-4 sm:py-6 overflow-x-clip">
      <LiquidBackdrop />

      {/* Subtle Burgundy Ambient Aura behind Login Card */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(640px circle at 50% 24%, rgba(var(--accent-rgb), 0.14), transparent 65%)',
        }}
      />

      {/* Compact Top Utility Strip (Zero Crowding on Mobile) */}
      <header className="relative z-10 w-full max-w-5xl mx-auto flex items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--surface-solid)] border border-[var(--border-hairline)] shadow-sm text-xs font-medium text-[var(--label-secondary)] tabular-nums">
          <Clock className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" strokeWidth={2} />
          <span className="font-semibold text-[var(--label-primary)]">
            {formatLiveTime(now)}
          </span>
          <span aria-hidden="true" className="text-[var(--label-tertiary)]">
            ·
          </span>
          <span>{formatShortDate(now)}</span>
        </div>

        <button
          type="button"
          onClick={cycleTheme}
          aria-label={`Ganti mode tampilan (saat ini ${settings.theme})`}
          title="Ganti Mode Terang / Gelap"
          className="h-10 px-3 rounded-full liquid-btn-glass inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--label-secondary)] hover:text-[var(--label-primary)]"
        >
          <ThemeIcon className="w-4 h-4" aria-hidden="true" strokeWidth={1.85} />
          <span className="hidden xs:inline">
            {settings.theme === 'dark'
              ? 'Gelap'
              : settings.theme === 'light'
                ? 'Terang'
                : 'Auto'}
          </span>
        </button>
      </header>

      {/* Center Apple Spatial Administrator Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center py-6 sm:py-10">
        <motion.div
          key={shakeCount}
          initial={shakeCount > 0 ? { x: -8 } : { opacity: 0, y: 12, scale: 0.985 }}
          animate={
            shakeCount > 0
              ? { x: [0, -8, 7, -5, 4, 0] }
              : { opacity: 1, y: 0, scale: 1 }
          }
          transition={
            shakeCount > 0
              ? { duration: 0.34, ease: 'easeOut' }
              : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
          }
          className="w-full max-w-[420px]"
        >
          <div className="liquid-glass-strong rounded-[26px] p-6 sm:p-8 space-y-6">
            {/* Brand Identity & Lock Badge */}
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="absolute -inset-2 rounded-[22px] opacity-35 blur-xl"
                  style={{ backgroundColor: 'var(--accent-glow-hex, #B60C27)' }}
                />
                <BrandLogo
                  size={64}
                  accentColor={settings.accentColor}
                  title={settings.studio.namaStudio}
                  className="relative h-16 w-16 rounded-[18px] shadow-md ring-1 ring-white/20"
                />
              </div>

              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-soft text-accent text-xs font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2.1} />
                  <span>Login as Administrator</span>
                </div>
                <h1 className="text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] text-[var(--label-primary)] leading-tight">
                  {settings.studio.namaStudio}
                </h1>
                <p className="text-[13px] text-[var(--label-secondary)] leading-relaxed max-w-[320px] mx-auto">
                  Ruang kerja ini diproteksi. Masuk dengan akun Administrator untuk membuka data proyek, klien, invoice, dan keuangan.
                </p>
              </div>
            </div>

            {/* Error / Cooldown Banner */}
            {errorMsg && (
              <div
                role="alert"
                className="rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 px-3.5 py-3 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200 leading-relaxed"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-300" aria-hidden="true" strokeWidth={2} />
                <span>
                  {cooldownSec > 0
                    ? `Terlalu banyak percobaan gagal. Silakan tunggu ${cooldownSec} detik.`
                    : errorMsg}
                </span>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-username"
                  className="block text-xs font-semibold text-[var(--label-secondary)]"
                >
                  Username Administrator
                </label>
                <div className="relative">
                  <User
                    aria-hidden="true"
                    className="w-4 h-4 text-[var(--label-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={1.85}
                  />
                  <input
                    id="admin-username"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    disabled={cooldownSec > 0}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Masukkan username admin"
                    className="w-full min-h-[46px] rounded-[12px] liquid-input pl-10 pr-3.5 py-2.5 text-[16px] sm:text-[14px] placeholder:text-[var(--label-tertiary)]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-[var(--label-secondary)]"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <KeyRound
                    aria-hidden="true"
                    className="w-4 h-4 text-[var(--label-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={1.85}
                  />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    disabled={cooldownSec > 0}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full min-h-[46px] rounded-[12px] liquid-input pl-10 pr-12 py-2.5 text-[16px] sm:text-[14px] placeholder:text-[var(--label-tertiary)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 rounded-[9px] flex items-center justify-center text-[var(--label-tertiary)] hover:text-[var(--label-primary)] transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" strokeWidth={1.85} />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" strokeWidth={1.85} />
                    )}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-[var(--label-secondary)] cursor-pointer select-none pt-0.5">
                <input
                  type="checkbox"
                  checked={rememberDevice}
                  onChange={(e) => setRememberDevice(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--accent-emerald)] cursor-pointer"
                />
                <span>Tetap masuk di perangkat pribadi ini</span>
              </label>

              <button
                type="submit"
                disabled={submitting || cooldownSec > 0 || !username.trim() || !password}
                className="w-full min-h-[48px] rounded-[12px] liquid-btn-primary inline-flex items-center justify-center gap-2 text-[14px] font-semibold"
              >
                <Lock className="w-4 h-4" aria-hidden="true" strokeWidth={2} />
                <span>
                  {submitting
                    ? 'Memverifikasi...'
                    : cooldownSec > 0
                      ? `Terkunci (${cooldownSec} dtk)`
                      : 'Masuk sebagai Administrator'}
                </span>
                {!submitting && cooldownSec === 0 && (
                  <ArrowRight className="w-4 h-4" aria-hidden="true" strokeWidth={2.1} />
                )}
              </button>
            </form>

            {/* Reassuring Privacy Footer Note */}
            <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-[var(--label-tertiary)]">
              <span>Proteksi Akses Studio</span>
              <span>Ubah sandi di menu Pengaturan</span>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Subtle Bottom Brand Attribution */}
      <footer className="relative z-10 text-center text-xs text-[var(--label-tertiary)] pb-safe">
        {settings.studio.namaStudio} · {settings.studio.tagline}
      </footer>

      <CuteStudioCursor />
    </div>
  );
}
