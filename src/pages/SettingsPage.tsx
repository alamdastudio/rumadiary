import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Building2,
  Check,
  Cloud,
  CloudOff,
  Copy,
  Database,
  Download,
  KeyRound,
  Lock,
  LogOut,
  MessageSquareText,
  Monitor,
  Moon,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AppOutletContext } from '../components/layout/AppShell';
import { ThemeColorPicker } from '../components/settings/ThemeColorPicker';
import { InsetGroup } from '../components/ui/InsetList';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { SheetModal } from '../components/ui/SheetModal';
import { useApp } from '../context/AppContext';
import type {
  AddonItem,
  AddonPriceType,
  AspectRatio,
  CursorStyle,
  PackageItem,
  ThemeMode,
  WhatsAppTemplate,
} from '../types';
import {
  getAdminAuthConfig,
  isUsingDefaultAdminPassword,
  signOutAdmin,
  updateAdminCredentials,
} from '../utils/adminAuth';
import { DEFAULT_ACCENT_COLOR } from '../utils/themeAccent';
import {
  formatIDR,
  getTodayISO,
  normalizeWhatsAppNumber,
} from '../utils/format';

type SettingsTab = 'studio' | 'catalog' | 'security' | 'whatsapp' | 'data';

const WA_VARIABLES = [
  '[Nama_Klien]',
  '[Nama_Studio]',
  '[Judul_Proyek]',
  '[Nama_Paket]',
  '[Total_Tagihan]',
  '[Sisa_Tagihan]',
  '[Tanggal_Deadline]',
  '[Periode_Tagihan]',
  '[Nominal_Tagihan]',
  '[Tanggal_Jatuh_Tempo]',
  '[Link_Tracking]',
  '[Link_Preview]',
  '[Link_Final]',
  '[Sisa_Revisi]',
  '[Detail_Rekening]',
];

export function SettingsPage() {
  const { openInstallModal } = useOutletContext<AppOutletContext>();
  const {
    settings,
    setTheme,
    setAccentColor,
    setCursorStyle,
    updateStudioProfile,
    savePackage,
    deletePackage,
    saveAddon,
    deleteAddon,
    resetCatalogToDefault,
    updateWhatsAppTemplates,
    cloudSyncStatus,
    lastSyncedAt,
    detectedCloudEnvKeys,
    syncWithCloudNow,
    createSyncCode,
    applySyncCode,
    exportDataJSON,
    importDataJSON,
    resetToSeedData,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<SettingsTab>('studio');

  const [namaStudio, setNamaStudio] = useState(settings.studio.namaStudio);
  const [tagline, setTagline] = useState(settings.studio.tagline);
  const [whatsappEditor, setWhatsappEditor] = useState(
    settings.studio.whatsappEditor
  );
  const [detailRekening, setDetailRekening] = useState(
    settings.studio.detailRekening
  );

  const [waTemplates, setWaTemplates] = useState<WhatsAppTemplate[]>(
    settings.whatsappTemplates
  );

  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<PackageItem | null>(null);
  const [pkgNama, setPkgNama] = useState('');
  const [pkgRasio, setPkgRasio] = useState<AspectRatio>('9:16');
  const [pkgDeskripsi, setPkgDeskripsi] = useState('');
  const [pkgEstimasi, setPkgEstimasi] = useState('');
  const [pkgKuota, setPkgKuota] = useState(2);
  const [pkgHarga, setPkgHarga] = useState(150000);

  const [addonModalOpen, setAddonModalOpen] = useState(false);
  const [editingAddon, setEditingAddon] = useState<AddonItem | null>(null);
  const [addonNama, setAddonNama] = useState('');
  const [addonTipe, setAddonTipe] = useState<AddonPriceType>('fixed');
  const [addonNilai, setAddonNilai] = useState(50000);
  const [addonSatuan, setAddonSatuan] = useState('proyek');
  const [addonSupportsQty, setAddonSupportsQty] = useState(false);

  const [confirmReset, setConfirmReset] = useState(false);
  const [syncCodeInput, setSyncCodeInput] = useState('');
  const [copiedSyncCode, setCopiedSyncCode] = useState(false);

  // Admin Security Credentials State
  const [adminUserDisplay, setAdminUserDisplay] = useState(
    () => getAdminAuthConfig().username
  );
  const [isDefaultPass, setIsDefaultPass] = useState(() =>
    isUsingDefaultAdminPassword()
  );
  const [currentAdminPass, setCurrentAdminPass] = useState('');
  const [newAdminUser, setNewAdminUser] = useState(
    () => getAdminAuthConfig().username
  );
  const [newAdminPass, setNewAdminPass] = useState('');
  const [confirmAdminPass, setConfirmAdminPass] = useState('');
  const [savingAdminAuth, setSavingAdminAuth] = useState(false);

  useEffect(() => {
    setNamaStudio(settings.studio.namaStudio);
    setTagline(settings.studio.tagline);
    setWhatsappEditor(settings.studio.whatsappEditor);
    setDetailRekening(settings.studio.detailRekening);
    setWaTemplates(settings.whatsappTemplates);
  }, [settings]);

  const handleSaveStudio = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaStudio.trim()) {
      showToast('Nama studio wajib diisi.', 'error');
      return;
    }
    updateStudioProfile({
      ...settings.studio,
      namaStudio: namaStudio.trim(),
      tagline: tagline.trim(),
      whatsappEditor: normalizeWhatsAppNumber(whatsappEditor),
      detailRekening: detailRekening.trim(),
    });
  };

  const openPkgModal = (pkg?: PackageItem) => {
    if (pkg) {
      setEditingPkg(pkg);
      setPkgNama(pkg.nama);
      setPkgRasio(pkg.rasioDefault);
      setPkgDeskripsi(pkg.deskripsiRasioDurasi);
      setPkgEstimasi(pkg.estimasiHari);
      setPkgKuota(pkg.kuotaRevisi);
      setPkgHarga(pkg.harga);
    } else {
      setEditingPkg(null);
      setPkgNama('');
      setPkgRasio('9:16');
      setPkgDeskripsi('9:16 (60 dtk)');
      setPkgEstimasi('3–5 Hari');
      setPkgKuota(2);
      setPkgHarga(250000);
    }
    setPkgModalOpen(true);
  };

  const handleSavePkg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgNama.trim()) return;
    savePackage({
      id: editingPkg?.id,
      nama: pkgNama.trim(),
      rasioDefault: pkgRasio,
      deskripsiRasioDurasi: pkgDeskripsi.trim() || pkgRasio,
      estimasiHari: pkgEstimasi.trim() || '3 Hari',
      kuotaRevisi: Math.max(0, pkgKuota),
      harga: Math.max(0, pkgHarga),
    });
    setPkgModalOpen(false);
  };

  const openAddonModal = (addon?: AddonItem) => {
    if (addon) {
      setEditingAddon(addon);
      setAddonNama(addon.nama);
      setAddonTipe(addon.tipeHarga);
      setAddonNilai(addon.nilai);
      setAddonSatuan(addon.satuan);
      setAddonSupportsQty(Boolean(addon.supportsQty));
    } else {
      setEditingAddon(null);
      setAddonNama('');
      setAddonTipe('fixed');
      setAddonNilai(50000);
      setAddonSatuan('proyek');
      setAddonSupportsQty(false);
    }
    setAddonModalOpen(true);
  };

  const handleSaveAddon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addonNama.trim()) return;
    saveAddon({
      id: editingAddon?.id,
      nama: addonNama.trim(),
      tipeHarga: addonTipe,
      nilai: Math.max(0, addonNilai),
      satuan: addonSatuan.trim() || 'proyek',
      supportsQty: addonTipe === 'fixed' ? addonSupportsQty : false,
    });
    setAddonModalOpen(false);
  };

  const handleExportJSON = () => {
    const json = exportDataJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ruma-diary-studio-backup-${getTodayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('File backup JSON berhasil diunduh.', 'success');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importDataJSON(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleUpdateAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newAdminPass !== confirmAdminPass) {
      showToast('Konfirmasi kata sandi baru tidak cocok.', 'error');
      return;
    }
    setSavingAdminAuth(true);
    const res = await updateAdminCredentials({
      currentPassword: currentAdminPass,
      newUsername: newAdminUser,
      newPassword: newAdminPass,
    });
    setSavingAdminAuth(false);

    if (!res.ok) {
      showToast(res.error || 'Gagal memperbarui kredensial admin.', 'error');
      return;
    }

    const updatedCfg = getAdminAuthConfig();
    setAdminUserDisplay(updatedCfg.username);
    setNewAdminUser(updatedCfg.username);
    setIsDefaultPass(isUsingDefaultAdminPassword());
    setCurrentAdminPass('');
    setNewAdminPass('');
    setConfirmAdminPass('');
    showToast('Username & kata sandi Administrator berhasil diperbarui.', 'success');
  };

  const SETTINGS_TABS: {
    value: SettingsTab;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      value: 'studio',
      label: 'Profil & Tema',
      icon: <Building2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />,
    },
    {
      value: 'catalog',
      label: 'Pricelist',
      icon: <Package className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />,
    },
    {
      value: 'security',
      label: 'Keamanan',
      icon: <ShieldCheck className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />,
    },
    {
      value: 'whatsapp',
      label: 'Template WA',
      icon: <MessageSquareText className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />,
    },
    {
      value: 'data',
      label: 'Data & Backup',
      icon: <Database className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />,
    },
  ];

  const inputClass =
    'w-full rounded-[10px] liquid-input px-3.5 py-2.5 text-[16px] sm:text-[14px] placeholder:text-[var(--label-tertiary)]';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6 max-w-4xl"
    >
      {/* Header */}
      <div>
        <p className="text-[13px] font-medium text-[var(--label-secondary)]">
          Konfigurasi studio, tema warna, pricelist, keamanan admin, template pesan & backup
        </p>
        <h1 className="text-[28px] sm:text-[36px] font-semibold tracking-tight text-[var(--label-primary)] leading-tight mt-0.5">
          Pengaturan
        </h1>
      </div>

      {/* Mobile: 2-Column Pill Grid (Zero clipped labels!) | Desktop: Apple Segmented Control */}
      <div className="md:hidden grid grid-cols-2 gap-2" role="tablist" aria-label="Menu pengaturan">
        {SETTINGS_TABS.map((tab) => {
          const active = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.value)}
              className={`min-h-[44px] px-3 py-2 rounded-[12px] inline-flex items-center justify-center gap-2 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-accent-solid text-white shadow-sm'
                  : 'liquid-btn-glass text-[var(--label-secondary)]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="hidden md:block">
        <SegmentedControl
          layoutId="settings-tabs"
          value={activeTab}
          onChange={setActiveTab}
          options={SETTINGS_TABS}
        />
      </div>

      {/* TAB 1: Profil Studio & Tema */}
      {activeTab === 'studio' && (
        <div className="space-y-6">
          <InsetGroup
            title="Tampilan & Warna Tema"
            footer="Warna tema dan mode terang/gelap langsung diterapkan ke seluruh tombol, navigasi, grafik 3D, serta ruang kerja dan tersimpan otomatis."
          >
            <div className="relative z-10 px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-[14px] font-semibold text-[var(--label-primary)]">
                  Mode Tema
                </div>
                <div className="text-xs text-[var(--label-secondary)] mt-0.5">
                  Pilih tema Terang, Gelap, atau Otomatis sesuai sistem.
                </div>
              </div>
              <SegmentedControl<ThemeMode>
                layoutId="settings-theme-mode"
                size="sm"
                value={settings.theme || 'system'}
                onChange={setTheme}
                options={[
                  {
                    value: 'light',
                    label: 'Terang',
                    icon: <Sun className="w-3.5 h-3.5" strokeWidth={1.75} />,
                  },
                  {
                    value: 'dark',
                    label: 'Gelap',
                    icon: <Moon className="w-3.5 h-3.5" strokeWidth={1.75} />,
                  },
                  {
                    value: 'system',
                    label: 'Otomatis',
                    icon: <Monitor className="w-3.5 h-3.5" strokeWidth={1.75} />,
                  },
                ]}
              />
            </div>

            <div className="relative z-10 px-4 sm:px-5 py-5 space-y-3.5">
              <div>
                <div className="text-[14px] font-semibold text-[var(--label-primary)]">
                  Warna Tema
                </div>
                <div className="text-xs text-[var(--label-secondary)] mt-0.5">
                  Pilih warna aksen preset atau masukkan kode Hex kustom sesuai karakter studio Anda.
                </div>
              </div>
              <ThemeColorPicker
                value={settings.accentColor || DEFAULT_ACCENT_COLOR}
                onChange={setAccentColor}
              />
            </div>

            <div className="relative z-10 px-4 sm:px-5 py-5 space-y-3.5">
              <div>
                <div className="text-[14px] font-semibold text-[var(--label-primary)]">
                  Gaya Kursor Unik (Desktop)
                </div>
                <div className="text-xs text-[var(--label-secondary)] mt-0.5">
                  Pilih karakter kursor lucu yang mengikuti warna tema Anda. Otomatis nonaktif pada layar sentuh HP & mode kurangi gerak.
                </div>
              </div>

              <div
                role="radiogroup"
                aria-label="Pilihan gaya kursor studio"
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              >
                {(
                  [
                    {
                      value: 'studio-buddy' as CursorStyle,
                      label: 'Studio Buddy',
                      desc: 'Maskot mochi lucu bermata interaktif & berkedip',
                    },
                    {
                      value: 'cat-mouse' as CursorStyle,
                      label: 'Kucing Kejar Tikus',
                      desc: 'Tikus lincah di ujung kursor dikejar kucing ala Tom & Jerry',
                    },
                    {
                      value: 'spark-wand' as CursorStyle,
                      label: 'Kuas Bintang',
                      desc: 'Stylus kreatif dengan jejak geometris warna tema',
                    },
                    {
                      value: 'default' as CursorStyle,
                      label: 'Standar Sistem',
                      desc: 'Gunakan kursor bawaan macOS / Windows',
                    },
                  ] as const
                ).map((opt) => {
                  const active = (settings.cursorStyle || 'studio-buddy') === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setCursorStyle(opt.value)}
                      className={`min-h-[60px] rounded-[16px] px-3.5 py-3 flex items-center gap-3 text-left transition-all ${
                        active
                          ? 'border-2 border-[#1D1D1F] dark:border-white bg-[var(--surface-well)] shadow-sm'
                          : 'border border-[var(--border-hairline)] bg-[var(--surface-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-10 w-10 rounded-[11px] bg-[var(--surface-solid)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0"
                      >
                        {opt.value === 'studio-buddy' && (
                          <svg width="26" height="26" viewBox="0 0 36 36" fill="none">
                            <rect x="3" y="4" width="30" height="28" rx="11" fill="var(--accent-raw, #10B981)" />
                            <circle cx="13" cy="17" r="2.8" fill="#FFFFFF" />
                            <circle cx="23" cy="17" r="2.8" fill="#FFFFFF" />
                            <circle cx="13.8" cy="17" r="1.4" fill="#16181D" />
                            <circle cx="23.8" cy="17" r="1.4" fill="#16181D" />
                            <path d="M15.5 22.5C17 24 19 24 20.5 22.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
                          </svg>
                        )}
                        {opt.value === 'cat-mouse' && (
                          <svg width="32" height="26" viewBox="0 0 44 34" fill="none">
                            {/* Mini Cat chasing mini Mouse preview */}
                            <path d="M7 12L6 5L12 9Z" fill="#475569" />
                            <path d="M13 10L17 5L19 12Z" fill="#475569" />
                            <circle cx="13" cy="17" r="7.5" fill="#64748B" />
                            <ellipse cx="15.5" cy="19.5" rx="4.2" ry="3" fill="#F8FAFC" />
                            <circle cx="13.5" cy="15.5" r="1.6" fill="#FEF08A" />
                            <circle cx="17" cy="15.5" r="1.5" fill="#FEF08A" />
                            <circle cx="14.1" cy="15.5" r="0.8" fill="#0F172A" />
                            <circle cx="17.5" cy="15.5" r="0.8" fill="#0F172A" />
                            <path d="M8.5 23Q13 25.5 17.5 23" stroke="var(--accent-raw, #10B981)" strokeWidth="2.4" strokeLinecap="round" />
                            {/* Mini Mouse ahead */}
                            <circle cx="32" cy="16" r="3" fill="#D97706" />
                            <circle cx="32" cy="16" r="1.5" fill="#FDA4AF" />
                            <ellipse cx="32" cy="22" rx="5.8" ry="3.8" fill="#C26A1B" />
                            <circle cx="39" cy="21.5" r="1.4" fill="#FB7185" />
                            <circle cx="35.5" cy="20.8" r="1" fill="#16181D" />
                          </svg>
                        )}
                        {opt.value === 'spark-wand' && (
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                            <path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z" fill="var(--accent-raw, #10B981)" />
                          </svg>
                        )}
                        {opt.value === 'default' && (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                            <path d="M5 3L19 12L12.5 13.8L9.5 20L5 3Z" fill="currentColor" className="text-[var(--label-secondary)]" />
                          </svg>
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[var(--label-primary)] truncate">
                          {opt.label}
                        </div>
                        <div className="text-xs text-[var(--label-secondary)] leading-snug mt-0.5">
                          {opt.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative z-10 px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-[14px] font-semibold text-[var(--label-primary)]">
                  Aplikasi Mobile (iOS & Android)
                </div>
                <div className="text-xs text-[var(--label-secondary)] mt-0.5">
                  Pasang Ruma Diary Studio ke Home Screen HP agar terbuka layar penuh seperti aplikasi native.
                </div>
              </div>
              <button
                type="button"
                onClick={openInstallModal}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] sm:min-h-0 rounded-[10px] liquid-btn-primary text-xs font-semibold cursor-pointer shrink-0"
              >
                <Smartphone className="w-4 h-4" strokeWidth={1.85} />
                <span>Panduan & Install</span>
              </button>
            </div>
          </InsetGroup>

          <form onSubmit={handleSaveStudio} className="space-y-5">
            <InsetGroup
              title="Identitas Studio"
              footer="Nama studio, kontak WhatsApp, dan detail rekening akan tampil otomatis di Sidebar, Invoice, Template WhatsApp, serta Halaman Tracking Klien."
            >
              <div className="relative z-10 p-4 sm:p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                    Nama Studio
                  </label>
                  <input
                    type="text"
                    value={namaStudio}
                    onChange={(e) => setNamaStudio(e.target.value)}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                    Tagline / Spesialisasi
                  </label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                    Nomor WhatsApp Editor (Format 628xxx)
                  </label>
                  <input
                    type="tel"
                    value={whatsappEditor}
                    onChange={(e) => setWhatsappEditor(e.target.value)}
                    className={`${inputClass} tabular-nums`}
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                    Detail Rekening Bank (untuk Invoice & WA Tagihan)
                  </label>
                  <input
                    type="text"
                    value={detailRekening}
                    onChange={(e) => setDetailRekening(e.target.value)}
                    placeholder="cth. BCA 8123456789 a.n. Nama Anda"
                    className={inputClass}
                  />
                </div>
              </div>
            </InsetGroup>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] sm:min-h-0 rounded-[10px] liquid-btn-primary text-[13px] font-semibold cursor-pointer"
              >
                <Save className="w-4 h-4" strokeWidth={1.75} />
                <span>Simpan Profil Studio</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: Paket & Add-on */}
      {activeTab === 'catalog' && (
        <div className="space-y-6">
          <div className="liquid-glass rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-[var(--label-primary)]">
                Ruma Diary · Photo & Video Remote Partner Price List
              </div>
              <p className="text-xs text-[var(--label-secondary)] mt-0.5">
                White-Label Partner Rate · File HD via Google Drive
              </p>
            </div>
            <button
              type="button"
              onClick={resetCatalogToDefault}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[10px] liquid-btn-glass text-xs font-semibold text-[var(--label-secondary)] hover:text-[var(--label-primary)] shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Sinkron Pricelist Resmi</span>
            </button>
          </div>

          <InsetGroup
            title="Pricelist Paket (Tier 1 - Tier 5)"
            action={
              <button
                type="button"
                onClick={() => openPkgModal()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Tambah Paket</span>
              </button>
            }
          >
            {settings.packages.map((pkg) => (
              <div
                key={pkg.id}
                className="relative z-10 px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[14px] font-semibold text-[var(--label-primary)] leading-snug">
                    {pkg.nama}
                  </div>
                  <div className="text-xs text-[var(--label-secondary)] mt-1 leading-relaxed">
                    {pkg.deskripsiRasioDurasi}
                  </div>
                  <div className="text-xs text-[var(--label-tertiary)] mt-1 tabular-nums">
                    Est. {pkg.estimasiHari} · Revisi {pkg.kuotaRevisi}x
                  </div>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--border-subtle)] shrink-0">
                  <span className="text-[15px] font-bold text-accent tabular-nums">
                    {formatIDR(pkg.harga)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openPkgModal(pkg)}
                      aria-label={`Edit ${pkg.nama}`}
                      className="h-10 w-10 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-[10px] liquid-btn-glass text-[var(--label-secondary)] cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePackage(pkg.id)}
                      aria-label={`Hapus ${pkg.nama}`}
                      className="h-10 w-10 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-[10px] liquid-btn-glass text-[var(--label-secondary)] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </InsetGroup>

          <InsetGroup
            title="Daftar Add-on Layanan"
            action={
              <button
                type="button"
                onClick={() => openAddonModal()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Tambah Add-on</span>
              </button>
            }
          >
            {settings.addons.map((addon) => (
              <div
                key={addon.id}
                className="relative z-10 px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[14px] font-semibold text-[var(--label-primary)] leading-snug">
                    {addon.nama}
                  </div>
                  <div className="text-xs text-[var(--label-secondary)] mt-1 tabular-nums leading-relaxed">
                    {addon.tipeHarga === 'percentage'
                      ? `+${addon.nilai}% dari harga paket dasar`
                      : `${formatIDR(addon.nilai)} / ${addon.satuan}${
                          addon.supportsQty ? ' (mendukung jumlah qty)' : ''
                        }`}
                  </div>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--border-subtle)] shrink-0">
                  <span className="text-[15px] font-bold text-accent tabular-nums">
                    {addon.tipeHarga === 'percentage'
                      ? `+${addon.nilai}%`
                      : formatIDR(addon.nilai)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openAddonModal(addon)}
                      aria-label={`Edit ${addon.nama}`}
                      className="h-10 w-10 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-[10px] liquid-btn-glass text-[var(--label-secondary)] cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAddon(addon.id)}
                      aria-label={`Hapus ${addon.nama}`}
                      className="h-10 w-10 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-[10px] liquid-btn-glass text-[var(--label-secondary)] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </InsetGroup>
        </div>
      )}

      {/* TAB: Keamanan Administrator */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          <InsetGroup
            title="Status Akses Administrator"
            footer="Halaman tracking klien (/track/...) dan tautan invoice publik (/invoice/view) tetap dapat dibuka klien tanpa login."
          >
            <div className="relative z-10 px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="h-10 w-10 rounded-[12px] bg-accent-soft text-accent flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" strokeWidth={1.9} />
                </div>
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-[var(--label-primary)]">
                    Login Aktif: <span className="text-accent">{adminUserDisplay}</span>
                  </div>
                  <p className="text-xs text-[var(--label-secondary)] mt-0.5 leading-relaxed">
                    {isDefaultPass
                      ? 'Anda masih memakai kata sandi bawaan. Disarankan menggantinya di bawah agar akses hanya diketahui oleh Anda.'
                      : 'Kredensial khusus aktif dan tersimpan terenkripsi (SHA-256) terpisah dari data klien & proyek.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={signOutAdmin}
                className="min-h-[44px] sm:min-h-[40px] px-4 rounded-[10px] liquid-btn-glass inline-flex items-center justify-center gap-2 text-xs font-semibold text-rose-600 dark:text-rose-400 shrink-0"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" strokeWidth={1.9} />
                <span>Kunci & Keluar</span>
              </button>
            </div>
          </InsetGroup>

          <form onSubmit={handleUpdateAdminAuth}>
            <InsetGroup
              title="Ubah Username & Kata Sandi Administrator"
              footer="Mengubah username atau kata sandi tidak memengaruhi data klien, proyek, maupun invoice yang sudah tersimpan."
            >
              <div className="relative z-10 p-4 sm:p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                    Kata Sandi Saat Ini *
                  </label>
                  <div className="relative">
                    <Lock
                      aria-hidden="true"
                      className="w-4 h-4 text-[var(--label-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={1.85}
                    />
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      value={currentAdminPass}
                      onChange={(e) => setCurrentAdminPass(e.target.value)}
                      placeholder="Masukkan kata sandi saat ini"
                      className={`${inputClass} pl-10`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                      Username Administrator Baru *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      autoCapitalize="none"
                      value={newAdminUser}
                      onChange={(e) => setNewAdminUser(e.target.value)}
                      placeholder="cth. firdausi"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                      Kata Sandi Baru (Min. 6 Karakter) *
                    </label>
                    <div className="relative">
                      <KeyRound
                        aria-hidden="true"
                        className="w-4 h-4 text-[var(--label-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        strokeWidth={1.85}
                      />
                      <input
                        type="password"
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={newAdminPass}
                        onChange={(e) => setNewAdminPass(e.target.value)}
                        placeholder="Buat kata sandi baru"
                        className={`${inputClass} pl-10`}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                    Konfirmasi Kata Sandi Baru *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmAdminPass}
                    onChange={(e) => setConfirmAdminPass(e.target.value)}
                    placeholder="Ketik ulang kata sandi baru"
                    className={inputClass}
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingAdminAuth}
                    className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 rounded-[10px] liquid-btn-primary text-[13px] font-semibold"
                  >
                    <Save className="w-4 h-4" aria-hidden="true" strokeWidth={1.85} />
                    <span>
                      {savingAdminAuth ? 'Menyimpan...' : 'Simpan Kredensial Admin'}
                    </span>
                  </button>
                </div>
              </div>
            </InsetGroup>
          </form>
        </div>
      )}

      {/* TAB 3: Template WhatsApp */}
      {activeTab === 'whatsapp' && (
        <div className="space-y-5">
          <div className="liquid-glass rounded-2xl p-4 space-y-2.5">
            <div className="text-xs font-semibold text-[var(--label-secondary)]">
              Variabel Otomatis yang Tersedia (klik untuk menyalin):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {WA_VARIABLES.map((token) => (
                <button
                  key={token}
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(token);
                    showToast(`Variabel ${token} disalin.`);
                  }}
                  className="px-2.5 py-1.5 rounded-[8px] liquid-btn-glass text-xs font-mono cursor-pointer"
                >
                  {token}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {waTemplates.map((tpl, idx) => (
              <InsetGroup key={tpl.key} title={`${idx + 1}. ${tpl.label}`}>
                <div className="relative z-10 p-4 sm:p-5 space-y-2">
                  <p className="text-xs text-[var(--label-secondary)]">
                    {tpl.deskripsi}
                  </p>
                  <textarea
                    rows={4}
                    value={tpl.isi}
                    onChange={(e) => {
                      const next = waTemplates.map((item) =>
                        item.key === tpl.key
                          ? { ...item, isi: e.target.value }
                          : item
                      );
                      setWaTemplates(next);
                    }}
                    className={inputClass}
                  />
                </div>
              </InsetGroup>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => updateWhatsAppTemplates(waTemplates)}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] sm:min-h-0 rounded-[10px] liquid-btn-primary text-[13px] font-semibold cursor-pointer"
            >
              <Save className="w-4 h-4" strokeWidth={1.75} />
              <span>Simpan Semua Template</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: Manajemen Data & Sinkronisasi Desktop <-> Mobile */}
      {activeTab === 'data' && (
        <div className="space-y-6">
          <InsetGroup
            title="Sinkronisasi Desktop & Mobile (Cloud & Transfer Instan)"
            footer="Data klien, proyek, dan invoice Anda tersimpan lokal di browser. Hubungkan Upstash Redis (Gratis) di Vercel Storage agar Desktop & Mobile sinkron otomatis, atau gunakan Kode Transfer Instan di bawah."
          >
            {/* Live Cloud Status Row */}
            <div className="relative z-10 px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`h-10 w-10 rounded-[12px] flex items-center justify-center shrink-0 ${
                    cloudSyncStatus === 'synced'
                      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                      : 'bg-accent-soft text-accent'
                  }`}
                >
                  {cloudSyncStatus === 'synced' || cloudSyncStatus === 'syncing' ? (
                    <Cloud className="w-5 h-5" aria-hidden="true" strokeWidth={1.9} />
                  ) : (
                    <CloudOff className="w-5 h-5" aria-hidden="true" strokeWidth={1.9} />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-[var(--label-primary)]">
                    {cloudSyncStatus === 'synced'
                      ? 'Cloud Sync Aktif (Desktop & Mobile Otomatis)'
                      : cloudSyncStatus === 'syncing'
                        ? 'Menyinkronkan data dengan cloud...'
                        : cloudSyncStatus === 'error'
                          ? 'Sinkronisasi cloud tertunda'
                          : 'Mode Penyimpanan Lokal (Per Perangkat)'}
                  </div>
                  <p className="text-xs text-[var(--label-secondary)] mt-0.5 leading-relaxed">
                    {cloudSyncStatus === 'synced' && lastSyncedAt
                      ? `Terakhir sinkron: ${new Date(lastSyncedAt).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}. Perubahan di laptop otomatis muncul di HP.`
                      : 'Karena localStorage terpisah di tiap perangkat, data yang ditambah di PC belum otomatis muncul di HP sampai database cloud diaktifkan di Vercel Storage (Upstash Redis gratis).'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void syncWithCloudNow()}
                disabled={cloudSyncStatus === 'syncing'}
                className="min-h-[44px] sm:min-h-[40px] px-4 rounded-[10px] liquid-btn-glass inline-flex items-center justify-center gap-2 text-xs font-semibold text-accent shrink-0"
              >
                <RefreshCw
                  className={`w-4 h-4 ${cloudSyncStatus === 'syncing' ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                  strokeWidth={1.9}
                />
                <span>Cek & Sinkronkan</span>
              </button>
            </div>

            {cloudSyncStatus !== 'synced' && (
              <div className="relative z-10 px-4 sm:px-5 py-3.5 bg-[var(--surface-secondary)] text-xs text-[var(--label-secondary)] leading-relaxed space-y-1.5">
                <div className="font-semibold text-[var(--label-primary)]">
                  Aktifkan Sinkronisasi Otomatis Gratis di Vercel (2 Menit):
                </div>
                <p>
                  1. Buka dashboard proyek <strong>rumadiary</strong> di Vercel -&gt; tab <strong>Storage</strong> -&gt; klik <strong>Create Database</strong> -&gt; pilih <strong>Upstash Redis (Free)</strong> -&gt; <strong>Connect</strong> (centang Production).
                </p>
                <p>
                  2. Masuk tab <strong>Deployments</strong> -&gt; klik menu (<code>...</code>) -&gt; <strong>Redeploy</strong> 1 kali agar environment variable aktif di <code>/api/studio-data</code>.
                </p>
                {detectedCloudEnvKeys.length > 0 && (
                  <p className="pt-1 text-[11px] text-accent font-medium">
                    Terdeteksi variabel storage di server: {detectedCloudEnvKeys.join(', ')} (belum berisi pasangan REST URL + REST TOKEN Upstash).
                  </p>
                )}
              </div>
            )}

            {/* Instant Device-to-Device Transfer Code (works right now without server setup!) */}
            <div className="relative z-10 px-4 sm:px-5 py-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-[14px] font-semibold text-[var(--label-primary)]">
                    Transfer Instan (Laptop ke HP / Sebaliknya)
                  </div>
                  <div className="text-xs text-[var(--label-secondary)] mt-0.5">
                    Salin kode transfer dari Desktop (mis. kirim ke chat WA pribadi), lalu tempel di HP untuk memindahkan seluruh klien & proyek dalam 1 klik.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const code = createSyncCode();
                    navigator.clipboard?.writeText(code);
                    setCopiedSyncCode(true);
                    showToast('Kode sinkronisasi disalin! Tempel di perangkat tujuan.', 'success');
                    window.setTimeout(() => setCopiedSyncCode(false), 2600);
                  }}
                  className="min-h-[44px] sm:min-h-[40px] px-4 rounded-[10px] liquid-btn-primary inline-flex items-center justify-center gap-2 text-xs font-semibold shrink-0"
                >
                  {copiedSyncCode ? (
                    <Check className="w-4 h-4" aria-hidden="true" strokeWidth={2.2} />
                  ) : (
                    <Copy className="w-4 h-4" aria-hidden="true" strokeWidth={1.9} />
                  )}
                  <span>{copiedSyncCode ? 'Kode Disalin' : 'Salin Kode Transfer'}</span>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={syncCodeInput}
                  onChange={(e) => setSyncCodeInput(e.target.value)}
                  placeholder="Tempel kode RUMA-SYNC-V1:... dari perangkat lain di sini"
                  aria-label="Kode transfer sinkronisasi"
                  className="flex-1 min-w-0 min-h-[44px] rounded-[10px] liquid-input px-3.5 py-2 text-[14px] sm:text-xs font-mono placeholder:font-sans placeholder:text-[var(--label-tertiary)]"
                />
                <button
                  type="button"
                  disabled={!syncCodeInput.trim()}
                  onClick={() => {
                    const res = applySyncCode(syncCodeInput);
                    if (res.ok) setSyncCodeInput('');
                  }}
                  className="min-h-[44px] px-4 rounded-[10px] liquid-btn-glass text-xs font-semibold text-accent shrink-0"
                >
                  Terapkan Data
                </button>
              </div>
            </div>
          </InsetGroup>

          <InsetGroup
            title="Cadangkan & Pulihkan File JSON"
            footer="Simpan file backup .json secara berkala sebagai arsip cadangan offline."
          >
            <div className="relative z-10 px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-[14px] font-semibold text-[var(--label-primary)]">
                  Export Backup JSON
                </div>
                <div className="text-xs text-[var(--label-secondary)] mt-0.5">
                  Unduh seluruh database aplikasi ke dalam satu file `.json`.
                </div>
              </div>
              <button
                type="button"
                onClick={handleExportJSON}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] sm:min-h-0 rounded-[10px] liquid-btn-primary text-xs font-semibold cursor-pointer shrink-0"
              >
                <Download className="w-4 h-4" strokeWidth={1.75} />
                <span>Export JSON</span>
              </button>
            </div>

            <div className="relative z-10 px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-[14px] font-semibold text-[var(--label-primary)]">
                  Import Backup JSON
                </div>
                <div className="text-xs text-[var(--label-secondary)] mt-0.5">
                  Pulihkan data dari file backup `.json` sebelumnya (mendukung migrasi otomatis).
                </div>
              </div>
              <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] sm:min-h-0 rounded-[10px] liquid-btn-glass text-xs font-semibold cursor-pointer shrink-0">
                <Upload className="w-4 h-4" strokeWidth={1.75} />
                <span>Pilih File JSON</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </label>
            </div>
          </InsetGroup>

          <InsetGroup title="Zona Reset">
            <div className="relative z-10 px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-[14px] font-semibold text-rose-600 dark:text-rose-400">
                  Reset Semua Data (Kosongkan)
                </div>
                <div className="text-xs text-[var(--label-secondary)] mt-0.5">
                  Menghapus seluruh data proyek dan klien agar mulai bersih dari awal (0 data).
                </div>
              </div>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] sm:min-h-0 rounded-[10px] bg-rose-500/12 hover:bg-rose-500/18 text-xs font-semibold text-rose-700 dark:text-rose-300 transition cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Reset Data</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3.5 py-2 min-h-[44px] sm:min-h-0 rounded-[10px] liquid-btn-glass text-xs font-semibold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetToSeedData();
                      setConfirmReset(false);
                    }}
                    className="px-4 py-2 min-h-[44px] sm:min-h-0 rounded-[10px] bg-rose-600 text-xs font-semibold text-white cursor-pointer"
                  >
                    Ya, Reset Sekarang
                  </button>
                </div>
              )}
            </div>
          </InsetGroup>
        </div>
      )}

      {/* Package Add/Edit Modal */}
      <SheetModal
        open={pkgModalOpen}
        onClose={() => setPkgModalOpen(false)}
        variant="modal"
        maxWidthClass="max-w-lg"
        title={editingPkg ? 'Edit Paket' : 'Tambah Paket Baru'}
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPkgModalOpen(false)}
              className="px-4 py-2.5 min-h-[44px] sm:min-h-0 rounded-[10px] liquid-btn-glass text-[13px] font-medium cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              form="pkg-form"
              className="px-5 py-2.5 min-h-[44px] sm:min-h-0 rounded-[10px] liquid-btn-primary text-[13px] font-semibold cursor-pointer"
            >
              Simpan
            </button>
          </div>
        }
      >
        <form id="pkg-form" onSubmit={handleSavePkg} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
              Nama Paket *
            </label>
            <input
              type="text"
              value={pkgNama}
              onChange={(e) => setPkgNama(e.target.value)}
              className={inputClass}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                Rasio Default
              </label>
              <select
                value={pkgRasio}
                onChange={(e) => setPkgRasio(e.target.value as AspectRatio)}
                className={inputClass}
              >
                <option value="9:16">9:16</option>
                <option value="16:9">16:9</option>
                <option value="Mix">Mix</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                Estimasi Pengerjaan
              </label>
              <input
                type="text"
                value={pkgEstimasi}
                onChange={(e) => setPkgEstimasi(e.target.value)}
                placeholder="3–5 Hari"
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
              Deskripsi Rasio & Durasi
            </label>
            <input
              type="text"
              value={pkgDeskripsi}
              onChange={(e) => setPkgDeskripsi(e.target.value)}
              placeholder="1 Video Reels/TikTok maks. 60 dtk, Color Grading & Sound Design"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                Kuota Revisi
              </label>
              <input
                type="number"
                min={0}
                value={pkgKuota}
                onChange={(e) => setPkgKuota(Number(e.target.value))}
                className={`${inputClass} tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                Harga Dasar (IDR)
              </label>
              <input
                type="number"
                min={0}
                step={5000}
                value={pkgHarga}
                onChange={(e) => setPkgHarga(Number(e.target.value))}
                className={`${inputClass} tabular-nums`}
              />
            </div>
          </div>
        </form>
      </SheetModal>

      {/* Add-on Add/Edit Modal */}
      <SheetModal
        open={addonModalOpen}
        onClose={() => setAddonModalOpen(false)}
        variant="modal"
        maxWidthClass="max-w-lg"
        title={editingAddon ? 'Edit Add-on' : 'Tambah Add-on Baru'}
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddonModalOpen(false)}
              className="px-4 py-2.5 min-h-[44px] sm:min-h-0 rounded-[10px] liquid-btn-glass text-[13px] font-medium cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              form="addon-form"
              className="px-5 py-2.5 min-h-[44px] sm:min-h-0 rounded-[10px] liquid-btn-primary text-[13px] font-semibold cursor-pointer"
            >
              Simpan
            </button>
          </div>
        }
      >
        <form id="addon-form" onSubmit={handleSaveAddon} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
              Nama Add-on *
            </label>
            <input
              type="text"
              value={addonNama}
              onChange={(e) => setAddonNama(e.target.value)}
              className={inputClass}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                Tipe Harga
              </label>
              <select
                value={addonTipe}
                onChange={(e) => setAddonTipe(e.target.value as AddonPriceType)}
                className={inputClass}
              >
                <option value="fixed">Nominal Tetap (IDR)</option>
                <option value="percentage">Persentase (% Paket Dasar)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                {addonTipe === 'percentage' ? 'Persentase (%)' : 'Nominal (IDR)'}
              </label>
              <input
                type="number"
                min={0}
                value={addonNilai}
                onChange={(e) => setAddonNilai(Number(e.target.value))}
                className={`${inputClass} tabular-nums`}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
              Satuan (cth. item, foto, proyek)
            </label>
            <input
              type="text"
              value={addonSatuan}
              onChange={(e) => setAddonSatuan(e.target.value)}
              className={inputClass}
            />
          </div>
          {addonTipe === 'fixed' && (
            <label className="flex items-center gap-2.5 text-[13px] text-[var(--label-primary)] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={addonSupportsQty}
                onChange={(e) => setAddonSupportsQty(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent-emerald)]"
              />
              <span>Aktifkan penghitung jumlah (qty) saat memilih add-on</span>
            </label>
          )}
        </form>
      </SheetModal>
    </motion.div>
  );
}
