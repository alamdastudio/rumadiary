import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  LayoutDashboard,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Receipt,
  Settings,
  Smartphone,
  Sun,
  Users,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Project, ThemeMode } from '../../types';
import { ProjectFormSheet } from '../projects/ProjectFormSheet';
import { BrandLogo } from '../ui/BrandLogo';
import { CuteStudioCursor } from '../ui/CuteStudioCursor';
import { InstallAppModal, usePwaInstall } from '../ui/InstallAppPrompt';
import { LiquidBackdrop } from '../ui/LiquidBackdrop';
import { StudioClock } from '../ui/StudioClock';
import { ToastContainer } from '../ui/Toast';

export interface AppOutletContext {
  openNewProject: () => void;
  openEditProject: (project: Project) => void;
  openInstallModal: () => void;
}

const NAV_ITEMS = [
  { to: '/', label: 'Ringkasan', mobileLabel: 'Beranda', icon: LayoutDashboard, end: true, inMobileBar: true },
  { to: '/projects', label: 'Proyek', mobileLabel: 'Proyek', icon: FolderKanban, end: false, inMobileBar: true },
  { to: '/invoices', label: 'Invoice', mobileLabel: 'Invoice', icon: Receipt, end: false, inMobileBar: true },
  { to: '/finance', label: 'Keuangan', mobileLabel: 'Keuangan', icon: Wallet, end: false, inMobileBar: true },
  { to: '/clients', label: 'Klien', mobileLabel: 'Klien', icon: Users, end: false, inMobileBar: true },
  { to: '/settings', label: 'Pengaturan', mobileLabel: 'Setelan', icon: Settings, end: false, inMobileBar: false },
];

const MOBILE_NAV_ITEMS = NAV_ITEMS.filter((item) => item.inMobileBar);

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
  const [editingProject, setEditingProject] = useState<Project | null>(null);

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
        </div>
      </aside>

      {/* Main Content Container */}
      <div
        className={`flex-1 min-w-0 flex flex-col min-h-screen transition-[padding] duration-200 ease-out ${
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-[252px]'
        }`}
      >
        {/* Mobile Sticky Apple Header Bar (All touch targets >= 44px) */}
        <header className="no-print lg:hidden sticky top-0 z-30 apple-chrome-glass border-b pt-[env(safe-area-inset-top,0px)]">
          <div className="px-3.5 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandLogo
                size={34}
                accentColor={settings.accentColor}
                title={settings.studio.namaStudio}
                className="h-[34px] w-[34px] rounded-[9px] shadow-sm"
              />
              <div className="min-w-0">
                <div className="text-[14px] font-bold tracking-tight text-[var(--label-primary)] truncate leading-tight">
                  {settings.studio.namaStudio}
                </div>
                <div className="text-xs text-[var(--label-secondary)] truncate leading-tight">
                  {settings.studio.tagline}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <StudioClock variant="mobile-pill" />
              {!isInstalled && (
                <button
                  type="button"
                  onClick={openInstallModal}
                  aria-label="Install Aplikasi Mobile"
                  title="Install sebagai Aplikasi Mobile"
                  className="h-11 w-11 rounded-[10px] liquid-btn-glass flex items-center justify-center text-accent"
                >
                  <Smartphone className="w-[18px] h-[18px]" aria-hidden="true" strokeWidth={1.85} />
                </button>
              )}
              <NavLink
                to="/settings"
                aria-label="Pengaturan Studio"
                title="Pengaturan"
                className={({ isActive }) =>
                  `h-11 w-11 rounded-[10px] liquid-btn-glass flex items-center justify-center ${
                    isActive ? 'text-accent' : 'text-[var(--label-primary)]'
                  }`
                }
              >
                <Settings className="w-[18px] h-[18px]" aria-hidden="true" strokeWidth={1.8} />
              </NavLink>
              <button
                type="button"
                onClick={cycleTheme}
                aria-label={`Ganti tema tampilan (saat ini ${settings.theme})`}
                title={`Tema: ${settings.theme}`}
                className="h-11 w-11 rounded-[10px] liquid-btn-glass flex items-center justify-center text-[var(--label-primary)]"
              >
                <CurrentThemeIcon className="w-[18px] h-[18px]" aria-hidden="true" strokeWidth={1.8} />
              </button>
              <button
                type="button"
                onClick={openNewProject}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-[10px] liquid-btn-primary text-xs font-semibold"
              >
                <Plus className="w-4 h-4" aria-hidden="true" strokeWidth={2.3} />
                <span>Proyek</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 lg:pb-10">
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

      {/* Mobile iOS Docked Tab Bar (48px+ touch targets, safe-area compliant) */}
      <nav
        aria-label="Navigasi bawah mobile"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 apple-chrome-glass border-t pb-safe"
      >
        <div className="max-w-lg mx-auto px-2 py-1 grid grid-cols-5 gap-1">
          {MOBILE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.end
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={`relative flex flex-col items-center justify-center min-h-[48px] rounded-[10px] text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-accent-soft text-accent font-semibold'
                    : 'text-[var(--label-secondary)]'
                }`}
              >
                <Icon
                  aria-hidden="true"
                  className="w-5 h-5 mb-0.5"
                  strokeWidth={isActive ? 2.1 : 1.75}
                />
                <span className="leading-none">{item.mobileLabel}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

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
