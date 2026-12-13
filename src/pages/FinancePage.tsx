import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  ExternalLink,
  Search,
  TrendingUp,
} from 'lucide-react';
import { FinanceVaultStage3D } from '../components/finance/FinanceVaultStage3D';
import { RevenueBarChart3D } from '../components/finance/RevenueBarChart3D';
import { ClientAvatar } from '../components/ui/ClientAvatar';
import { EmptyState } from '../components/ui/EmptyState';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { SpatialCard3D } from '../components/ui/SpatialCard3D';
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

  const [period, setPeriod] = useState<FinancePeriod>('bulanan');
  const [periodOffset, setPeriodOffset] = useState(0);
  const [selectedBucketKey, setSelectedBucketKey] = useState<string | null>(null);
  const [ledgerScope, setLedgerScope] = useState<'window' | 'all'>('window');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Lunas' | 'Belum Bayar'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [spatialEnabled, setSpatialEnabled] = useState(true);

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

  const executiveMetrics = useMemo(() => {
    const paidEntries = allEntries.filter((e) => e.status === 'Lunas');
    const unpaidEntries = allEntries.filter((e) => e.status !== 'Lunas');
    const totalGross = horizons.allTime.paid + horizons.allTime.unpaid;
    const avgValue =
      allEntries.length > 0 ? Math.round(totalGross / allEntries.length) : 0;
    return {
      paidCount: paidEntries.length,
      unpaidCount: unpaidEntries.length,
      avgValue,
    };
  }, [allEntries, horizons.allTime.paid, horizons.allTime.unpaid]);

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
    () =>
      getCategoryBreakdown(ledgerScope === 'window' ? report.windowEntries : allEntries),
    [ledgerScope, report.windowEntries, allEntries]
  );

  const topClients = useMemo(
    () => getTopClientsBreakdown(allEntries, 5),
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
    showToast(`Laporan keuangan (${filteredLedger.length} baris) diunduh ke CSV.`, 'success');
  };

  const renderDelta = (delta: number | null, labelPrev: string) => {
    if (delta === null) {
      return (
        <span className="text-xs text-[var(--label-tertiary)] truncate">
          Periode awal
        </span>
      );
    }
    const positive = delta >= 0;
    return (
      <span
        className={`text-xs font-semibold tabular-nums truncate ${
          positive
            ? 'text-emerald-700 dark:text-emerald-400'
            : 'text-[#B45309] dark:text-[#FBBF24]'
        }`}
      >
        {positive ? `+${delta}%` : `${delta}%`} vs {labelPrev}
      </span>
    );
  };

  const horizonCards = [
    {
      key: 'harian' as FinancePeriod,
      title: 'Hari Ini',
      icon: Calendar,
      amount: horizons.today.paid,
      count: horizons.today.count,
      delta: horizons.today.deltaPct,
      prevLabel: 'kemarin',
    },
    {
      key: 'mingguan' as FinancePeriod,
      title: 'Minggu Ini',
      icon: CalendarRange,
      amount: horizons.week.paid,
      count: horizons.week.count,
      delta: horizons.week.deltaPct,
      prevLabel: 'minggu lalu',
    },
    {
      key: 'bulanan' as FinancePeriod,
      title: 'Bulan Ini',
      icon: CalendarDays,
      amount: horizons.month.paid,
      count: horizons.month.count,
      delta: horizons.month.deltaPct,
      prevLabel: 'bulan lalu',
    },
    {
      key: 'tahunan' as FinancePeriod,
      title: 'Tahun Ini',
      icon: TrendingUp,
      amount: horizons.year.paid,
      count: horizons.year.count,
      delta: horizons.year.deltaPct,
      prevLabel: 'tahun lalu',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Section: Mobile puts 3D Revenue Vault FIRST at the very top; Desktop XL splits 7 / 5 */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* 3D Brankas Pendapatan: order-1 on Mobile, right column on Desktop XL */}
        <div className="order-1 xl:order-2 xl:col-span-5">
          <FinanceVaultStage3D
            studioName={settings.studio.namaStudio}
            totalPaid={horizons.allTime.paid}
            totalUnpaid={horizons.allTime.unpaid}
            collectionPct={horizons.allTime.collectionPct}
            totalTransactions={allEntries.length}
            accentColor={settings.accentColor}
            spatialEnabled={spatialEnabled}
            onToggleSpatial={() => setSpatialEnabled((v) => !v)}
          />
        </div>

        {/* Left (Desktop) / Below 3D (Mobile): Clean Header, 4-Horizon Grid & Key Ratios */}
        <div className="order-2 xl:order-1 xl:col-span-7 space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h1 className="text-[26px] sm:text-[34px] font-bold tracking-[-0.028em] text-[var(--label-primary)] leading-[1.12]">
                Keuangan
              </h1>
              <p className="text-xs sm:text-[13px] text-[var(--label-secondary)] mt-0.5 tabular-nums">
                {executiveMetrics.paidCount} lunas · {executiveMetrics.unpaidCount} belum bayar
              </p>
            </div>

            <button
              type="button"
              onClick={handleExportCSV}
              className="min-h-[44px] sm:min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 rounded-[10px] liquid-btn-glass text-xs font-semibold shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" strokeWidth={1.9} />
              <span>Export CSV</span>
            </button>
          </div>

          {/* Compact 2x2 Horizon KPI Grid (Clickable to focus the chart period) */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
            {horizonCards.map((card) => {
              const Icon = card.icon;
              const isActive = period === card.key;
              return (
                <SpatialCard3D
                  key={card.key}
                  flat={!spatialEnabled}
                  accentSheen
                  maxTilt={6}
                  className={`rounded-2xl p-3.5 sm:p-4 transition-colors ${
                    isActive ? 'ring-2 ring-[var(--accent-ring)]/45' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleChangePeriod(card.key)}
                    aria-pressed={isActive}
                    className="w-full text-left flex flex-col justify-between gap-2"
                  >
                    <div className="spatial-pop-1 flex items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--label-secondary)] truncate">
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive ? 'text-accent' : 'text-[var(--label-tertiary)]'
                          }`}
                          aria-hidden="true"
                          strokeWidth={1.9}
                        />
                        <span className="truncate">{card.title}</span>
                      </span>
                      <span className="text-xs font-semibold tabular-nums px-1.5 py-0.5 rounded-full bg-[var(--surface-well)] text-[var(--label-secondary)] shrink-0">
                        {card.count}
                      </span>
                    </div>

                    <div className="spatial-pop-2 text-[17px] sm:text-[23px] font-bold tracking-[-0.025em] text-[var(--label-primary)] tabular-nums leading-tight break-words">
                      {formatIDR(card.amount)}
                    </div>

                    <div className="spatial-pop-1 flex items-center justify-between gap-1">
                      {renderDelta(card.delta, card.prevLabel)}
                    </div>
                  </button>
                </SpatialCard3D>
              );
            })}
          </div>

          {/* Concise Cashflow Summary Strip (2+1 grid on narrow mobile so Rupiah values never squeeze; 3-col on sm+) */}
          <div className="liquid-glass rounded-2xl p-3.5 sm:p-4 grid grid-cols-2 sm:grid-cols-3 gap-y-3 sm:gap-y-0 sm:divide-x divide-[var(--border-subtle)]">
            <div className="pr-3 sm:pr-4 min-w-0 border-r border-[var(--border-subtle)] sm:border-r-0">
              <div className="text-xs text-[var(--label-secondary)] truncate">
                Rata-rata Proyek
              </div>
              <div className="mt-1 text-[15px] sm:text-[16px] font-bold text-[var(--label-primary)] tabular-nums break-words">
                {formatIDR(executiveMetrics.avgValue)}
              </div>
            </div>
            <div className="pl-3 sm:px-4 min-w-0">
              <div className="text-xs text-[var(--label-secondary)] truncate">
                Rasio Pelunasan
              </div>
              <div className="mt-1 text-[15px] sm:text-[16px] font-bold text-accent tabular-nums">
                {horizons.allTime.collectionPct}%
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1 pt-2.5 sm:pt-0 sm:pl-4 border-t border-[var(--border-subtle)] sm:border-t-0 min-w-0 flex sm:block items-baseline justify-between gap-2">
              <div className="text-xs text-[var(--label-secondary)] truncate">
                {report.peakBucket ? 'Tertinggi' : 'Status Piutang'}
              </div>
              <div className="sm:mt-1 text-[15px] sm:text-[16px] font-bold text-[var(--label-primary)] tabular-nums truncate">
                {report.peakBucket
                  ? `${report.peakBucket.shortLabel} · ${formatIDR(report.peakBucket.paid)}`
                  : horizons.allTime.unpaid === 0
                    ? 'Bersih'
                    : formatIDR(horizons.allTime.unpaid)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Period Revenue Chart Section */}
      <section className="liquid-glass rounded-[20px] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-[18px] sm:text-[20px] font-semibold tracking-tight text-[var(--label-primary)]">
            Rekap Pendapatan
          </h2>

          {/* Mobile 2x2 tabs / Desktop segmented control */}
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
                  className={`min-h-[40px] px-3 rounded-[10px] text-xs font-semibold transition-colors ${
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
          <div className="hidden sm:flex items-center">
            <SegmentedControl<FinancePeriod>
              layoutId="finance-period-tabs"
              size="sm"
              value={period}
              onChange={handleChangePeriod}
              options={PERIOD_OPTIONS}
            />
          </div>
        </div>

        {/* Period Paging + Window Totals */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPeriodOffset((v) => v - 1);
                setSelectedBucketKey(null);
              }}
              aria-label="Periode sebelumnya"
              className="h-9 w-9 rounded-[9px] liquid-btn-glass flex items-center justify-center text-[var(--label-primary)]"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" strokeWidth={2} />
            </button>
            <div className="px-3 py-1.5 rounded-[9px] bg-[var(--surface-well)] text-[13px] font-semibold text-[var(--label-primary)] tabular-nums">
              {report.windowTitle}
            </div>
            <button
              type="button"
              onClick={() => {
                setPeriodOffset((v) => v + 1);
                setSelectedBucketKey(null);
              }}
              aria-label="Periode berikutnya"
              className="h-9 w-9 rounded-[9px] liquid-btn-glass flex items-center justify-center text-[var(--label-primary)]"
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
                className="min-h-[36px] px-3 rounded-[9px] liquid-btn-glass text-xs font-semibold text-accent"
              >
                Sekarang
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
            <div>
              <span className="text-[var(--label-secondary)]">Lunas: </span>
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

      {/* Dual Insight Panels: Kategori Jasa & Klien Teratas */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 liquid-glass rounded-[20px] p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-semibold text-[var(--label-primary)]">
              Per Kategori Jasa
            </h2>
            <span className="text-xs font-medium tabular-nums text-[var(--label-tertiary)]">
              {categoryBreakdown.length} kategori
            </span>
          </div>

          {categoryBreakdown.length === 0 ? (
            <p className="text-xs text-[var(--label-tertiary)] py-6 text-center">
              Belum ada transaksi pada rentang ini.
            </p>
          ) : (
            <div className="space-y-3">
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
                          +{formatIDR(item.unpaid)}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--surface-well)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--accent-ring)] transition-all duration-300"
                      style={{ width: `${Math.max(4, item.sharePct)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[var(--label-tertiary)] tabular-nums">
                    <span>{item.count} transaksi</span>
                    <span>{item.sharePct}%</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 liquid-glass rounded-[20px] p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-semibold text-[var(--label-primary)]">
              Klien Teratas
            </h2>
            <Link
              to="/clients"
              className="text-xs font-semibold text-accent hover:underline"
            >
              Semua Klien
            </Link>
          </div>

          {topClients.length === 0 ? (
            <p className="text-xs text-[var(--label-tertiary)] py-6 text-center">
              Belum ada klien tercatat.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {topClients.map((client) => (
                <div
                  key={client.clientKey}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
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

      {/* Focused Transaction Ledger */}
      <section className="liquid-glass rounded-[20px] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[18px] sm:text-[20px] font-semibold tracking-tight text-[var(--label-primary)]">
                Riwayat Transaksi
              </h2>
              {selectedBucket && (
                <button
                  type="button"
                  onClick={() => setSelectedBucketKey(null)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent-soft text-xs font-semibold text-accent"
                >
                  <span>{selectedBucket.fullLabel}</span>
                  <span aria-hidden="true">×</span>
                </button>
              )}
            </div>
            <p className="text-xs text-[var(--label-secondary)] mt-0.5 tabular-nums">
              {filteredLedger.length} catatan · Lunas{' '}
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
                  { value: 'window', label: 'Periode Ini' },
                  { value: 'all', label: 'Semua' },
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
                { value: 'Belum Bayar', label: 'Piutang' },
              ]}
            />
          </div>
        </div>

        {/* Search */}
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
            placeholder="Cari klien, proyek, kategori, atau nomor referensi..."
            aria-label="Cari transaksi keuangan"
            className="w-full rounded-[10px] liquid-input pl-10 pr-4 py-2.5 text-[15px] sm:text-[14px] placeholder:text-[var(--label-tertiary)]"
          />
        </div>

        {filteredLedger.length === 0 ? (
          <EmptyState
            icon={<Database className="w-6 h-6" aria-hidden="true" strokeWidth={1.75} />}
            title={
              allEntries.length === 0
                ? 'Belum Ada Transaksi'
                : 'Tidak Ada Transaksi pada Filter Ini'
            }
            description={
              allEntries.length === 0
                ? 'Data transaksi yang tercatat akan muncul di sini.'
                : 'Ubah rentang waktu, status, atau hapus kata kunci pencarian untuk melihat transaksi lainnya.'
            }
            action={
              allEntries.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBucketKey(null);
                    setLedgerScope('all');
                    setStatusFilter('all');
                    setSearchQuery('');
                  }}
                  className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-[10px] liquid-btn-glass text-[13px] font-semibold"
                >
                  <span>Tampilkan Semua</span>
                </button>
              ) : undefined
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
                    <th className="py-3 px-4">Kategori</th>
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
                            className="font-semibold text-[var(--label-primary)] hover:text-accent hover:underline block truncate"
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
            <div className="md:hidden space-y-2.5">
              {filteredLedger.map((entry) => {
                const isPaid = entry.status === 'Lunas';
                const detailHref = entry.projectId
                  ? `/projects/${entry.projectId}`
                  : '/invoices';
                return (
                  <div
                    key={entry.id}
                    className="rounded-2xl bg-[var(--surface-secondary)] border border-[var(--border-hairline)] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          to={detailHref}
                          className="text-[14px] font-semibold text-[var(--label-primary)] hover:underline block truncate"
                        >
                          {entry.judul}
                        </Link>
                        <div className="text-xs text-[var(--label-secondary)] mt-0.5 truncate">
                          {entry.klienNama} · {entry.kategori}
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold shrink-0 ${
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

                    <div className="flex items-center gap-2 pt-0.5">
                      {!isPaid && (
                        <button
                          type="button"
                          onClick={() => handleMarkEntryPaid(entry)}
                          className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-[10px] liquid-btn-primary text-xs font-semibold"
                        >
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" strokeWidth={2} />
                          <span>Tandai Lunas</span>
                        </button>
                      )}
                      <Link
                        to={detailHref}
                        className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-[10px] liquid-btn-glass text-xs font-semibold text-[var(--label-primary)]"
                      >
                        <span>Detail</span>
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
