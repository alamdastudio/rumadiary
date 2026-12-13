import { useMemo } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import {
  CalendarClock,
  ChevronRight,
  Clapperboard,
  Plus,
  Receipt,
  Repeat,
  Users,
  Wallet,
} from 'lucide-react';
import type { AppOutletContext } from '../components/layout/AppShell';
import {
  DailyMotivationPulse,
  DailyStudioReminderCard,
} from '../components/dashboard/DailyCreativeReminder';
import { ClientAvatar } from '../components/ui/ClientAvatar';
import { EmptyState } from '../components/ui/EmptyState';
import { InsetGroup } from '../components/ui/InsetList';
import { LiquidCard } from '../components/ui/LiquidCard';
import { SpatialCard3D } from '../components/ui/SpatialCard3D';
import { SpatialStage3D } from '../components/ui/SpatialStage3D';
import { StudioClock } from '../components/ui/StudioClock';
import {
  BillingSchemeBadge,
  PaymentStatusBadge,
  ProductionStatusBadge,
} from '../components/ui/StatusBadge';
import {
  PRODUCTION_STATUSES,
  PRODUCTION_STATUS_META,
} from '../constants/defaults';
import { useApp } from '../context/AppContext';
import {
  calculateMonthlyPaidRevenue,
  calculateTotalReceivables,
  getProjectBillingOverview,
  getUpcomingBillingReminders,
} from '../utils/finance';
import {
  formatDateID,
  formatIDR,
  formatLongDateID,
  getDaysUntilDeadline,
  getDeadlineBadgeInfo,
} from '../utils/format';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return 'Selamat Pagi';
  if (hour < 15) return 'Selamat Siang';
  if (hour < 18) return 'Selamat Sore';
  return 'Selamat Malam';
}

export function DashboardPage() {
  const { projects, clients, invoices, settings, getClientById } = useApp();
  const { openNewProject } = useOutletContext<AppOutletContext>();
  const navigate = useNavigate();

  const stats = useMemo(() => {
    const active = projects.filter((p) => p.status !== 'Selesai / Arsip');
    const urgentDeadlines = active.filter((p) => {
      const days = getDaysUntilDeadline(p.deadline);
      return days !== null && days <= 2;
    });
    const monthlyPaid = calculateMonthlyPaidRevenue(projects);
    const totalReceivables = calculateTotalReceivables(projects);
    const upcomingBills = getUpcomingBillingReminders(projects);
    const unpaidInvoicesCount = invoices.filter((i) => i.status !== 'Lunas').length;

    const activeRetainers = projects.filter(
      (p) =>
        p.skemaPembayaran === 'Bulanan' && p.retainer?.statusLangganan === 'Aktif'
    );
    const activeContracts = projects.filter(
      (p) => p.skemaPembayaran === 'Kontrak' && p.status !== 'Selesai / Arsip'
    );

    const avgProductionPct =
      projects.length > 0
        ? Math.round(
            projects.reduce((sum, p) => {
              const idx = PRODUCTION_STATUSES.indexOf(p.status);
              return sum + ((idx + 1) / PRODUCTION_STATUSES.length) * 100;
            }, 0) / projects.length
          )
        : 0;

    const totalPaidOverall = projects.reduce(
      (sum, p) => sum + getProjectBillingOverview(p).paidAmount,
      0
    );
    const totalGrossOverall = totalPaidOverall + totalReceivables;
    const collectionPct =
      totalGrossOverall > 0
        ? Math.round((totalPaidOverall / totalGrossOverall) * 100)
        : 0;

    const priorityList = [...active].sort((a, b) =>
      a.deadline.localeCompare(b.deadline)
    );

    const statusCounts = PRODUCTION_STATUSES.map((status) => ({
      status,
      count: projects.filter((p) => p.status === status).length,
    }));

    const schemeBreakdown = (['Per-Proyek', 'Bulanan', 'Kontrak'] as const).map(
      (scheme) => {
        const items = projects.filter((p) => p.skemaPembayaran === scheme);
        const totalVal = items.reduce(
          (sum, p) => sum + getProjectBillingOverview(p).primaryAmount,
          0
        );
        return { scheme, count: items.length, totalVal };
      }
    );

    return {
      activeCount: active.length,
      urgentCount: urgentDeadlines.length,
      monthlyPaid,
      totalReceivables,
      upcomingBills,
      unpaidInvoicesCount,
      activeRetainersCount: activeRetainers.length,
      activeContractsCount: activeContracts.length,
      avgProductionPct,
      collectionPct,
      priorityList,
      statusCounts,
      schemeBreakdown,
      totalCount: projects.length,
    };
  }, [projects, invoices]);

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Mobile-First Opening Flow: Sapaan -> Auto-Rotating 3D Stage -> Life & Philosopher Quotes -> Financial Cards
          Desktop XL Asymmetric Split: Left Command + Finance + Quotes (7 cols) | Right Interactive 3D Stage (5 cols) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* BLOCK 1: Mobile = Sapaan + Jam (tanpa "Ringkasan Studio") | Desktop = Sapaan + Ringkasan Studio + Aksi */}
        <div className="order-1 xl:col-span-7 space-y-3 sm:space-y-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2">
              <p className="text-xs font-medium text-[var(--label-secondary)] capitalize">
                <span className="lg:hidden">{formatLongDateID()}</span>
                <span className="hidden lg:inline">
                  {getGreeting()} · {formatLongDateID()}
                </span>
              </p>
              <StudioClock variant="inline" />
            </div>

            <h1 className="text-[26px] sm:text-[34px] lg:text-[36px] font-bold tracking-[-0.028em] text-[var(--label-primary)] leading-[1.12]">
              <span className="lg:hidden">{getGreeting()}</span>
              <span className="hidden lg:inline">Ringkasan Studio</span>
            </h1>

            {/* Mobile subtle human greeting line (no "Ringkasan Studio" label) */}
            <p className="lg:hidden text-[13px] text-[var(--label-secondary)] leading-relaxed">
              Semoga harimu tenang, penuh makna, dan dimudahkan setiap langkahnya.
            </p>

            {/* Desktop-only live status summary */}
            <p className="hidden lg:block text-[15px] text-[var(--label-secondary)] max-w-xl leading-relaxed">
              {stats.totalCount === 0 ? (
                <>
                  Workspace <strong>{settings.studio.namaStudio}</strong> ({settings.studio.tagline}) siap digunakan. Tambahkan proyek pertama untuk mulai melacak progres dan invoice otomatis.
                </>
              ) : (
                <>
                  Ada <strong className="text-[var(--label-primary)] tabular-nums">{stats.activeCount} proyek aktif</strong>
                  {stats.unpaidInvoicesCount > 0 ? (
                    <>
                      {' '}dan <strong className="text-[var(--label-primary)] tabular-nums">{stats.unpaidInvoicesCount} invoice klien</strong> yang menunggu pembayaran.
                    </>
                  ) : (
                    <>
                      {' '}dengan seluruh tagihan proyek selesai dalam status bersih.
                    </>
                  )}
                </>
              )}
            </p>
          </div>

          {/* Desktop-only Primary Command Actions (mobile uses centered bottom "+" dock!) */}
          <div className="hidden lg:flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={openNewProject}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 rounded-[10px] liquid-btn-primary text-[13px] font-semibold"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" strokeWidth={2.2} />
              <span>Tambah Proyek</span>
            </button>
            <Link
              to="/invoices"
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 rounded-[10px] liquid-btn-glass text-[13px] font-semibold"
            >
              <Receipt className="w-4 h-4 text-[var(--label-secondary)] shrink-0" aria-hidden="true" strokeWidth={1.85} />
              <span>Invoice ({stats.unpaidInvoicesCount})</span>
            </Link>
            <Link
              to="/finance"
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 rounded-[10px] liquid-btn-glass text-[13px] font-semibold"
            >
              <Wallet className="w-4 h-4 text-accent shrink-0" aria-hidden="true" strokeWidth={1.85} />
              <span>Database Keuangan</span>
            </Link>
          </div>
        </div>

        {/* BLOCK 2: SINGLE 3D Spatial Showcase -> Directly beneath Sapaan on Mobile (auto-rotating, smooth scroll!) */}
        <div className="order-2 xl:col-span-5 xl:col-start-8 xl:row-start-1 xl:row-span-2">
          <SpatialStage3D
            studioName={settings.studio.namaStudio}
            tagline={settings.studio.tagline}
            activeProjects={stats.activeCount}
            totalProjects={stats.totalCount}
            productionPct={stats.avgProductionPct}
            collectionPct={stats.collectionPct}
            unpaidInvoicesCount={stats.unpaidInvoicesCount}
            accentColor={settings.accentColor}
          />
        </div>

        {/* BLOCK 3: Mobile = Life & Philosopher Quotes RIGHT BELOW 3D Stage -> then Financial Cards & Quick Links
            Desktop = Financial Cards + Life & Philosopher Quotes */}
        <div className="order-3 xl:col-span-7 space-y-4">
          {/* Mobile-only Life & Philosopher Quotes positioned directly BELOW the 3D Stage */}
          <div className="lg:hidden">
            <DailyMotivationPulse variant="hero-mobile" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            <SpatialCard3D accentSheen maxTilt={8} className="rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
              <div className="spatial-pop-1 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--label-secondary)]">
                  Total Belum Dibayar
                </span>
                <span className="text-xs font-semibold tabular-nums text-[#B45309] dark:text-[#FBBF24]">
                  {stats.unpaidInvoicesCount} invoice
                </span>
              </div>
              <div className="spatial-pop-2 mt-3 text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] text-[var(--label-primary)] tabular-nums leading-none">
                {formatIDR(stats.totalReceivables)}
              </div>
              <p className="spatial-pop-1 mt-2 text-xs text-[var(--label-tertiary)] tabular-nums">
                {stats.upcomingBills.length > 0
                  ? `${stats.upcomingBills.length} jadwal tagihan berjalan`
                  : 'Otomatis masuk invoice saat proyek selesai'}
              </p>
            </SpatialCard3D>

            <SpatialCard3D accentSheen maxTilt={8} className="rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
              <div className="spatial-pop-1 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--label-secondary)]">
                  Omzet Terbayar Bulan Ini
                </span>
                <span className="text-xs font-semibold tabular-nums text-accent">
                  {stats.collectionPct}% lunas
                </span>
              </div>
              <div className="spatial-pop-2 mt-3 text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] text-accent tabular-nums leading-none">
                {formatIDR(stats.monthlyPaid)}
              </div>
              <div className="spatial-pop-1 mt-2 flex items-center justify-between gap-2 text-xs">
                <span className="text-[var(--label-tertiary)] tabular-nums truncate">
                  {stats.urgentCount > 0 ? (
                    <span className="text-[#B45309] dark:text-[#FBBF24] font-medium">
                      {stats.urgentCount} proyek tenggat H-2 atau lewat
                    </span>
                  ) : (
                    'Rekap harian s.d. tahunan'
                  )}
                </span>
                <Link
                  to="/finance"
                  className="font-semibold text-accent hover:underline shrink-0"
                >
                  Detail
                </Link>
              </div>
            </SpatialCard3D>
          </div>

          {/* Mobile Quick Access Row (keeps Klien, Invoice, & Keuangan 1 tap away from Beranda) */}
          <div className="grid grid-cols-3 gap-2 lg:hidden">
            <Link
              to="/clients"
              className="min-h-[54px] px-2 py-2.5 rounded-[14px] liquid-btn-glass flex flex-col items-center justify-center gap-1 text-xs font-semibold text-[var(--label-primary)]"
            >
              <Users className="w-4 h-4 text-accent shrink-0" aria-hidden="true" strokeWidth={1.9} />
              <span className="tabular-nums leading-tight">Klien ({clients.length})</span>
            </Link>
            <Link
              to="/invoices"
              className="min-h-[54px] px-2 py-2.5 rounded-[14px] liquid-btn-glass flex flex-col items-center justify-center gap-1 text-xs font-semibold text-[var(--label-primary)]"
            >
              <Receipt className="w-4 h-4 text-accent shrink-0" aria-hidden="true" strokeWidth={1.9} />
              <span className="tabular-nums leading-tight">Invoice ({stats.unpaidInvoicesCount})</span>
            </Link>
            <Link
              to="/finance"
              className="min-h-[54px] px-2 py-2.5 rounded-[14px] liquid-btn-glass flex flex-col items-center justify-center gap-1 text-xs font-semibold text-[var(--label-primary)]"
            >
              <Wallet className="w-4 h-4 text-accent shrink-0" aria-hidden="true" strokeWidth={1.9} />
              <span className="leading-tight">Keuangan</span>
            </Link>
          </div>

          {/* Desktop Daily Creative & Solutif Motivation Pulse */}
          <div className="hidden lg:block">
            <DailyMotivationPulse />
          </div>
        </div>
      </section>

      {/* Main Operational Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Prioritas Deadline */}
          {stats.priorityList.length === 0 ? (
            <EmptyState
              icon={<Clapperboard className="w-5 h-5" aria-hidden="true" strokeWidth={1.75} />}
              title={
                stats.totalCount === 0
                  ? 'Belum ada proyek'
                  : 'Semua proyek telah selesai'
              }
              description={
                stats.totalCount === 0
                  ? 'Tambahkan proyek foto, video, atau graphic design pertama Anda untuk mulai melacak progres dan pembayaran.'
                  : 'Tidak ada antrean proyek aktif saat ini. Klik Tambah Proyek kapan saja ada pengerjaan baru.'
              }
              action={
                <button
                  type="button"
                  onClick={openNewProject}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-5 rounded-[10px] liquid-btn-primary text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" strokeWidth={2.2} />
                  <span>Tambah Proyek</span>
                </button>
              }
            />
          ) : (
            <InsetGroup
              title="Prioritas Deadline"
              action={
                <Link
                  to="/projects"
                  className="text-xs font-semibold text-accent hover:underline"
                >
                  Lihat Semua
                </Link>
              }
            >
              {stats.priorityList.slice(0, 6).map((project) => {
                const client = getClientById(project.clientId);
                const billing = getProjectBillingOverview(project);
                const deadlineInfo = getDeadlineBadgeInfo(project.deadline, false);
                const stagePct = Math.round(
                  ((PRODUCTION_STATUSES.indexOf(project.status) + 1) /
                    PRODUCTION_STATUSES.length) *
                    100
                );

                const chipClass =
                  deadlineInfo.tone === 'overdue'
                    ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-400/25'
                    : deadlineInfo.tone === 'urgent'
                      ? 'bg-amber-50 dark:bg-amber-500/15 text-[#B45309] dark:text-amber-300 border-amber-200 dark:border-amber-400/25'
                      : 'bg-[var(--surface-well)] text-[var(--label-secondary)] border-[var(--border-subtle)]';

                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => navigate(`/projects/${project.id}`)}
                    className="w-full text-left px-4 sm:px-5 py-4 hover:bg-black/[0.025] dark:hover:bg-white/[0.04] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <ClientAvatar
                        name={client?.nama || 'Klien'}
                        seed={client?.id || project.id}
                        photoUrl={client?.photoUrl}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="text-xs font-semibold text-[var(--label-tertiary)] tabular-nums">
                            {project.id}
                          </span>
                          <BillingSchemeBadge scheme={project.skemaPembayaran} compact />
                          <ProductionStatusBadge status={project.status} compact />
                          <PaymentStatusBadge status={billing.paymentStatus} compact />
                        </div>
                        <div className="text-[14px] font-semibold text-[var(--label-primary)] leading-snug line-clamp-2 sm:truncate">
                          {project.judulProyek}
                        </div>
                        <div className="text-xs text-[var(--label-secondary)] leading-snug line-clamp-2 sm:truncate mt-0.5">
                          {client?.nama || 'Klien'}
                          {(project.namaVendor || client?.namaTravel)
                            ? ` · ${project.namaVendor || client?.namaTravel}`
                            : ''} ·{' '}
                          {project.kategoriVideo}
                        </div>
                        <div className="mt-2 flex items-center gap-2 max-w-[220px]">
                          <div className="h-1.5 flex-1 rounded-full bg-[var(--surface-well)] overflow-hidden">
                            <div
                              style={{ width: `${stagePct}%` }}
                              className="h-full rounded-full bg-[var(--accent-ring)]"
                            />
                          </div>
                          <span className="text-xs font-medium text-[var(--label-tertiary)] tabular-nums">
                            {stagePct}%
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--border-subtle)] shrink-0">
                      <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2 sm:gap-1 sm:text-right">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold tabular-nums ${chipClass}`}
                        >
                          {deadlineInfo.label}
                        </span>
                        <div className="text-xs text-[var(--label-tertiary)] tabular-nums">
                          {formatDateID(project.deadline, {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </div>
                      </div>
                      <ChevronRight
                        aria-hidden="true"
                        className="w-4 h-4 text-[var(--label-tertiary)] hidden sm:block"
                        strokeWidth={1.75}
                      />
                    </div>
                  </button>
                );
              })}
            </InsetGroup>
          )}

          {/* Interactive Daily Studio Reminder & Personal Checklist */}
          <DailyStudioReminderCard projects={projects} invoices={invoices} />

          {/* Tagihan & Retainer Jatuh Tempo */}
          {stats.upcomingBills.length > 0 && (
            <InsetGroup
              title="Tagihan Retainer & Termin Jatuh Tempo"
              action={
                <span className="text-xs font-semibold text-[var(--label-secondary)] tabular-nums">
                  {stats.upcomingBills.length} jadwal
                </span>
              }
            >
              {stats.upcomingBills.slice(0, 5).map((item) => {
                const client = getClientById(item.clientId);
                const urgencyLabel =
                  item.daysUntil < 0
                    ? `Lewat ${Math.abs(item.daysUntil)} hari`
                    : item.daysUntil === 0
                      ? 'Hari ini'
                      : `H-${item.daysUntil}`;
                const urgencyClass =
                  item.daysUntil <= 0
                    ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-400/25'
                    : item.daysUntil <= 3
                      ? 'bg-amber-50 dark:bg-amber-500/15 text-[#B45309] dark:text-amber-300 border-amber-200 dark:border-amber-400/25'
                      : 'bg-[var(--surface-well)] text-[var(--label-secondary)] border-[var(--border-subtle)]';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(`/projects/${item.projectId}`)}
                    className="w-full text-left px-4 sm:px-5 py-3.5 hover:bg-black/[0.025] dark:hover:bg-white/[0.04] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                      <ClientAvatar
                        name={client?.nama || 'Klien'}
                        seed={client?.id || item.projectId}
                        photoUrl={client?.photoUrl}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                          <BillingSchemeBadge scheme={item.scheme} compact />
                          <span className="text-xs font-semibold text-[var(--label-primary)]">
                            {item.label}
                          </span>
                        </div>
                        <div className="text-[14px] font-semibold text-[var(--label-primary)] leading-snug line-clamp-2 sm:truncate">
                          {item.projectTitle}
                        </div>
                        <div className="text-xs text-[var(--label-secondary)] mt-0.5 flex items-center gap-1">
                          <Repeat className="w-3.5 h-3.5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                          <span className="break-words">
                            {client?.nama || 'Klien'}
                            {client?.namaTravel ? ` · ${client.namaTravel}` : ''}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--border-subtle)] shrink-0">
                      <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2 sm:gap-1 sm:text-right">
                        <div className="text-[14px] font-bold text-[var(--label-primary)] tabular-nums">
                          {formatIDR(item.nominal)}
                        </div>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full border text-xs font-semibold tabular-nums ${urgencyClass}`}
                        >
                          {urgencyLabel}
                        </span>
                      </div>
                      <ChevronRight
                        aria-hidden="true"
                        className="w-4 h-4 text-[var(--label-tertiary)] hidden sm:block"
                        strokeWidth={1.75}
                      />
                    </div>
                  </button>
                );
              })}
            </InsetGroup>
          )}
        </div>

        {/* Right (5 cols): Distribusi Status + Komposisi Billing */}
        <div className="lg:col-span-5 space-y-6">
          <section>
            <div className="flex items-center justify-between px-1 mb-2.5">
              <h2 className="text-[13px] font-semibold text-[var(--label-secondary)] tracking-tight">
                Distribusi Tahap Produksi
              </h2>
              <span className="text-xs font-semibold text-[var(--label-secondary)] tabular-nums">
                {stats.totalCount} proyek
              </span>
            </div>

            <LiquidCard className="rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3.5">
              {stats.statusCounts.map(({ status, count }) => {
                const meta = PRODUCTION_STATUS_META[status];
                const pct =
                  stats.totalCount > 0
                    ? Math.round((count / stats.totalCount) * 100)
                    : 0;

                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() =>
                      navigate(`/projects?status=${encodeURIComponent(status)}`)
                    }
                    className="w-full text-left group py-0.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[13px] mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 rounded-full shrink-0 ${meta.dot}`}
                        />
                        <span className="font-medium text-[var(--label-primary)] group-hover:text-accent transition-colors truncate">
                          {meta.shortLabel}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-[var(--label-secondary)] tabular-nums shrink-0 bg-[var(--surface-well)] px-2 py-0.5 rounded-full">
                        {count}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--surface-well)] overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-[var(--accent-ring)] transition-[width] duration-300"
                      />
                    </div>
                  </button>
                );
              })}
            </LiquidCard>
          </section>

          <section>
            <div className="flex items-center justify-between px-1 mb-2.5">
              <h2 className="text-[13px] font-semibold text-[var(--label-secondary)] tracking-tight">
                Komposisi Skema Billing
              </h2>
              <span className="text-xs text-[var(--label-tertiary)] flex items-center gap-1">
                <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.75} />
                <span>3 model</span>
              </span>
            </div>

            <LiquidCard className="rounded-2xl p-4 space-y-2.5">
              {stats.schemeBreakdown.map((row) => (
                <div
                  key={row.scheme}
                  className="rounded-xl liquid-glass-subtle px-3.5 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BillingSchemeBadge scheme={row.scheme} />
                    <span className="text-xs font-medium text-[var(--label-secondary)] tabular-nums">
                      {row.count} proyek
                    </span>
                  </div>
                  <span className="text-[13px] font-semibold text-[var(--label-primary)] tabular-nums whitespace-nowrap">
                    {formatIDR(row.totalVal)}
                    {row.scheme === 'Bulanan' ? '/bln' : ''}
                  </span>
                </div>
              ))}
            </LiquidCard>
          </section>
        </div>
      </div>
    </div>
  );
}
