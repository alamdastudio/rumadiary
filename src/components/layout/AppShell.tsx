import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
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

// Balanced 2-left + center "+" + 2-right mobile dock (5 total slots, true geometric center!)
const MOBILE_LEFT_NAV = [NAV_ITEMS[0], NAV_ITEMS[1]];
const MOBILE_RIGHT_NAV = [NAV_ITEMS[2], NAV_ITEMS[3]];

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Terang', icon: Sun },
  { value: 'dark', label: 'Gelap', icon: Moon },
  { value: 'system', label: 'Auto', icon: Monitor },
];

export function AppShell() {
  const { settings, projects, clients, invoices, setTheme } = useApp();
  const { isInstalled } = usePwaInstall();
  const location = useLocation();
  const navigate = useNavigate();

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

  return (
    <div className="relative min-h-screen text-[var(--label-primary)] flex transition-colors">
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
                    collapsed ? 'justify-center px-0' : 'justify-between px-3'
                  } min-h-[40px] rounded-[10px] text-[14px] transition-colors ${
                    isActive
                      ? 'bg-black/[0.065] dark:bg-white/[0.11] text-[var(--label-primary)] font-semibold'
                      : 'text-[var(--label-secondary)] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] hover:text-[var(--label-primary)] font-medium'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {/* Active marker survives both expanded & collapsed icon rail */}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[var(--accent-ring)]"
                      />
                    )}
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        aria-hidden="true"
                        className={`w-[18px] h-[18px] shrink-0 ${
                          isActive
                            ? 'text-accent'
                            : 'text-[var(--label-tertiary)] group-hover:text-[var(--label-primary)]'
                        }`}
                        strokeWidth={1.85}
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </div>
                    {!collapsed && badgeCount !== null && (
                      <span
                        className={`tabular-nums text-xs font-semibold px-2 py-0.5 rounded-full ${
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
                    className={`flex items-center justify-center gap-1 py-1.5 rounded-[8px] text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[var(--surface-solid)] text-[var(--label-primary)] font-semibold shadow-sm'
                        : 'text-[var(--label-secondary)] hover:text-[var(--label-primary)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.8} />
                    <span>{opt.label}</span>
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
        className={`flex-1 min-w-0 flex flex-col min-h-screen transition-[padding] duration-200 ease-out ${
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
                <div className="mt-0.5 text-[11px] font-medium text-[var(--label-secondary)] leading-tight truncate">
                  {settings.studio.tagline}
                </div>
              </div>
            </NavLink>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu klien, pengaturan, dan utilitas studio"
              title="Menu Studio"
              className="h-11 w-11 rounded-[11px] liquid-btn-glass flex items-center justify-center text-[var(--label-primary)] shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" strokeWidth={1.9} />
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1320px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-[calc(7.25rem+env(safe-area-inset-bottom,0px))] lg:pb-10">
          <Outlet
            context={
              {
                openNewProject,
                openEditProject,
                openInstallModal,
              } satisfies AppOutletContext
            }
          />
        </main>

        <footer className="no-print hidden lg:flex w-full max-w-[1320px] mx-auto px-8 py-5 border-t border-[var(--border-hairline)] items-center justify-between text-xs text-[var(--label-tertiary)]">
          <span>
            {settings.studio.namaStudio} · {settings.studio.tagline}
          </span>
          <span className="tabular-nums">{settings.studio.detailRekening}</span>
        </footer>
      </div>

      {/* Mobile iOS Docked Tab Bar with Elevated Center "+ Proyek" Action Button */}
      <nav
        aria-label="Navigasi bawah mobile"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 apple-chrome-glass border-t pb-safe shadow-[0_-8px_28px_-14px_rgba(15,23,42,0.22)]"
      >
        <div className="max-w-lg mx-auto px-2 pt-1.5 pb-1.5 grid grid-cols-5 items-end gap-1">
          {MOBILE_LEFT_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = item.end
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[50px] px-1 rounded-[12px] text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'bg-accent-soft text-accent font-semibold'
                    : 'text-[var(--label-secondary)]'
                }`}
              >
                <Icon
                  aria-hidden="true"
                  className="w-[19px] h-[19px]"
                  strokeWidth={isActive ? 2.15 : 1.75}
                />
                <span className="leading-none tracking-[-0.01em]">{item.mobileLabel}</span>
              </NavLink>
            );
          })}

          {/* Elevated Dead-Center Primary CTA: Tambah Proyek */}
          <div className="flex flex-col items-center justify-end -mt-6">
            <button
              type="button"
              onClick={openNewProject}
              aria-label="Tambah Proyek Baru"
              title="Tambah Proyek"
              className="h-[54px] w-[54px] rounded-[18px] liquid-btn-primary flex items-center justify-center ring-[3px] ring-[var(--bg-grouped)] shadow-[0_10px_24px_-6px_rgba(var(--accent-rgb),0.55)] active:scale-95 transition-transform"
            >
              <Plus className="w-6 h-6 text-white" aria-hidden="true" strokeWidth={2.4} />
            </button>
            <span className="mt-1 text-[10px] font-semibold text-accent leading-none tracking-[-0.01em]">
              Tambah
            </span>
          </div>

          {MOBILE_RIGHT_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = item.end
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
            const showDot = item.to === '/invoices' && unpaidInvoicesCount > 0;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[50px] px-1 rounded-[12px] text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'bg-accent-soft text-accent font-semibold'
                    : 'text-[var(--label-secondary)]'
                }`}
              >
                <div className="relative">
                  <Icon
                    aria-hidden="true"
                    className="w-[19px] h-[19px]"
                    strokeWidth={isActive ? 2.15 : 1.75}
                  />
                  {showDot && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-[var(--surface-solid)]"
                    />
                  )}
                </div>
                <span className="leading-none tracking-[-0.01em]">{item.mobileLabel}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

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

          {/* Quick Actions (Clients & Settings 1 tap away) */}
          <div className="space-y-2 pt-1">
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
                <div className="text-[11px] text-[var(--label-tertiary)]">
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
