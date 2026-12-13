import { useEffect, useState } from 'react';
import { CheckCircle2, Download, PlusSquare, Share, Smartphone } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BrandLogo } from './BrandLogo';
import { SheetModal } from './SheetModal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const nav = window.navigator as Navigator & { standalone?: boolean };
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean(nav.standalone);
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent;
    const iosDevice = /iPhone|iPad|iPod/i.test(ua);
    setIsIOS(iosDevice);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const triggerInstall = async (): Promise<'installed' | 'dismissed' | 'manual'> => {
    if (!deferredPrompt) return 'manual';
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
      return 'installed';
    }
    return 'dismissed';
  };

  return {
    isInstalled,
    isIOS,
    canNativeInstall: Boolean(deferredPrompt),
    triggerInstall,
  };
}

export function InstallAppModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { settings } = useApp();
  const { isInstalled, isIOS, canNativeInstall, triggerInstall } = usePwaInstall();

  const handleInstallClick = async () => {
    const res = await triggerInstall();
    if (res === 'installed') onClose();
  };

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      variant="modal"
      maxWidthClass="max-w-md"
      title="Install Ruma Diary Studio"
      subtitle="Buka layar penuh seperti aplikasi native di HP Anda."
      footer={
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full liquid-btn-glass text-xs font-semibold cursor-pointer"
          >
            Tutup
          </button>
          {canNativeInstall && !isInstalled && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full liquid-btn-primary text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Install Sekarang</span>
            </button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3.5 p-3.5 rounded-2xl liquid-glass-subtle">
          <BrandLogo
            size={56}
            accentColor={settings.accentColor}
            title={settings.studio.namaStudio}
            className="h-14 w-14 rounded-[14px] shadow-sm"
          />
          <div className="min-w-0">
            <div className="text-[15px] font-semibold text-[var(--label-primary)]">
              {settings.studio.namaStudio}
            </div>
            <div className="text-xs text-[var(--label-secondary)]">
              {settings.studio.tagline}
            </div>
            <div className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-accent">
              <Smartphone className="w-3 h-3" strokeWidth={1.75} />
              <span>Progressive Web App (iOS & Android)</span>
            </div>
          </div>
        </div>

        {isInstalled ? (
          <div className="rounded-2xl bg-emerald-500/12 border border-emerald-500/25 p-4 flex items-center gap-3 text-xs text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="w-5 h-5 shrink-0" strokeWidth={1.75} />
            <span>
              Ruma Diary Studio sudah terpasang dan sedang berjalan dalam mode aplikasi layar penuh.
            </span>
          </div>
        ) : canNativeInstall ? (
          <div className="rounded-2xl liquid-glass-subtle p-4 text-xs text-[var(--label-secondary)] leading-relaxed">
            Perangkat Anda mendukung pemasangan instan. Tekan tombol{' '}
            <strong className="text-[var(--label-primary)]">Install Sekarang</strong> di bawah untuk menambahkan ikon <strong>Ruma Diary Studio</strong> langsung ke Home Screen.
          </div>
        ) : isIOS ? (
          <div className="space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--label-secondary)]">
              Cara Install di iPhone / iPad (Safari)
            </div>
            <ol className="space-y-2 text-xs text-[var(--label-primary)]">
              <li className="flex items-start gap-2.5 p-3 rounded-2xl liquid-glass-subtle">
                <Share className="w-4 h-4 text-accent shrink-0 mt-0.5" strokeWidth={1.75} />
                <span>
                  <strong>1.</strong> Buka website ini di <strong>Safari</strong>, lalu tap tombol <strong>Share</strong> (ikon kotak panah ke atas).
                </span>
              </li>
              <li className="flex items-start gap-2.5 p-3 rounded-2xl liquid-glass-subtle">
                <PlusSquare className="w-4 h-4 text-accent shrink-0 mt-0.5" strokeWidth={1.75} />
                <span>
                  <strong>2.</strong> Gulir ke bawah lalu pilih <strong>Add to Home Screen</strong> (Tambahkan ke Layar Utama).
                </span>
              </li>
              <li className="flex items-start gap-2.5 p-3 rounded-2xl liquid-glass-subtle">
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" strokeWidth={1.75} />
                <span>
                  <strong>3.</strong> Tap <strong>Add / Tambah</strong>. Ikon <strong>Ruma Diary Studio</strong> langsung muncul di Home Screen Anda!
                </span>
              </li>
            </ol>
          </div>
        ) : (
          <div className="space-y-2.5 text-xs text-[var(--label-secondary)] leading-relaxed">
            <div className="p-3.5 rounded-2xl liquid-glass-subtle space-y-2">
              <div className="font-semibold text-[var(--label-primary)]">
                Di Android (Chrome):
              </div>
              <p>
                Tap menu titik tiga (<strong>⋮</strong>) di pojok kanan atas Chrome → pilih <strong>Install app</strong> / <strong>Add to Home screen</strong>.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl liquid-glass-subtle space-y-2">
              <div className="font-semibold text-[var(--label-primary)]">
                Di iPhone / iPad (Safari):
              </div>
              <p>
                Tap ikon <strong>Share</strong> di bawah layar Safari → pilih <strong>Add to Home Screen</strong> → tap <strong>Add</strong>.
              </p>
            </div>
            <p className="text-[11px] text-[var(--label-tertiary)] px-1">
              *Tip: Setelah Anda deploy ke HTTPS (misal Vercel), tombol install otomatis aktif di semua HP.
            </p>
          </div>
        )}
      </div>
    </SheetModal>
  );
}
