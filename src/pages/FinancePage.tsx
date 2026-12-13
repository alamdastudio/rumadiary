import { useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Box,
  Calendar,
  CalendarDays,
  CalendarRange,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Database,
  Download,
  ExternalLink,
  Layers,
  Plus,
  Search,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type { AppOutletContext } from '../components/layout/AppShell';
import { RevenueBarChart3D } from '../components/finance/RevenueBarChart3D';
import { ClientAvatar } from '../components/ui/ClientAvatar';
import { EmptyState } from '../components/ui/EmptyState';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { SpatialCard3D } from '../components/ui/SpatialCard3D';
import { Studio3DCanvas } from '../components/ui/Studio3DCanvas';
import { useApp } from '../context/AppContext';
import {
  buildFinanceCSV,
  buildFinancePeriodReport,
  extractFinanceLedger,
  getCategoryBreakdown,
  getFourHorizonSummary,
  getTopClientsBreakdown,
  type FinanceLedgerEntry,
  type FinancePeriod,
} from '../utils/financeDatabase';
import { formatDateID, formatIDR, getTodayISO } from '../utils/format';
import { extractAccountNumber } from '../utils/invoiceShare';

const PERIOD_OPTIONS: { value: FinancePeriod; label: string }[] = [
  { value: 'harian', label: 'Harian' },
  { value: 'mingguan', label: 'Mingguan' },
  { value: 'bulanan', label: 'Bulanan' },
  { value: 'tahunan', label: 'Tahunan' },
];

export function FinancePage() {
  const {
    projects,
    clients,
    invoices,
    settings,
    markProjectPaidInFull,
    markMonthlyEntryPaid,
    markInstallmentPaid,
    toggleInvoicePaid,
    showToast,
  } = useApp();
  const { openNewProject } = useOutletContext<AppOutletContext>();

  const [period, setPeriod] = useState<FinancePeriod>('bulanan');
  const [periodOffset, setPeriodOffset] = useState(0);
  const [selectedBucketKey, setSelectedBucketKey] = useState<string | null>(null);
  const [ledgerScope, setLedgerScope] = useState<'window' | 'all'>('window');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Lunas' | 'Belum Bayar'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [spatialEnabled, setSpatialEnabled] = useState(true);
  const [copiedAcc, setCopiedAcc] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (media.matches) setSpatialEnabled(false);
  }, []);

  const allEntries = useMemo(
    () => extractFinanceLedger(projects, clients, invoices),
    [projects, clients, invoices]
  );

  const horizons = useMemo(() => getFourHorizonSummary(allEntries), [allEntries]);

  const report = useMemo(
    () => buildFinancePeriodReport(allEntries, period, periodOffset),
    [allEntries, period, periodOffset]
  );

  const handleChangePeriod = (next: FinancePeriod) => {
    setPeriod(next);
    setPeriodOffset(0);
    setSelectedBucketKey(null);
  };

  const selectedBucket = useMemo(
    () => report.buckets.find((b) => b.key === selectedBucketKey) ?? null,
    [report.buckets, selectedBucketKey]
  );

  const scopedEntries = useMemo(() => {
    if (selectedBucket) return selectedBucket.entries;
    return ledgerScope === 'window' ? report.windowEntries : allEntries;
  }, [selectedBucket, ledgerScope, report.windowEntries, allEntries]);

  const filteredLedger = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedEntries.filter((entry) => {
      if (statusFilter !== 'all' && entry.status !== statusFilter) return false;
      if (!q) return true;
      return (
        entry.klienNama.toLowerCase().includes(q) ||
        (entry.klienBrand || '').toLowerCase().includes(q) ||
        entry.judul.toLowerCase().includes(q) ||
        entry.sourceRef.toLowerCase().includes(q) ||
        entry.kategori.toLowerCase().includes(q)
      );
    });
  }, [scopedEntries, statusFilter, searchQuery]);

  const filteredPaidTotal = useMemo(
    () =>
      filteredLedger
        .filter((e) => e.status === 'Lunas')
        .reduce((s, e) => s + e.nominal, 0),
    [filteredLedger]
  );

  const filteredUnpaidTotal = useMemo(
    () =>
      filteredLedger
        .filter((e) => e.status !== 'Lunas')
        .reduce((s, e) => s + e.nominal, 0),
    [filteredLedger]
  );

  const categoryBreakdown = useMemo(
    () => getCategoryBreakdown(ledgerScope === 'window' ? report.windowEntries : allEntries),
    [ledgerScope, report.windowEntries, allEntries]
  );

  const topClients = useMemo(
    () => getTopClientsBreakdown(allEntries, 6),
    [allEntries]
  );

  const handleMarkEntryPaid = (entry: FinanceLedgerEntry) => {
    if (entry.status === 'Lunas') return;
    if (entry.sourceKind === 'one-time' && entry.projectId) {
      markProjectPaidInFull(entry.projectId);
    } else if (entry.sourceKind === 'retainer' && entry.projectId && entry.itemId) {
      markMonthlyEntryPaid(entry.projectId, entry.itemId);
    } else if (entry.sourceKind === 'termin' && entry.projectId && entry.itemId) {
      markInstallmentPaid(entry.projectId, entry.itemId);
    } else if (entry.sourceKind === 'manual-invoice' && entry.invoiceId) {
      toggleInvoicePaid(entry.invoiceId);
    }
  };

  const handleExportCSV = () => {
    if (filteredLedger.length === 0) {
      showToast('Belum ada transaksi pada filter ini untuk diekspor.', 'error');
      return;
    }
    const csv = buildFinanceCSV(filteredLedger);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ruma-diary-studio-keuangan-${period}-${getTodayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Database keuangan (${filteredLedger.length} baris) berhasil diunduh ke CSV.`, 'success');
  };

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(extractAccountNumber(settings.studio.detailRekening));
      setCopiedAcc(true);
      showToast('Nomor rekening studio disalin.', 'success');
      setTimeout(() => setCopiedAcc(false), 2000);
    } catch {
      showToast('Gagal menyalin rekening.', 'error');
    }
  };

  const renderDeltaBadge = (delta: number | null, labelPrev: string) => {
    if (delta === null) {
      return (
        <span className="text-xs text-[var(--label-tertiary)]">
          Belum ada pembanding {labelPrev}
        </span>
      );
    }
    const positive = delta >= 0;
    return (
      <span
        className={`text-xs font-semibold tabular-nums ${
          positive
            ? 'text-emerald-700 dark:text-emerald-400'
            : 'text-[#B45309] dark:text-[#FBBF24]'
        }`}
      >
        {positive ? `+${delta}%` : `${delta}%`} vs {labelPrev}
      </span>
    );
  };

  return (
    <div className="space-y-7">
      {/* Top Asymmetric Command Header + Interactive 3D Financial Vault */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left (7 cols): Title, Actions, & 4-Horizon Revenue Cards (Harian, Mingguan, Bulanan, Tahunan) */}
        <div className="xl:col-span-7 space-y-5">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[var(--label-secondary)]">
              Pembukuan Otomatis · {settings.studio.namaStudio}
            </p>
            <h1 className="text-[26px] sm:text-[36px] font-bold tracking-[-0.028em] text-[var(--label-primary)] leading-[1.12]">
              Database Keuangan
            </h1>
            <p className="text-[14px] sm:text-[15px] text-[var(--label-secondary)] max-w-xl leading-relaxed">
              Rekap seluruh pendapatan jasa Photo, Video, dan Graphic Design secara otomatis untuk laporan harian, mingguan, bulanan, dan tahunan.
            </p>
          </div>

          {/* Primary Actions + Quick Bank Copy (Reflows cleanly on mobile without clipping) */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={openNewProject}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 sm:px-5 rounded-[10px] liquid-btn-primary text-[13px] font-semibold"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" strokeWidth={2.2} />
              <span>Tambah Proyek</span>
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 rounded-[10px] liquid-btn-glass text-[13px] font-semibold"
            >
              <Download className="w-4 h-4 text-accent shrink-0" aria-hidden="true" strokeWidth={1.9} />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={handleCopyAccount}
              className="col-span-2 sm:col-span-1 min-h-[44px] inline-flex items-center justify-center sm:justify-start gap-2 px-3.5 py-2 rounded-[10px] liquid-btn-glass text-xs font-medium text-[var(--label-secondary)] hover:text-[var(--label-primary)] text-left"
            >
              {copiedAcc ? (
                <Check className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" strokeWidth={2.2} />
              ) : (
                <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" strokeWidth={1.85} />
              )}
              <span className="tabular-nums break-words">
                {copiedAcc ? 'Rekening Disalin' : settings.studio.detailRekening}
              </span>
            </button>
          </div>

          {/* 4-Horizon Simultaneous Revenue Cards (Clickable to Switch Period!) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            {[
              {
                key: 'harian' as FinancePeriod,
                title: 'Pendapatan Hari Ini',
                icon: Calendar,
                amount: horizons.today.paid,
                count: horizons.today.count,
                delta: horizons.today.deltaPct,
                prevLabel: 'kemarin',
              },
              {
                key: 'mingguan' as FinancePeriod,
                title: 'Pendapatan Minggu Ini',
                icon: CalendarRange,
                amount: horizons.week.paid,
                count: horizons.week.count,
                delta: horizons.week.deltaPct,
                prevLabel: 'minggu lalu',
              },
              {
                key: 'bulanan' as FinancePeriod,
                title: 'Pendapatan Bulan Ini',
                icon: CalendarDays,
                amount: horizons.month.paid,
                count: horizons.month.count,
                delta: horizons.month.deltaPct,
                prevLabel: 'bulan lalu',
              },
              {
                key: 'tahunan' as FinancePeriod,
                title: 'Pendapatan Tahun Ini',
                icon: TrendingUp,
                amount: horizons.year.paid,
                count: horizons.year.count,
                delta: horizons.year.deltaPct,
                prevLabel: 'tahun lalu',
              },
            ].map((card) => {
              const Icon = card.icon;
              const isActive = period === card.key;
              return (
                <SpatialCard3D
                  key={card.key}
                  flat={!spatialEnabled}
                  accentSheen
                  maxTilt={7}
                  className={`rounded-2xl p-4 sm:p-5 transition-colors ${
                    isActive
                      ? 'ring-2 ring-[var(--accent-ring)]/45'
                      : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleChangePeriod(card.key)}
                    aria-pressed={isActive}
                    className="w-full text-left flex flex-col justify-between gap-2.5"
                  >
                    <div className="spatial-pop-1 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--label-secondary)]">
                        <Icon
                          className={`w-3.5 h-3.5 ${
                            isActive
                              ? 'text-accent'
                              : 'text-[var(--label-tertiary)]'
                          }`}
                          aria-hidden="true"
                          strokeWidth={1.9}
                        />
                        <span>{card.title}</span>
                      </span>
                      <span className="text-xs font-semibold tabular-nums px-2 py-0.5 rounded-full bg-[var(--surface-well)] text-[var(--label-secondary)]">
                        {card.count} lunas
                      </span>
                    </div>

                    <div className="spatial-pop-2 text-[22px] sm:text-[25px] font-bold tracking-[-0.025em] text-[var(--label-primary)] tabular-nums leading-none">
                      {formatIDR(card.amount)}
                    </div>

                    <div className="spatial-pop-1 flex items-center justify-between gap-2">
                      {renderDeltaBadge(card.delta, card.prevLabel)}
                      {isActive && (
                        <span className="text-xs font-semibold text-accent">
                          Grafik Aktif
                        </span>
                      )}
                    </div>
                  </button>
                </SpatialCard3D>
              );
            })}
          </div>
        </div>

        {/* Right (5 cols): Interactive 3D Financial Vault Stage */}
        <div className="xl:col-span-5">
          <div className="spatial-scene">
            <div className="spatial-rig relative rounded-[24px] bg-[#0E1218] text-[#F5F5F7] border border-white/14 p-4 sm:p-5 shadow-[0_28px_64px_-18px_rgba(15,23,42,0.5),0_6px_0_-1px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.16)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[24px]"
                style={{
                  background:
                    'radial-gradient(440px circle at 50% 34%, rgba(var(--accent-rgb), 0.34), transparent 65%), linear-gradient(180deg, rgba(255,255,255,0.06) 0%, transparent 40%)',
                }}
              />

              <div className="relative flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="h-8 w-8 rounded-[9px] bg-accent-solid border border-white/25 flex items-center justify-center shrink-0">
                    <Wallet className="w-4 h-4 text-white" aria-hidden="true" strokeWidth={1.9} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-white truncate">
                      Brankas Pendapatan 3D
                    </div>
                    <div className="text-xs text-[#B4BAC6] truncate">
                      Akumulasi Sepanjang Waktu
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSpatialEnabled((v) => !v)}
                  aria-pressed={spatialEnabled}
                  aria-label={spatialEnabled ? 'Nonaktifkan efek 3D' : 'Aktifkan efek 3D'}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-[10px] bg-white/10 hover:bg-white/16 border border-white/14 text-xs font-medium text-white transition shrink-0"
                >
                  {spatialEnabled ? (
                    <Box className="w-3.5 h-3.5" style={{ color: 'var(--accent-text-dark, #34D399)' }} aria-hidden="true" strokeWidth={1.85} />
                  ) : (
                    <Layers className="w-3.5 h-3.5 text-[#B4BAC6]" aria-hidden="true" strokeWidth={1.85} />
                  )}
                  <span>{spatialEnabled ? '3D Aktif' : 'Datar'}</span>
                </button>
              </div>

              {/* Real-Time Interactive 3D Financial Vault Sculpture */}
              <div className="relative my-2.5 rounded-[18px] bg-[#090C11]/70 border border-white/10 overflow-hidden">
                <Studio3DCanvas
                  variant="vault"
                  heightClass="h-[225px] sm:h-[248px]"
                  metricPct={horizons.allTime.collectionPct}
                  accentColor={settings.accentColor}
                  flatMode={!spatialEnabled}
                  ariaLabel={`Brankas 3D interaktif dengan rasio pelunasan ${horizons.allTime.collectionPct} persen`}
                />
                <div className="pointer-events-none absolute top-3 left-3 rounded-[10px] bg-black/55 border border-white/12 px-3 py-1.5">
                  <div className="text-xs text-[#B4BAC6]">Rasio Lunas</div>
                  <div
                    className="text-[15px] font-bold tabular-nums leading-tight"
                    style={{ color: 'var(--accent-text-dark, #34D399)' }}
                  >
                    {horizons.allTime.collectionPct}%
                  </div>
                </div>
                <div className="pointer-events-none absolute top-3 right-3 rounded-[10px] bg-black/55 border border-white/12 px-3 py-1.5 text-right">
                  <div className="text-xs text-[#B4BAC6]">Transaksi</div>
                  <div className="text-[15px] font-bold text-white tabular-nums leading-tight">
                    {allEntries.length} catatan
                  </div>
                </div>
              </div>

              {/* All-Time Totals Dock (Zero Rupiah Truncation on Mobile) */}
              <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <div className="rounded-xl bg-white/[0.08] border border-white/12 px-3.5 py-2.5">
                  <div className="text-xs text-[#B4BAC6]">Total Masuk (Lunas)</div>
                  <div
                    className="mt-0.5 text-[15px] sm:text-[16px] font-bold tabular-nums break-words"
                    style={{ color: 'var(--accent-text-dark, #34D399)' }}
                  >
                    {formatIDR(horizons.allTime.paid)}
                  </div>
                </div>
                <div className="rounded-xl bg-white/[0.08] border border-white/12 px-3.5 py-2.5">
                  <div className="text-xs text-[#B4BAC6]">Piutang Berjalan</div>
                  <div className="mt-0.5 text-[15px] sm:text-[16px] font-bold text-[#FBBF24] tabular-nums break-words">
                    {formatIDR(horizons.allTime.unpaid)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Rekap Period Section (Harian / Mingguan / Bulanan / Tahunan) */}
      <section className="liquid-glass rounded-[20px] p-4 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-[19px] sm:text-[21px] font-semibold tracking-tight text-[var(--label-primary)]">
              Grafik 3D Rekap Pendapatan
            </h2>
            <p className="text-xs text-[var(--label-secondary)]">
              Bandingkan pemasukan lunas dan piutang berdasarkan rentang waktu pilihan Anda.
            </p>
          </div>

          {/* Mobile: 2x2 Grid so Harian/Mingguan/Bulanan/Tahunan never clip */}
          <div className="grid grid-cols-2 gap-1.5 sm:hidden" role="tablist" aria-label="Rentang grafik pendapatan">
            {PERIOD_OPTIONS.map((opt) => {
              const active = period === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleChangePeriod(opt.value)}
                  className={`min-h-[42px] px-3 rounded-[10px] text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-accent-solid text-white shadow-sm'
                      : 'liquid-btn-glass text-[var(--label-secondary)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <div className="hidden sm:flex flex-wrap items-center gap-2.5">
            <SegmentedControl<FinancePeriod>
              layoutId="finance-period-tabs"
              size="sm"
              value={period}
              onChange={handleChangePeriod}
              options={PERIOD_OPTIONS}
            />
          </div>
        </div>

        {/* Period Paging Bar + Window KPI Strip */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-1 border-b border-[var(--border-subtle)]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPeriodOffset((v) => v - 1);
                setSelectedBucketKey(null);
              }}
              aria-label="Periode sebelumnya"
              className="h-10 w-10 rounded-[10px] liquid-btn-glass flex items-center justify-center text-[var(--label-primary)]"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" strokeWidth={2} />
            </button>
            <div className="px-3.5 py-2 rounded-[10px] bg-[var(--surface-well)] text-[13px] font-semibold text-[var(--label-primary)] tabular-nums">
              {report.windowTitle}
            </div>
            <button
              type="button"
              onClick={() => {
                setPeriodOffset((v) => v + 1);
                setSelectedBucketKey(null);
              }}
              aria-label="Periode berikutnya"
              className="h-10 w-10 rounded-[10px] liquid-btn-glass flex items-center justify-center text-[var(--label-primary)]"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" strokeWidth={2} />
            </button>
            {periodOffset !== 0 && (
              <button
                type="button"
                onClick={() => {
                  setPeriodOffset(0);
                  setSelectedBucketKey(null);
                }}
                className="min-h-[40px] px-3 rounded-[10px] liquid-btn-glass text-xs font-semibold text-accent"
              >
                Kembali ke Sekarang
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums pb-2 md:pb-0">
            <div>
              <span className="text-[var(--label-secondary)]">Total Lunas: </span>
              <strong className="text-[14px] font-bold text-emerald-700 dark:text-emerald-400">
                {formatIDR(report.totalPaid)}
              </strong>
            </div>
            <div>
              <span className="text-[var(--label-secondary)]">Piutang: </span>
              <strong className="text-[14px] font-bold text-[#B45309] dark:text-[#FBBF24]">
                {formatIDR(report.totalUnpaid)}
              </strong>
            </div>
            {report.peakBucket && (
              <div>
                <span className="text-[var(--label-secondary)]">Tertinggi: </span>
                <strong className="text-[var(--label-primary)] font-semibold">
                  {report.peakBucket.shortLabel} ({formatIDR(report.peakBucket.paid)})
                </strong>
              </div>
            )}
          </div>
        </div>

        <RevenueBarChart3D
          buckets={report.buckets}
          selectedBucketKey={selectedBucketKey}
          onSelectBucket={setSelectedBucketKey}
          accentColor={settings.accentColor}
          flatMode={!spatialEnabled}
        />
      </section>

      {/* Dual Insight Panels: Service Category Breakdown & Top Clients */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 liquid-glass rounded-[20px] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold text-[var(--label-primary)]">
                Pendapatan per Kategori Jasa
              </h2>
              <p className="text-xs text-[var(--label-secondary)]">
                Distribusi omzet dari layanan Photo, Video, & Graphic Design
              </p>
            </div>
            <span className="text-xs font-semibold tabular-nums text-[var(--label-tertiary)]">
              {categoryBreakdown.length} kategori
            </span>
          </div>

          {categoryBreakdown.length === 0 ? (
            <p className="text-xs text-[var(--label-tertiary)] py-6 text-center">
              Belum ada data transaksi pada rentang ini.
            </p>
          ) : (
            <div className="space-y-3.5">
              {categoryBreakdown.map((item) => (
                <div key={item.kategori} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="font-medium text-[var(--label-primary)] truncate">
                      {item.kategori}
                    </span>
                    <span className="font-semibold text-[var(--label-primary)] tabular-nums shrink-0">
                      {formatIDR(item.paid)}
                      {item.unpaid > 0 && (
                        <span className="text-xs font-medium text-[#B45309] dark:text-[#FBBF24] ml-1.5">
                          (+{formatIDR(item.unpaid)} piutang)
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[var(--surface-well)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--accent-ring)] transition-all duration-300"
                      style={{ width: `${Math.max(4, item.sharePct)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[var(--label-tertiary)] tabular-nums">
                    <span>{item.count} transaksi</span>
                    <span>{item.sharePct}% dari total nilai</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 liquid-glass rounded-[20px] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold text-[var(--label-primary)]">
                Kontribusi Klien Teratas
              </h2>
              <p className="text-xs text-[var(--label-secondary)]">
                Akumulasi pendapatan jasa berdasarkan klien
              </p>
            </div>
            <Link
              to="/clients"
              className="text-xs font-semibold text-accent hover:underline"
            >
              Lihat Klien
            </Link>
          </div>

          {topClients.length === 0 ? (
            <p className="text-xs text-[var(--label-tertiary)] py-6 text-center">
              Belum ada klien yang tercatat dalam database keuangan.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {topClients.map((client) => (
                <div
                  key={client.clientKey}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ClientAvatar
                      name={client.klienNama}
                      seed={client.clientKey}
                      photoUrl={client.klienPhotoUrl}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold text-[var(--label-primary)] truncate">
                        {client.klienNama}
                      </div>
                      <div className="text-xs text-[var(--label-secondary)] truncate">
                        {client.klienBrand ? `${client.klienBrand} · ` : ''}
                        {client.count} transaksi
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-[14px] font-bold text-accent">
                      {formatIDR(client.paid)}
                    </div>
                    {client.unpaid > 0 && (
                      <div className="text-xs font-medium text-[#B45309] dark:text-[#FBBF24]">
                        Piutang {formatIDR(client.unpaid)}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Complete Financial Ledger Database Table */}
      <section className="liquid-glass rounded-[20px] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[18px] sm:text-[20px] font-semibold tracking-tight text-[var(--label-primary)]">
                Database Transaksi Pendapatan
              </h2>
              {selectedBucket && (
                <button
                  type="button"
                  onClick={() => setSelectedBucketKey(null)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent-soft text-xs font-semibold text-accent"
                >
                  <span>Filter: {selectedBucket.fullLabel}</span>
                  <span aria-hidden="true">×</span>
                </button>
              )}
            </div>
            <p className="text-xs text-[var(--label-secondary)] mt-0.5 tabular-nums">
              Menampilkan {filteredLedger.length} catatan · Lunas{' '}
              <strong className="text-emerald-700 dark:text-emerald-400">
                {formatIDR(filteredPaidTotal)}
              </strong>{' '}
              · Piutang{' '}
              <strong className="text-[#B45309] dark:text-[#FBBF24]">
                {formatIDR(filteredUnpaidTotal)}
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!selectedBucket && (
              <SegmentedControl<'window' | 'all'>
                layoutId="finance-ledger-scope"
                size="sm"
                value={ledgerScope}
                onChange={setLedgerScope}
                options={[
                  { value: 'window', label: 'Rentang Grafik' },
                  { value: 'all', label: 'Semua Waktu' },
                ]}
              />
            )}

            <SegmentedControl<'all' | 'Lunas' | 'Belum Bayar'>
              layoutId="finance-ledger-status"
              size="sm"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'all', label: 'Semua' },
                { value: 'Lunas', label: 'Lunas' },
                { value: 'Belum Bayar', label: 'Belum Bayar' },
              ]}
            />
          </div>
        </div>

        {/* Search bar */}
        <div className="relative">
          <Search
            className="w-4 h-4 text-[var(--label-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
            strokeWidth={1.85}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama klien, judul proyek, kategori jasa, atau nomor order/invoice..."
            aria-label="Cari transaksi di database keuangan"
            className="w-full rounded-[10px] liquid-input pl-10 pr-4 py-2.5 text-[15px] sm:text-[14px] placeholder:text-[var(--label-tertiary)]"
          />
        </div>

        {filteredLedger.length === 0 ? (
          <EmptyState
            icon={<Database className="w-6 h-6" aria-hidden="true" strokeWidth={1.75} />}
            title={
              allEntries.length === 0
                ? 'Database Keuangan Masih Kosong'
                : 'Tidak Ada Transaksi pada Filter Ini'
            }
            description={
              allEntries.length === 0
                ? 'Setiap proyek dan invoice yang Anda buat akan otomatis masuk ke rekap keuangan harian, mingguan, bulanan, dan tahunan.'
                : 'Coba ubah rentang waktu ke Semua Waktu, hapus kata kunci pencarian, atau klik batang periode lain pada grafik 3D.'
            }
            action={
              allEntries.length === 0 ? (
                <button
                  type="button"
                  onClick={openNewProject}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 rounded-[10px] liquid-btn-primary text-[13px] font-semibold"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" strokeWidth={2.2} />
                  <span>Tambah Proyek Pertama</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBucketKey(null);
                    setLedgerScope('all');
                    setStatusFilter('all');
                    setSearchQuery('');
                  }}
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 rounded-[10px] liquid-btn-glass text-[13px] font-semibold"
                >
                  <span>Tampilkan Semua Transaksi</span>
                </button>
              )
            }
          />
        ) : (
          <>
            {/* Desktop Ledger Table */}
            <div className="hidden md:block overflow-x-auto rounded-[14px] border border-[var(--border-hairline)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--surface-well)] border-b border-[var(--border-hairline)] text-xs font-semibold text-[var(--label-secondary)]">
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">Proyek / Layanan</th>
                    <th className="py-3 px-4">Klien</th>
                    <th className="py-3 px-4">Kategori & Skema</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Nominal</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-[13px]">
                  {filteredLedger.map((entry) => {
                    const isPaid = entry.status === 'Lunas';
                    const detailHref = entry.projectId
                      ? `/projects/${entry.projectId}`
                      : '/invoices';
                    return (
                      <tr
                        key={entry.id}
                        className="hover:bg-[var(--surface-secondary)] transition-colors"
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap tabular-nums text-[var(--label-secondary)]">
                          {formatDateID(entry.tanggal)}
                        </td>
                        <td className="py-3.5 px-4 max-w-[260px]">
                          <Link
                            to={detailHref}
                            className="font-semibold text-[var(--label-primary)] hover:text-[var(--accent-emerald-text)] hover:underline block truncate"
                          >
                            {entry.judul}
                          </Link>
                          <span className="text-xs text-[var(--label-tertiary)] tabular-nums">
                            {entry.sourceRef}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-[var(--label-primary)]">
                            {entry.klienNama}
                          </div>
                          {entry.klienBrand && (
                            <div className="text-xs text-[var(--label-tertiary)]">
                              {entry.klienBrand}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="text-[var(--label-primary)]">{entry.kategori}</div>
                          <div className="text-xs text-[var(--label-tertiary)]">{entry.skema}</div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-semibold ${
                              isPaid
                                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                                : 'bg-amber-50 dark:bg-amber-500/15 text-[#9A3412] dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                isPaid ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}
                              aria-hidden="true"
                            />
                            <span>{entry.status}</span>
                          </span>
                        </td>
                        <td
                          className={`py-3.5 px-4 text-right font-bold tabular-nums whitespace-nowrap ${
                            isPaid
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-[var(--label-primary)]'
                          }`}
                        >
                          {formatIDR(entry.nominal)}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {!isPaid && (
                              <button
                                type="button"
                                onClick={() => handleMarkEntryPaid(entry)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] liquid-btn-primary text-xs font-semibold"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2} />
                                <span>Lunas</span>
                              </button>
                            )}
                            <Link
                              to={detailHref}
                              aria-label={`Buka detail ${entry.judul}`}
                              className="h-8 w-8 rounded-[8px] liquid-btn-glass inline-flex items-center justify-center text-[var(--label-secondary)] hover:text-[var(--label-primary)]"
                            >
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.85} />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Ledger List */}
            <div className="md:hidden space-y-3">
              {filteredLedger.map((entry) => {
                const isPaid = entry.status === 'Lunas';
                const detailHref = entry.projectId
                  ? `/projects/${entry.projectId}`
                  : '/invoices';
                return (
                  <div
                    key={entry.id}
                    className="rounded-2xl bg-[var(--surface-secondary)] border border-[var(--border-hairline)] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          to={detailHref}
                          className="text-[14px] font-semibold text-[var(--label-primary)] hover:underline block truncate"
                        >
                          {entry.judul}
                        </Link>
                        <div className="text-xs text-[var(--label-secondary)] mt-0.5">
                          {entry.klienNama} · {entry.kategori}
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-semibold shrink-0 ${
                          isPaid
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                            : 'bg-amber-50 dark:bg-amber-500/15 text-[#9A3412] dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                        }`}
                      >
                        {entry.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                      <div className="text-xs text-[var(--label-tertiary)] tabular-nums">
                        {formatDateID(entry.tanggal)} · {entry.sourceRef}
                      </div>
                      <div
                        className={`text-[15px] font-bold tabular-nums ${
                          isPaid
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-[var(--label-primary)]'
                        }`}
                      >
                        {formatIDR(entry.nominal)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      {!isPaid && (
                        <button
                          type="button"
                          onClick={() => handleMarkEntryPaid(entry)}
                          className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[10px] liquid-btn-primary text-xs font-semibold"
                        >
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" strokeWidth={2} />
                          <span>Tandai Lunas</span>
                        </button>
                      )}
                      <Link
                        to={detailHref}
                        className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[10px] liquid-btn-glass text-xs font-semibold text-[var(--label-primary)]"
                      >
                        <span>Lihat Detail</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
