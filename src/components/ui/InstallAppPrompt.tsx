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
            className="min-h-[44px] sm:min-h-[38px] px-4 rounded-[10px] liquid-btn-glass text-xs font-semibold"
          >
            Tutup
          </button>
          {canNativeInstall && !isInstalled && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-5 rounded-[10px] liquid-btn-primary text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2} />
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
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.75} />
              <span>Aplikasi Web (iOS & Android)</span>
            </div>
          </div>
        </div>

        {isInstalled ? (
          <div className="rounded-2xl bg-emerald-500/12 border border-emerald-500/25 p-4 flex items-center gap-3 text-xs text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
            <span>
              Ruma Diary Studio sudah terpasang di layar utama perangkat ini.
            </span>
          </div>
        ) : canNativeInstall ? (
          <div className="rounded-2xl liquid-glass-subtle p-4 text-xs text-[var(--label-secondary)] leading-relaxed">
            Tekan tombol Install Sekarang untuk menambahkan ikon Ruma Diary Studio ke layar utama.
          </div>
        ) : isIOS ? (
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-[var(--label-secondary)]">
              Cara Install di iPhone / iPad (Safari)
            </div>
            <ol className="space-y-2 text-xs text-[var(--label-primary)]">
              <li className="flex items-start gap-2.5 p-3 rounded-2xl liquid-glass-subtle">
                <Share className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" strokeWidth={1.75} />
                <span>
                  1. Buka situs ini di Safari, lalu ketuk tombol Share.
                </span>
              </li>
              <li className="flex items-start gap-2.5 p-3 rounded-2xl liquid-glass-subtle">
                <PlusSquare className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" strokeWidth={1.75} />
                <span>
                  2. Gulir ke bawah lalu pilih Add to Home Screen (Tambahkan ke Layar Utama).
                </span>
              </li>
              <li className="flex items-start gap-2.5 p-3 rounded-2xl liquid-glass-subtle">
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" strokeWidth={1.75} />
                <span>
                  3. Ketuk Tambah agar ikon Ruma Diary Studio muncul di layar utama.
                </span>
              </li>
            </ol>
          </div>
        ) : (
          <div className="space-y-2.5 text-xs text-[var(--label-secondary)] leading-relaxed">
            <div className="p-3.5 rounded-2xl liquid-glass-subtle space-y-1.5">
              <div className="font-semibold text-[var(--label-primary)]">
                Di Android (Chrome)
              </div>
              <p>
                Ketuk menu titik tiga di pojok kanan atas Chrome, lalu pilih Install app atau Add to Home screen.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl liquid-glass-subtle space-y-1.5">
              <div className="font-semibold text-[var(--label-primary)]">
                Di iPhone / iPad (Safari)
              </div>
              <p>
                Ketuk ikon Share di bawah layar Safari, pilih Add to Home Screen, lalu ketuk Add.
              </p>
            </div>
          </div>
        )}
      </div>
    </SheetModal>
  );
}
