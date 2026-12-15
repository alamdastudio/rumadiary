import { useEffect, useMemo, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowUpDown,
  CalendarDays,
  CalendarRange,
  Columns3,
  LayoutGrid,
  Plus,
  Search,
  SlidersHorizontal,
  Table2,
  Tag,
} from 'lucide-react';
import type { AppOutletContext } from '../components/layout/AppShell';
import { KanbanBoard } from '../components/projects/KanbanBoard';
import { ProjectsCalendarView } from '../components/projects/ProjectsCalendarView';
import { ProjectsGridView } from '../components/projects/ProjectsGridView';
import {
  ProjectsTable,
  type ProjectSortOrder,
} from '../components/projects/ProjectsTable';
import { ProjectsTimelineView } from '../components/projects/ProjectsTimelineView';
import {
  SegmentedControl,
  type SegmentedOption,
} from '../components/ui/SegmentedControl';
import {
  BILLING_SCHEMES,
  PAYMENT_STATUSES,
  PRODUCTION_STATUSES,
  VIDEO_CATEGORIES,
} from '../constants/defaults';
import { useApp } from '../context/AppContext';
import type {
  BillingScheme,
  PaymentStatus,
  ProductionStatus,
  VideoCategory,
} from '../types';
import { getProjectBillingOverview } from '../utils/finance';
import { sanitizeClientBrand } from '../utils/invoiceShare';

type QuickStatusScope = 'all' | 'active' | 'review' | 'done';
type ProjectViewMode = 'table' | 'cards' | 'kanban' | 'timeline' | 'calendar';

const PROJECT_VIEW_OPTIONS: SegmentedOption<ProjectViewMode>[] = [
  {
    value: 'table',
    label: 'Tabel',
    icon: <Table2 className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.8} />,
  },
  {
    value: 'cards',
    label: 'Kartu',
    icon: <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.8} />,
  },
  {
    value: 'kanban',
    label: 'Kanban',
    icon: <Columns3 className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.8} />,
  },
  {
    value: 'timeline',
    label: 'Linimasa',
    icon: <CalendarRange className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.8} />,
  },
  {
    value: 'calendar',
    label: 'Kalender',
    icon: <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.8} />,
  },
];

export function ProjectsPage() {
  const { projects, getClientById } = useApp();
  const { openNewProject } = useOutletContext<AppOutletContext>();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialStatusParam = searchParams.get('status') as ProductionStatus | null;
  const validInitialStatus =
    initialStatusParam && PRODUCTION_STATUSES.includes(initialStatusParam)
      ? initialStatusParam
      : 'ALL';

  const [viewMode, setViewMode] = useState<ProjectViewMode>('table');
  const [quickScope, setQuickScope] = useState<QuickStatusScope>('all');
  const [categoryFilter, setCategoryFilter] = useState<VideoCategory | 'ALL'>('ALL');
  const [schemeFilter, setSchemeFilter] = useState<BillingScheme | 'ALL'>('ALL');
  const [vendorFilter, setVendorFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProductionStatus | 'ALL'>(
    validInitialStatus
  );
  const [paymentFilter, setPaymentFilter] = useState<PaymentStatus | 'ALL'>('ALL');
  const [sortOrder, setSortOrder] = useState<ProjectSortOrder>('deadline_asc');

  useEffect(() => {
    if (validInitialStatus !== 'ALL') {
      setStatusFilter(validInitialStatus);
      setQuickScope('all');
      setViewMode('table');
    }
  }, [validInitialStatus]);

  const handleStatusFilterChange = (val: ProductionStatus | 'ALL') => {
    setStatusFilter(val);
    if (val === 'ALL') {
      searchParams.delete('status');
    } else {
      searchParams.set('status', val);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const availableVendors = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of projects) {
      const client = getClientById(p.clientId);
      const cleanVendor = sanitizeClientBrand(p.namaVendor || client?.namaTravel);
      if (cleanVendor) map.set(cleanVendor.toLowerCase(), cleanVendor);
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [projects, getClientById]);

  const scopedProjects = useMemo(() => {
    return projects.filter((p) => {
      if (quickScope === 'active' && p.status === 'Selesai / Arsip') return false;
      if (
        quickScope === 'review' &&
        p.status !== 'Preview Klien' &&
        p.status !== 'Revisi' &&
        p.status !== 'Menunggu Pelunasan'
      ) {
        return false;
      }
      if (quickScope === 'done' && p.status !== 'Selesai / Arsip') return false;
      if (categoryFilter !== 'ALL' && p.kategoriVideo !== categoryFilter) return false;
      if (schemeFilter !== 'ALL' && p.skemaPembayaran !== schemeFilter) return false;
      if (vendorFilter !== 'ALL') {
        const client = getClientById(p.clientId);
        const effVendor = (p.namaVendor || client?.namaTravel || '').trim().toLowerCase();
        if (effVendor !== vendorFilter.toLowerCase()) return false;
      }
      return true;
    });
  }, [projects, quickScope, categoryFilter, schemeFilter, vendorFilter, getClientById]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = scopedProjects.filter((project) => {
      if (statusFilter !== 'ALL' && project.status !== statusFilter) return false;
      if (paymentFilter !== 'ALL') {
        const billing = getProjectBillingOverview(project);
        if (billing.paymentStatus !== paymentFilter) return false;
      }
      if (!q) return true;
      const client = getClientById(project.clientId);
      return (
        project.judulProyek.toLowerCase().includes(q) ||
        project.id.toLowerCase().includes(q) ||
        project.kategoriVideo.toLowerCase().includes(q) ||
        (project.namaVendor?.toLowerCase().includes(q) ?? false) ||
        (client?.nama.toLowerCase().includes(q) ?? false) ||
        (client?.namaTravel?.toLowerCase().includes(q) ?? false)
      );
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'deadline_asc') return a.deadline.localeCompare(b.deadline);
      if (sortOrder === 'deadline_desc') return b.deadline.localeCompare(a.deadline);
      return b.tanggalOrder.localeCompare(a.tanggalOrder);
    });
  }, [scopedProjects, search, statusFilter, paymentFilter, sortOrder, getClientById]);

  const activeCount = projects.filter((p) => p.status !== 'Selesai / Arsip').length;
  const reviewCount = projects.filter(
    (p) =>
      p.status === 'Preview Klien' ||
      p.status === 'Revisi' ||
      p.status === 'Menunggu Pelunasan'
  ).length;
  const doneCount = projects.filter((p) => p.status === 'Selesai / Arsip').length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-4 sm:space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[13px] font-medium text-[var(--label-secondary)] tabular-nums">
              {activeCount} aktif · {projects.length} proyek
            </p>
            <h1 className="text-[26px] sm:text-[36px] font-semibold tracking-tight text-[var(--label-primary)] leading-tight mt-0.5">
              Proyek
            </h1>
          </div>

          <button
            type="button"
            onClick={openNewProject}
            className="md:hidden min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 rounded-[10px] liquid-btn-primary text-xs font-semibold shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" strokeWidth={2.2} />
            <span>Tambah</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5">
          {/* Desktop 5-View Switcher (Tabel primary) */}
          <div className="hidden sm:block">
            <SegmentedControl
              layoutId="projects-view-mode"
              size="sm"
              value={viewMode}
              onChange={setViewMode}
              options={PROJECT_VIEW_OPTIONS}
            />
          </div>

          <button
            type="button"
            onClick={openNewProject}
            className="hidden md:inline-flex min-h-[40px] items-center justify-center gap-2 px-4 rounded-[10px] liquid-btn-primary text-[13px] font-semibold"
          >
            <Plus className="w-4 h-4" aria-hidden="true" strokeWidth={2.2} />
            <span>Tambah Proyek</span>
          </button>
        </div>
      </div>

      {/* Mobile 5-View Compact Selector (Zero clipping across 375px screens) */}
      <div
        role="tablist"
        aria-label="Pilih tampilan proyek"
        className="grid grid-cols-5 gap-1 sm:hidden"
      >
        {PROJECT_VIEW_OPTIONS.map((opt) => {
          const active = viewMode === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setViewMode(opt.value)}
              className={`min-h-[48px] px-1 py-1.5 rounded-[10px] flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                active
                  ? 'bg-accent-solid text-white shadow-sm'
                  : 'liquid-btn-glass text-[var(--label-secondary)]'
              }`}
            >
              {opt.icon}
              <span className="truncate max-w-full">{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Quick Status Scope + Category / Billing / Vendor Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Mobile 2x2 Scope Grid */}
        <div className="grid grid-cols-2 gap-1.5 sm:hidden" role="tablist" aria-label="Filter status proyek">
          {(
            [
              { value: 'all', label: 'Semua', count: projects.length },
              { value: 'active', label: 'Aktif', count: activeCount },
              { value: 'review', label: 'Preview & Revisi', count: reviewCount },
              { value: 'done', label: 'Selesai', count: doneCount },
            ] as const
          ).map((opt) => {
            const active = quickScope === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setQuickScope(opt.value)}
                className={`min-h-[44px] px-3 rounded-[10px] inline-flex items-center justify-between gap-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-accent-solid text-white shadow-sm'
                    : 'liquid-btn-glass text-[var(--label-secondary)]'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                <span
                  className={`tabular-nums px-1.5 py-0.5 rounded-full text-[11px] ${
                    active ? 'bg-white/20 text-white' : 'bg-[var(--surface-well)] text-[var(--label-tertiary)]'
                  }`}
                >
                  {opt.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="hidden sm:block overflow-x-auto pb-0.5">
          <SegmentedControl
            layoutId="projects-status-scope"
            size="sm"
            value={quickScope}
            onChange={setQuickScope}
            options={[
              { value: 'all', label: 'Semua', count: projects.length },
              { value: 'active', label: 'Aktif', count: activeCount },
              { value: 'review', label: 'Preview & Revisi', count: reviewCount },
              { value: 'done', label: 'Selesai', count: doneCount },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-[10px] liquid-btn-glass px-3 w-full sm:w-auto">
            <Tag
              aria-hidden="true"
              className="w-3.5 h-3.5 text-[var(--label-tertiary)] shrink-0"
              strokeWidth={1.75}
            />
            <select
              aria-label="Filter kategori layanan"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as VideoCategory | 'ALL')
              }
              className="bg-transparent w-full sm:w-auto min-h-[42px] sm:min-h-[38px] pl-1.5 pr-1 text-[16px] sm:text-xs font-medium text-[var(--label-primary)]"
            >
              <option value="ALL">Semua Kategori</option>
              {VIDEO_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <select
            aria-label="Filter skema pembayaran"
            value={schemeFilter}
            onChange={(e) =>
              setSchemeFilter(e.target.value as BillingScheme | 'ALL')
            }
            className="w-full sm:w-auto min-h-[42px] sm:min-h-[38px] rounded-[10px] liquid-btn-glass px-3 text-[16px] sm:text-xs font-medium text-[var(--label-primary)]"
          >
            <option value="ALL">Semua Billing</option>
            {BILLING_SCHEMES.map((sc) => (
              <option key={sc} value={sc}>
                {sc}
              </option>
            ))}
          </select>

          {availableVendors.length > 0 && (
            <select
              aria-label="Filter travel atau vendor"
              value={vendorFilter}
              onChange={(e) => setVendorFilter(e.target.value)}
              className="w-full sm:w-auto min-h-[42px] sm:min-h-[38px] rounded-[10px] liquid-btn-glass px-3 text-[16px] sm:text-xs font-medium text-[var(--label-primary)]"
            >
              <option value="ALL">Semua Travel / Vendor</option>
              {availableVendors.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Shared Search, Status, Payment & Sort Bar for All 5 Views */}
      <div className="liquid-glass rounded-2xl p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search
            aria-hidden="true"
            className="w-4 h-4 text-[var(--label-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            type="search"
            aria-label="Cari proyek"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, ID, kategori, klien, atau brand..."
            className="w-full min-h-[42px] rounded-[10px] liquid-input pl-10 pr-4 py-2 text-[16px] sm:text-[13px] placeholder:text-[var(--label-tertiary)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[var(--label-secondary)] mr-0.5">
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.75} />
          </div>

          <select
            aria-label="Filter status produksi"
            value={statusFilter}
            onChange={(e) =>
              handleStatusFilterChange(e.target.value as ProductionStatus | 'ALL')
            }
            className="flex-1 sm:flex-none min-h-[42px] sm:min-h-[38px] rounded-[10px] liquid-btn-glass px-3 text-[16px] sm:text-xs font-medium text-[var(--label-primary)]"
          >
            <option value="ALL">Semua Tahapan</option>
            {PRODUCTION_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter status pembayaran"
            value={paymentFilter}
            onChange={(e) =>
              setPaymentFilter(e.target.value as PaymentStatus | 'ALL')
            }
            className="flex-1 sm:flex-none min-h-[42px] sm:min-h-[38px] rounded-[10px] liquid-btn-glass px-3 text-[16px] sm:text-xs font-medium text-[var(--label-primary)]"
          >
            <option value="ALL">Semua Bayar</option>
            {PAYMENT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <div className="w-full sm:w-auto inline-flex items-center rounded-[10px] liquid-btn-glass px-3">
            <ArrowUpDown
              aria-hidden="true"
              className="w-3.5 h-3.5 text-[var(--label-tertiary)]"
              strokeWidth={1.75}
            />
            <select
              aria-label="Urutkan proyek"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as ProjectSortOrder)}
              className="flex-1 min-h-[42px] sm:min-h-[38px] bg-transparent pl-1.5 pr-1 text-[16px] sm:text-xs font-medium text-[var(--label-primary)]"
            >
              <option value="deadline_asc">Deadline Terdekat</option>
              <option value="deadline_desc">Deadline Terjauh</option>
              <option value="order_desc">Proyek Terbaru</option>
            </select>
          </div>
        </div>
      </div>

      {/* 5 Project Views (Tabel Primary) */}
      {viewMode === 'table' && <ProjectsTable projects={filteredProjects} />}
      {viewMode === 'cards' && <ProjectsGridView projects={filteredProjects} />}
      {viewMode === 'kanban' && <KanbanBoard projects={filteredProjects} />}
      {viewMode === 'timeline' && <ProjectsTimelineView projects={filteredProjects} />}
      {viewMode === 'calendar' && <ProjectsCalendarView projects={filteredProjects} />}
    </motion.div>
  );
}
