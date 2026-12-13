import { useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Cloud,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Receipt,
  Settings,
  ShieldCheck,
  Smartphone,
  Sun,
  Users,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Project, ThemeMode } from '../../types';
import { getAdminAuthConfig, signOutAdmin } from '../../utils/adminAuth';
import { ProjectFormSheet } from '../projects/ProjectFormSheet';
import { BrandLogo } from '../ui/BrandLogo';
import { CuteStudioCursor } from '../ui/CuteStudioCursor';
import { InstallAppModal, usePwaInstall } from '../ui/InstallAppPrompt';
import { LiquidBackdrop } from '../ui/LiquidBackdrop';
import { SheetModal } from '../ui/SheetModal';
import { StudioClock } from '../ui/StudioClock';
import { ToastContainer } from '../ui/Toast';
import { LiquidOrbNavBar, type LiquidNavSlot } from './LiquidOrbNavBar';

export interface AppOutletContext {
  openNewProject: () => void;
  openEditProject: (project: Project) => void;
  openInstallModal: () => void;
}

const NAV_ITEMS = [
  { to: '/', label: 'Ringkasan', mobileLabel: 'Beranda', icon: LayoutDashboard, end: true },
  { to: '/projects', label: 'Proyek', mobileLabel: 'Proyek', icon: FolderKanban, end: false },
  { to: '/invoices', label: 'Invoice', mobileLabel: 'Invoice', icon: Receipt, end: false },
  { to: '/finance', label: 'Keuangan', mobileLabel: 'Keuangan', icon: Wallet, end: false },
  { to: '/clients', label: 'Klien', mobileLabel: 'Klien', icon: Users, end: false },
  { to: '/settings', label: 'Pengaturan', mobileLabel: 'Setelan', icon: Settings, end: false },
];

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Terang', icon: Sun },
  { value: 'dark', label: 'Gelap', icon: Moon },
  { value: 'system', label: 'Auto', icon: Monitor },
];

export function AppShell() {
  const {
    settings,
    projects,
    clients,
    invoices,
    setTheme,
    cloudSyncStatus,
    syncWithCloudNow,
  } = useApp();
  const { isInstalled } = usePwaInstall();
  const location = useLocation();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const [collapsed, setCollapsed] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const adminUsername = getAdminAuthConfig().username;

  const activeProjectsCount = projects.filter(
    (p) => p.status !== 'Selesai / Arsip'
  ).length;
  const unpaidInvoicesCount = invoices.filter(
    (inv) => inv.status !== 'Lunas'
  ).length;

  const openNewProject = () => {
    setEditingProject(null);
    setFormOpen(true);
  };

  const openEditProject = (project: Project) => {
    setEditingProject(project);
    setFormOpen(true);
  };

  const openInstallModal = () => {
    setInstallOpen(true);
  };

  const handleSavedProject = (saved: Project, isNew: boolean) => {
    setFormOpen(false);
    setEditingProject(null);
    if (isNew && location.pathname !== '/projects') {
      navigate(`/projects/${saved.id}`);
    }
  };

  const cycleTheme = () => {
    const order: ThemeMode[] = ['light', 'dark', 'system'];
    const idx = order.indexOf(settings.theme || 'system');
    setTheme(order[(idx + 1) % order.length]);
  };

  const CurrentThemeIcon =
    settings.theme === 'dark'
      ? Moon
      : settings.theme === 'light'
        ? Sun
        : Monitor;

  const mobileNavSlots = useMemo<LiquidNavSlot[]>(
    () => [
      {
        id: 'home',
        label: 'Beranda',
        icon: LayoutDashboard,
        to: '/',
        ariaLabel: 'Beranda Studio',
      },
      {
        id: 'projects',
        label: 'Proyek',
        icon: FolderKanban,
        to: '/projects',
        ariaLabel: 'Daftar Proyek',
      },
      {
        id: 'add-project',
        label: 'Tambah',
        icon: Plus,
        onAction: openNewProject,
        isPrimaryAction: true,
        ariaLabel: 'Tambah Proyek Baru',
      },
      {
        id: 'invoices',
        label: 'Invoice',
        icon: Receipt,
        to: '/invoices',
        showDot: unpaidInvoicesCount > 0,
        ariaLabel: 'Invoice & Tagihan',
      },
      {
        id: 'finance',
        label: 'Keuangan',
        icon: Wallet,
        to: '/finance',
        ariaLabel: 'Database Keuangan',
      },
    ],
    [unpaidInvoicesCount]
  );

  const mobileActiveIndex = useMemo(() => {
    if (formOpen) return 2; // Orb hops cleanly into center "+" cradle when adding a project!
    if (location.pathname === '/') return 0;
    if (location.pathname.startsWith('/projects')) return 1;
    if (location.pathname.startsWith('/invoices')) return 3;
    if (location.pathname.startsWith('/finance')) return 4;
    return 2; // On /clients or /settings, center "+" orb shines cleanly
  }, [location.pathname, formOpen]);

  return (
    <div className="relative min-h-[100dvh] text-[var(--label-primary)] flex transition-colors">
      <LiquidBackdrop />

      {/* Desktop macOS Sequoia Vibrancy Sidebar (1 of 2 translucent chrome surfaces) */}
      <aside
        aria-label="Navigasi utama desktop"
        className={`no-print hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 apple-chrome-glass border-r z-30 transition-[width] duration-200 ease-out ${
          collapsed ? 'lg:w-[76px]' : 'lg:w-[252px]'
        }`}
      >
        {/* Brand Header + Collapse Control */}
        <div className={`pt-5 pb-4 ${collapsed ? 'px-3' : 'px-4'}`}>
          <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} gap-2`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandLogo
                size={36}
                accentColor={settings.accentColor}
                title={settings.studio.namaStudio}
                className="h-9 w-9 rounded-[10px] shadow-sm"
              />
              {!collapsed && (
                <div className="min-w-0">
                  <div className="text-[14px] font-bold tracking-tight text-[var(--label-primary)] truncate">
                    {settings.studio.namaStudio}
                  </div>
                  <div className="text-xs text-[var(--label-secondary)] truncate">
                    {settings.studio.tagline}
                  </div>
                </div>
              )}
            </div>

            {!collapsed && (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-expanded={!collapsed}
                aria-label="Lipat sidebar"
                title="Lipat sidebar"
                className="h-8 w-8 rounded-[9px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-[var(--label-secondary)] flex items-center justify-center shrink-0 transition-colors"
              >
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" strokeWidth={1.8} />
              </button>
            )}
          </div>

          {collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-expanded={!collapsed}
              aria-label="Perluas sidebar"
              title="Perluas sidebar"
              className="mt-3 w-full h-9 rounded-[9px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-[var(--label-secondary)] flex items-center justify-center transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" strokeWidth={1.8} />
            </button>
          )}

          <button
            type="button"
            onClick={openNewProject}
            aria-label="Tambah Proyek Baru"
            title={collapsed ? 'Tambah Proyek' : undefined}
            className={`mt-4 w-full min-h-[40px] flex items-center justify-center gap-2 rounded-[10px] liquid-btn-primary text-[13px] font-semibold ${
              collapsed ? 'px-0' : 'px-3.5'
            }`}
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" strokeWidth={2.2} />
            {!collapsed && <span>Tambah Proyek</span>}
          </button>
        </div>

        {/* Navigation Destinations */}
        <nav aria-label="Menu workspace" className="flex-1 px-2.5 space-y-1 overflow-y-auto">
          {!collapsed && (
            <div className="px-2.5 pb-1 text-xs font-medium text-[var(--label-tertiary)]">
              Workspace
            </div>
          )}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const badgeCount =
              item.to === '/projects'
                ? activeProjectsCount
                : item.to === '/invoices'
                  ? unpaidInvoicesCount
                  : item.to === '/clients'
                    ? clients.length
                    : null;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                aria-label={item.label}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `relative group flex items-center ${
                    collapsed ? 'justify-center px-0' : 'justify-between px-2.5'
                  } min-h-[44px] rounded-[13px] text-[14px] transition-colors ${
                    isActive
                      ? 'text-[var(--label-primary)] font-semibold'
                      : 'text-[var(--label-secondary)] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] hover:text-[var(--label-primary)] font-medium'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {/* Fluid Spring Liquid Backdrop Pill on Desktop */}
                    {isActive && (
                      <motion.span
                        layoutId="desktop-nav-pill"
                        aria-hidden="true"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0.01 }
                            : { type: 'spring', stiffness: 420, damping: 32 }
                        }
                        className="absolute inset-0 rounded-[13px] bg-black/[0.055] dark:bg-white/[0.09] border border-[var(--border-subtle)]"
                      />
                    )}
                    {/* Curved Edge Notch Accent */}
                    {isActive && (
                      <motion.span
                        layoutId="desktop-nav-notch"
                        aria-hidden="true"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0.01 }
                            : { type: 'spring', stiffness: 420, damping: 28 }
                        }
                        className="absolute left-0 top-2.5 bottom-2.5 w-[3.5px] rounded-r-full bg-[var(--accent-ring)]"
                      />
                    )}
                    <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                      <span className="relative flex h-8 w-8 items-center justify-center shrink-0">
                        {/* Signature Glossy 3D Burgundy Orb gliding smoothly across Desktop Nav */}
                        {isActive && (
                          <motion.span
                            layoutId="desktop-nav-orb"
                            aria-hidden="true"
                            transition={
                              prefersReducedMotion
                                ? { duration: 0.01 }
                                : { type: 'spring', stiffness: 380, damping: 24, mass: 0.85 }
                            }
                            className="absolute inset-0 rounded-full"
                            style={{
                              background:
                                'radial-gradient(circle at 30% 26%, color-mix(in srgb, var(--accent-glow-hex, #B60C27) 72%, #FFFFFF 28%) 0%, var(--accent-glow-hex, #B60C27) 38%, var(--accent-emerald, #500410) 88%)',
                              boxShadow:
                                '0 6px 14px -3px rgba(var(--accent-rgb), 0.55), inset 0 1.5px 3px rgba(255,255,255,0.36)',
                            }}
                          />
                        )}
                        <Icon
                          aria-hidden="true"
                          className={`relative z-10 w-[17px] h-[17px] transition-colors duration-150 ${
                            isActive
                              ? 'text-white'
                              : 'text-[var(--label-tertiary)] group-hover:text-[var(--label-primary)]'
                          }`}
                          strokeWidth={isActive ? 2.1 : 1.85}
                        />
                      </span>
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </div>
                    {!collapsed && badgeCount !== null && (
                      <span
                        className={`relative z-10 tabular-nums text-xs font-semibold px-2 py-0.5 rounded-full ${
                          isActive
                            ? 'bg-accent-soft text-accent'
                            : 'bg-[var(--surface-well)] text-[var(--label-secondary)]'
                        }`}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Studio Controls */}
        <div className={`p-3 border-t border-[var(--border-hairline)] space-y-2.5 ${collapsed ? 'flex flex-col items-center' : ''}`}>
          <StudioClock variant={collapsed ? 'sidebar-compact' : 'sidebar'} />

          {!isInstalled && (
            <button
              type="button"
              onClick={openInstallModal}
              aria-label="Install Aplikasi Mobile"
              title="Install Aplikasi Mobile"
              className={`min-h-[38px] flex items-center justify-center gap-2 rounded-[10px] liquid-btn-glass text-xs font-semibold text-accent ${
                collapsed ? 'w-10 px-0' : 'w-full px-3'
              }`}
            >
              <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" strokeWidth={1.85} />
              {!collapsed && <span>Install Aplikasi</span>}
            </button>
          )}

          {collapsed ? (
            <button
              type="button"
              onClick={cycleTheme}
              aria-label={`Ganti tema (saat ini ${settings.theme})`}
              title={`Tema: ${settings.theme}`}
              className="h-10 w-10 rounded-[10px] liquid-btn-glass flex items-center justify-center text-[var(--label-secondary)]"
            >
              <CurrentThemeIcon className="w-4 h-4" aria-hidden="true" strokeWidth={1.8} />
            </button>
          ) : (
            <div
              role="radiogroup"
              aria-label="Tema tampilan"
              className="grid grid-cols-3 gap-1 p-1 rounded-[10px] bg-[var(--surface-well)] border border-[var(--border-subtle)]"
            >
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = (settings.theme || 'system') === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setTheme(opt.value)}
                    className={`relative flex items-center justify-center gap-1 py-1.5 rounded-[8px] text-xs font-medium transition-colors ${
                      active
                        ? 'text-[var(--label-primary)] font-semibold'
                        : 'text-[var(--label-secondary)] hover:text-[var(--label-primary)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-theme-pill"
                        aria-hidden="true"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0.01 }
                            : { type: 'spring', stiffness: 460, damping: 32 }
                        }
                        className="absolute inset-0 rounded-[8px] bg-[var(--surface-solid)] shadow-sm"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1">
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.8} />
                      <span>{opt.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Lock / Sign Out Admin Control */}
          <button
            type="button"
            onClick={signOutAdmin}
            aria-label="Kunci Studio dan Keluar Administrator"
            title="Kunci Studio (Keluar Admin)"
            className={`min-h-[38px] flex items-center justify-center gap-2 rounded-[10px] liquid-btn-glass text-xs font-semibold text-[var(--label-secondary)] hover:text-rose-600 dark:hover:text-rose-400 ${
              collapsed ? 'w-10 px-0' : 'w-full px-3'
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" strokeWidth={1.85} />
            {!collapsed && <span>Kunci Studio</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Container */}
      <div
        className={`flex-1 min-w-0 flex flex-col min-h-[100dvh] transition-[padding] duration-200 ease-out ${
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-[252px]'
        }`}
      >
        {/* Pure Mobile Brand Banner Header (No crowded action buttons at top) */}
        <header className="no-print lg:hidden sticky top-0 z-30 apple-chrome-glass border-b pt-[env(safe-area-inset-top,0px)]">
          <div className="px-4 py-2.5 flex items-center justify-between gap-3">
            <NavLink
              to="/"
              className="flex items-center gap-3 min-w-0 flex-1 rounded-[10px]"
            >
              <BrandLogo
                size={38}
                accentColor={settings.accentColor}
                title={settings.studio.namaStudio}
                className="h-[38px] w-[38px] rounded-[11px] shadow-sm shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[16px] font-bold tracking-[-0.02em] text-[var(--label-primary)] leading-tight truncate">
                  {settings.studio.namaStudio}
                </div>
                <div className="mt-0.5 text-xs font-medium text-[var(--label-secondary)] leading-tight truncate">
                  {settings.studio.tagline}
                </div>
              </div>
            </NavLink>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu klien, pengaturan, dan utilitas studio"
              title="Menu Studio"
              className="min-h-[44px] px-3 rounded-[11px] liquid-btn-glass inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[var(--label-primary)] shrink-0"
            >
              <Menu className="w-4 h-4 shrink-0" aria-hidden="true" strokeWidth={2} />
              <span>Menu</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1320px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-[calc(8.75rem+env(safe-area-inset-bottom,0px))] lg:pb-10">
          <motion.div
            key={location.pathname}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
            }
          >
            <Outlet
              context={
                {
                  openNewProject,
                  openEditProject,
                  openInstallModal,
                } satisfies AppOutletContext
              }
            />
          </motion.div>
        </main>

        <footer className="no-print hidden lg:flex w-full max-w-[1320px] mx-auto px-8 py-5 border-t border-[var(--border-hairline)] items-center justify-between text-xs text-[var(--label-tertiary)]">
          <span>
            {settings.studio.namaStudio} · {settings.studio.tagline}
          </span>
          <span className="tabular-nums">{settings.studio.detailRekening}</span>
        </footer>
      </div>

      {/* Signature Mobile Liquid Curved-Notch + Parabolic Jumping 3D Burgundy Orb Dock */}
      <LiquidOrbNavBar slots={mobileNavSlots} activeIndex={mobileActiveIndex} />

      {/* Mobile Quick Utility & Settings Sheet (keeps mobile header uncluttered & breathable) */}
      <SheetModal
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        variant="modal"
        maxWidthClass="max-w-md"
        title="Menu & Utilitas Studio"
        subtitle={`${settings.studio.namaStudio} · ${settings.studio.tagline}`}
      >
        <div className="space-y-4">
          {/* Live Studio Clock + Focus Timer */}
          <StudioClock variant="sidebar" />

          {/* Mode Tema Switcher */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[var(--label-secondary)]">
              Mode Tampilan
            </div>
            <div
              role="radiogroup"
              aria-label="Tema tampilan mobile"
              className="grid grid-cols-3 gap-1.5 p-1 rounded-[12px] bg-[var(--surface-well)] border border-[var(--border-subtle)]"
            >
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = (settings.theme || 'system') === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setTheme(opt.value)}
                    className={`min-h-[42px] flex items-center justify-center gap-1.5 rounded-[9px] text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[var(--surface-solid)] text-[var(--label-primary)] shadow-sm'
                        : 'text-[var(--label-secondary)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.85} />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Actions (Clients, Sync & Settings 1 tap away) */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => {
                if (cloudSyncStatus === 'synced' || cloudSyncStatus === 'error') {
                  void syncWithCloudNow();
                } else {
                  setMobileMenuOpen(false);
                  navigate('/settings');
                }
              }}
              className="w-full min-h-[46px] px-4 rounded-[12px] liquid-btn-glass flex items-center justify-between text-[13px] font-semibold text-[var(--label-primary)]"
            >
              <span className="inline-flex items-center gap-2.5">
                <Cloud className="w-4 h-4 text-accent" aria-hidden="true" strokeWidth={1.9} />
                <span>Sinkronisasi Desktop & HP</span>
              </span>
              <span
                className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                  cloudSyncStatus === 'synced'
                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : 'bg-accent-soft text-accent'
                }`}
              >
                {cloudSyncStatus === 'synced'
                  ? 'Cloud Aktif'
                  : cloudSyncStatus === 'syncing'
                    ? 'Sinkron...'
                    : 'Mode Lokal'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/clients');
              }}
              className="w-full min-h-[46px] px-4 rounded-[12px] liquid-btn-glass flex items-center justify-between text-[13px] font-semibold text-[var(--label-primary)]"
            >
              <span className="inline-flex items-center gap-2.5">
                <Users className="w-4 h-4 text-accent" aria-hidden="true" strokeWidth={1.9} />
                <span>Daftar Klien & Vendor</span>
              </span>
              <span className="tabular-nums text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--surface-well)] text-[var(--label-secondary)]">
                {clients.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/settings');
              }}
              className="w-full min-h-[46px] px-4 rounded-[12px] liquid-btn-glass flex items-center justify-between text-[13px] font-semibold text-[var(--label-primary)]"
            >
              <span className="inline-flex items-center gap-2.5">
                <Settings className="w-4 h-4 text-accent" aria-hidden="true" strokeWidth={1.9} />
                <span>Pengaturan Studio, Tema & Pricelist</span>
              </span>
            </button>

            {!isInstalled && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openInstallModal();
                }}
                className="w-full min-h-[46px] px-4 rounded-[12px] liquid-btn-glass flex items-center justify-between text-[13px] font-semibold text-accent"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Smartphone className="w-4 h-4" aria-hidden="true" strokeWidth={1.9} />
                  <span>Install sebagai Aplikasi Mobile</span>
                </span>
              </button>
            )}
          </div>

          {/* Admin Session & Lock Action */}
          <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-accent shrink-0" aria-hidden="true" strokeWidth={1.9} />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--label-primary)] truncate">
                  Admin: {adminUsername}
                </div>
                <div className="text-xs text-[var(--label-tertiary)]">
                  Sesi Administrator aktif
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                signOutAdmin();
              }}
              className="min-h-[42px] px-3.5 rounded-[10px] liquid-btn-glass inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2} />
              <span>Kunci</span>
            </button>
          </div>
        </div>
      </SheetModal>

      {/* Global Centered Project Form Modal */}
      <ProjectFormSheet
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingProject(null);
        }}
        initialProject={editingProject}
        onSaved={handleSavedProject}
      />

      {/* PWA Install Modal (iOS & Android) */}
      <InstallAppModal open={installOpen} onClose={() => setInstallOpen(false)} />

      {/* Playful Studio Cursor Companion (desktop pointer devices) */}
      <CuteStudioCursor />

      <ToastContainer />
    </div>
  );
}
