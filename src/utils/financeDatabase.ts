import type { Client, InvoiceRecord, Project } from '../types';
import { parseLocalDate } from './format';

export type FinancePeriod = 'harian' | 'mingguan' | 'bulanan' | 'tahunan';

export type LedgerSourceKind = 'one-time' | 'retainer' | 'termin' | 'manual-invoice';

export interface FinanceLedgerEntry {
  id: string;
  sourceKind: LedgerSourceKind;
  sourceRef: string;
  tanggal: string; // YYYY-MM-DD (effective paid date if Lunas, else due/order date)
  tanggalOrder: string; // YYYY-MM-DD
  clientId?: string;
  klienNama: string;
  klienBrand?: string;
  klienPhotoUrl?: string;
  judul: string;
  kategori: string;
  skema: 'Per-Proyek' | 'Bulanan' | 'Kontrak' | 'Invoice Manual';
  status: 'Lunas' | 'Belum Bayar';
  nominal: number;
  projectId?: string;
  itemId?: string;
  invoiceId?: string;
}

export interface FinanceBucket {
  key: string;
  shortLabel: string;
  fullLabel: string;
  startISO: string;
  endISO: string;
  paid: number;
  unpaid: number;
  total: number;
  paidCount: number;
  unpaidCount: number;
  isCurrent: boolean;
  entries: FinanceLedgerEntry[];
}

export interface FinancePeriodReport {
  period: FinancePeriod;
  windowTitle: string;
  buckets: FinanceBucket[];
  totalPaid: number;
  totalUnpaid: number;
  totalCombined: number;
  paidCount: number;
  unpaidCount: number;
  avgPaidPerActiveBucket: number;
  peakBucket: FinanceBucket | null;
  windowEntries: FinanceLedgerEntry[];
}

export interface FourHorizonSummary {
  today: { paid: number; count: number; prevPaid: number; deltaPct: number | null };
  week: { paid: number; count: number; prevPaid: number; deltaPct: number | null };
  month: { paid: number; count: number; prevPaid: number; deltaPct: number | null };
  year: { paid: number; count: number; prevPaid: number; deltaPct: number | null };
  allTime: {
    paid: number;
    unpaid: number;
    gross: number;
    paidCount: number;
    unpaidCount: number;
    collectionPct: number;
  };
}

export interface CategoryBreakdownItem {
  kategori: string;
  paid: number;
  unpaid: number;
  total: number;
  count: number;
  sharePct: number;
}

export interface ClientRevenueItem {
  clientKey: string;
  klienNama: string;
  klienBrand?: string;
  klienPhotoUrl?: string;
  paid: number;
  unpaid: number;
  total: number;
  count: number;
}

const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const MONTHS_LONG_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const DAYS_LONG_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export function toLocalISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function addDays(base: Date, days: number): Date {
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

/** Returns Monday 00:00 local time for the ISO week containing `d`. */
function getStartOfWeekMonday(d: Date): Date {
  const day = d.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(d, diff);
}

function computeDeltaPct(current: number, previous: number): number | null {
  if (previous <= 0) {
    return current > 0 ? 100 : null;
  }
  return Math.round(((current - previous) / previous) * 100);
}

function calculateStandaloneInvoiceTotal(inv: InvoiceRecord): number {
  const subtotal = inv.items.reduce(
    (s, item) => s + Math.max(0, item.qty) * Math.max(0, item.hargaSatuan),
    0
  );
  return Math.max(0, subtotal - Math.max(0, inv.diskon || 0));
}

/**
 * Extracts a deduplicated, accounting-accurate financial ledger from all projects
 * (One-Time, Monthly Retainer entries, Multi-Month Contract installments) plus
 * standalone manual invoices (unlinked to projects to guarantee zero double-counting).
 */
export function extractFinanceLedger(
  projects: Project[],
  clients: Client[],
  invoices: InvoiceRecord[]
): FinanceLedgerEntry[] {
  const clientMap = new Map(clients.map((c) => [c.id, c]));
  const entries: FinanceLedgerEntry[] = [];

  for (const project of projects) {
    const client = clientMap.get(project.clientId);
    const klienNama = client?.nama || 'Klien';
    const klienBrand = project.namaVendor?.trim() || client?.namaTravel;
    const klienPhotoUrl = client?.photoUrl;

    if (project.skemaPembayaran === 'Bulanan' && project.retainer) {
      for (const entry of project.retainer.riwayatTagihan) {
        const isPaid = entry.status === 'Lunas';
        entries.push({
          id: `${project.id}::RET::${entry.id}`,
          sourceKind: 'retainer',
          sourceRef: project.id,
          tanggal: isPaid
            ? entry.tanggalBayar || entry.jatuhTempo || project.tanggalOrder
            : entry.jatuhTempo || project.tanggalOrder,
          tanggalOrder: project.tanggalOrder,
          clientId: project.clientId,
          klienNama,
          klienBrand,
          klienPhotoUrl,
          judul: `${project.judulProyek} (Retainer ${entry.periode})`,
          kategori: project.kategoriVideo,
          skema: 'Bulanan',
          status: isPaid ? 'Lunas' : 'Belum Bayar',
          nominal: Math.max(0, entry.nominal || 0),
          projectId: project.id,
          itemId: entry.id,
        });
      }
      continue;
    }

    if (project.skemaPembayaran === 'Kontrak' && project.kontrak) {
      for (const termin of project.kontrak.daftarTermin) {
        const isPaid = termin.status === 'Lunas';
        entries.push({
          id: `${project.id}::TRM::${termin.id}`,
          sourceKind: 'termin',
          sourceRef: project.id,
          tanggal: isPaid
            ? termin.tanggalBayar || termin.jatuhTempo || project.tanggalOrder
            : termin.jatuhTempo || project.tanggalOrder,
          tanggalOrder: project.tanggalOrder,
          clientId: project.clientId,
          klienNama,
          klienBrand,
          klienPhotoUrl,
          judul: `${project.judulProyek} (${termin.namaTermin})`,
          kategori: project.kategoriVideo,
          skema: 'Kontrak',
          status: isPaid ? 'Lunas' : 'Belum Bayar',
          nominal: Math.max(0, termin.nominal || 0),
          projectId: project.id,
          itemId: termin.id,
        });
      }
      continue;
    }

    // Per-Proyek (One-Time)
    const isPaid = project.keuangan.statusPembayaran === 'Lunas';
    entries.push({
      id: project.id,
      sourceKind: 'one-time',
      sourceRef: project.id,
      tanggal: isPaid
        ? project.keuangan.tanggalLunas || project.tanggalOrder
        : project.deadline || project.tanggalOrder,
      tanggalOrder: project.tanggalOrder,
      clientId: project.clientId,
      klienNama,
      klienBrand,
      klienPhotoUrl,
      judul: project.judulProyek,
      kategori: project.kategoriVideo,
      skema: 'Per-Proyek',
      status: isPaid ? 'Lunas' : 'Belum Bayar',
      nominal: Math.max(0, project.keuangan.totalTagihan || 0),
      projectId: project.id,
    });
  }

  // Standalone manual invoices not linked to any project
  for (const inv of invoices) {
    const isLinked =
      Boolean(inv.autoSynced) ||
      Boolean(inv.projectId) ||
      Boolean(inv.projectIds && inv.projectIds.length > 0) ||
      Boolean(inv.billingLinks && inv.billingLinks.length > 0);
    if (isLinked) continue;

    const total = calculateStandaloneInvoiceTotal(inv);
    if (total <= 0) continue;

    const isPaid = inv.status === 'Lunas';
    entries.push({
      id: `INV::${inv.id}`,
      sourceKind: 'manual-invoice',
      sourceRef: inv.id,
      tanggal: isPaid
        ? inv.tanggalLunas || inv.tanggalTerbit
        : inv.jatuhTempo || inv.tanggalTerbit,
      tanggalOrder: inv.tanggalTerbit,
      clientId: inv.clientId,
      klienNama: inv.klienNama,
      klienBrand: inv.klienBrand,
      judul: inv.judul,
      kategori: 'Invoice Manual',
      skema: 'Invoice Manual',
      status: isPaid ? 'Lunas' : 'Belum Bayar',
      nominal: total,
      invoiceId: inv.id,
    });
  }

  return entries.sort((a, b) => b.tanggal.localeCompare(a.tanggal));
}

function sumPaidInRange(entries: FinanceLedgerEntry[], startISO: string, endISO: string) {
  let paid = 0;
  let count = 0;
  for (const entry of entries) {
    if (entry.status !== 'Lunas') continue;
    if (entry.tanggal >= startISO && entry.tanggal <= endISO) {
      paid += entry.nominal;
      count += 1;
    }
  }
  return { paid, count };
}

/**
 * Computes simultaneous Daily, Weekly, Monthly, Yearly, and All-Time paid summaries.
 */
export function getFourHorizonSummary(
  entries: FinanceLedgerEntry[],
  reference = new Date()
): FourHorizonSummary {
  const refDay = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
  const todayISO = toLocalISO(refDay);
  const yesterdayISO = toLocalISO(addDays(refDay, -1));

  // Week (Mon - Sun)
  const weekStart = getStartOfWeekMonday(refDay);
  const weekEnd = addDays(weekStart, 6);
  const prevWeekStart = addDays(weekStart, -7);
  const prevWeekEnd = addDays(weekStart, -1);

  // Month
  const monthStart = new Date(refDay.getFullYear(), refDay.getMonth(), 1);
  const monthEnd = new Date(refDay.getFullYear(), refDay.getMonth() + 1, 0);
  const prevMonthStart = new Date(refDay.getFullYear(), refDay.getMonth() - 1, 1);
  const prevMonthEnd = new Date(refDay.getFullYear(), refDay.getMonth(), 0);

  // Year
  const yearStart = `${refDay.getFullYear()}-01-01`;
  const yearEnd = `${refDay.getFullYear()}-12-31`;
  const prevYearStart = `${refDay.getFullYear() - 1}-01-01`;
  const prevYearEnd = `${refDay.getFullYear() - 1}-12-31`;

  const today = sumPaidInRange(entries, todayISO, todayISO);
  const yesterday = sumPaidInRange(entries, yesterdayISO, yesterdayISO);

  const week = sumPaidInRange(entries, toLocalISO(weekStart), toLocalISO(weekEnd));
  const prevWeek = sumPaidInRange(entries, toLocalISO(prevWeekStart), toLocalISO(prevWeekEnd));

  const month = sumPaidInRange(entries, toLocalISO(monthStart), toLocalISO(monthEnd));
  const prevMonth = sumPaidInRange(entries, toLocalISO(prevMonthStart), toLocalISO(prevMonthEnd));

  const year = sumPaidInRange(entries, yearStart, yearEnd);
  const prevYear = sumPaidInRange(entries, prevYearStart, prevYearEnd);

  let allPaid = 0;
  let allUnpaid = 0;
  let paidCount = 0;
  let unpaidCount = 0;
  for (const e of entries) {
    if (e.status === 'Lunas') {
      allPaid += e.nominal;
      paidCount += 1;
    } else {
      allUnpaid += e.nominal;
      unpaidCount += 1;
    }
  }
  const gross = allPaid + allUnpaid;
  const collectionPct = gross > 0 ? Math.round((allPaid / gross) * 100) : 0;

  return {
    today: {
      paid: today.paid,
      count: today.count,
      prevPaid: yesterday.paid,
      deltaPct: computeDeltaPct(today.paid, yesterday.paid),
    },
    week: {
      paid: week.paid,
      count: week.count,
      prevPaid: prevWeek.paid,
      deltaPct: computeDeltaPct(week.paid, prevWeek.paid),
    },
    month: {
      paid: month.paid,
      count: month.count,
      prevPaid: prevMonth.paid,
      deltaPct: computeDeltaPct(month.paid, prevMonth.paid),
    },
    year: {
      paid: year.paid,
      count: year.count,
      prevPaid: prevYear.paid,
      deltaPct: computeDeltaPct(year.paid, prevYear.paid),
    },
    allTime: {
      paid: allPaid,
      unpaid: allUnpaid,
      gross,
      paidCount,
      unpaidCount,
      collectionPct,
    },
  };
}

/**
 * Builds time-series buckets for Harian (14 days), Mingguan (8 weeks),
 * Bulanan (12 months of a year), or Tahunan (5-year window) with offset paging.
 */
export function buildFinancePeriodReport(
  entries: FinanceLedgerEntry[],
  period: FinancePeriod,
  offset = 0,
  reference = new Date()
): FinancePeriodReport {
  const refDay = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
  const todayISO = toLocalISO(refDay);
  const buckets: FinanceBucket[] = [];
  let windowTitle = '';

  const populateBucket = (
    key: string,
    shortLabel: string,
    fullLabel: string,
    startISO: string,
    endISO: string,
    isCurrent: boolean
  ): FinanceBucket => {
    const bucketEntries = entries.filter(
      (e) => e.tanggal >= startISO && e.tanggal <= endISO
    );
    let paid = 0;
    let unpaid = 0;
    let paidCount = 0;
    let unpaidCount = 0;
    for (const e of bucketEntries) {
      if (e.status === 'Lunas') {
        paid += e.nominal;
        paidCount += 1;
      } else {
        unpaid += e.nominal;
        unpaidCount += 1;
      }
    }
    return {
      key,
      shortLabel,
      fullLabel,
      startISO,
      endISO,
      paid,
      unpaid,
      total: paid + unpaid,
      paidCount,
      unpaidCount,
      isCurrent,
      entries: bucketEntries,
    };
  };

  if (period === 'harian') {
    const count = 14;
    const endDay = addDays(refDay, offset * count);
    const startDay = addDays(endDay, -(count - 1));
    windowTitle = `${startDay.getDate()} ${MONTHS_SHORT_ID[startDay.getMonth()]} - ${endDay.getDate()} ${MONTHS_SHORT_ID[endDay.getMonth()]} ${endDay.getFullYear()}`;

    for (let i = 0; i < count; i++) {
      const d = addDays(startDay, i);
      const iso = toLocalISO(d);
      buckets.push(
        populateBucket(
          iso,
          `${d.getDate()} ${MONTHS_SHORT_ID[d.getMonth()]}`,
          `${DAYS_LONG_ID[d.getDay()]}, ${d.getDate()} ${MONTHS_LONG_ID[d.getMonth()]} ${d.getFullYear()}`,
          iso,
          iso,
          iso === todayISO
        )
      );
    }
  } else if (period === 'mingguan') {
    const count = 8;
    const currentWeekStart = getStartOfWeekMonday(refDay);
    const endWeekStart = addDays(currentWeekStart, offset * count * 7);
    const firstWeekStart = addDays(endWeekStart, -(count - 1) * 7);
    const lastWeekEnd = addDays(endWeekStart, 6);
    windowTitle = `${firstWeekStart.getDate()} ${MONTHS_SHORT_ID[firstWeekStart.getMonth()]} - ${lastWeekEnd.getDate()} ${MONTHS_SHORT_ID[lastWeekEnd.getMonth()]} ${lastWeekEnd.getFullYear()}`;

    for (let i = 0; i < count; i++) {
      const ws = addDays(firstWeekStart, i * 7);
      const we = addDays(ws, 6);
      const sISO = toLocalISO(ws);
      const eISO = toLocalISO(we);
      const shortLabel = `${ws.getDate()} ${MONTHS_SHORT_ID[ws.getMonth()]}`;
      const fullLabel =
        ws.getMonth() === we.getMonth()
          ? `${ws.getDate()} - ${we.getDate()} ${MONTHS_LONG_ID[we.getMonth()]} ${we.getFullYear()}`
          : `${ws.getDate()} ${MONTHS_SHORT_ID[ws.getMonth()]} - ${we.getDate()} ${MONTHS_SHORT_ID[we.getMonth()]} ${we.getFullYear()}`;
      buckets.push(
        populateBucket(
          `${sISO}_${eISO}`,
          shortLabel,
          `Minggu ${fullLabel}`,
          sISO,
          eISO,
          todayISO >= sISO && todayISO <= eISO
        )
      );
    }
  } else if (period === 'bulanan') {
    const targetYear = refDay.getFullYear() + offset;
    windowTitle = `Tahun ${targetYear} (Jan - Des)`;
    for (let m = 0; m < 12; m++) {
      const ms = new Date(targetYear, m, 1);
      const me = new Date(targetYear, m + 1, 0);
      const sISO = toLocalISO(ms);
      const eISO = toLocalISO(me);
      buckets.push(
        populateBucket(
          `${targetYear}-${String(m + 1).padStart(2, '0')}`,
          MONTHS_SHORT_ID[m],
          `${MONTHS_LONG_ID[m]} ${targetYear}`,
          sISO,
          eISO,
          targetYear === refDay.getFullYear() && m === refDay.getMonth()
        )
      );
    }
  } else {
    // Tahunan (5-year window)
    const count = 5;
    let maxYear = refDay.getFullYear();
    for (const e of entries) {
      const parsed = parseLocalDate(e.tanggal);
      if (parsed && parsed.getFullYear() > maxYear) {
        maxYear = parsed.getFullYear();
      }
    }
    const endYear = maxYear + offset * count;
    const startYear = endYear - (count - 1);
    windowTitle = `Periode ${startYear} - ${endYear}`;

    for (let y = startYear; y <= endYear; y++) {
      buckets.push(
        populateBucket(
          String(y),
          String(y),
          `Tahun ${y}`,
          `${y}-01-01`,
          `${y}-12-31`,
          y === refDay.getFullYear()
        )
      );
    }
  }

  const totalPaid = buckets.reduce((s, b) => s + b.paid, 0);
  const totalUnpaid = buckets.reduce((s, b) => s + b.unpaid, 0);
  const paidCount = buckets.reduce((s, b) => s + b.paidCount, 0);
  const unpaidCount = buckets.reduce((s, b) => s + b.unpaidCount, 0);
  const activeBuckets = buckets.filter((b) => b.paid > 0);
  const avgPaidPerActiveBucket =
    activeBuckets.length > 0 ? Math.round(totalPaid / activeBuckets.length) : 0;

  let peakBucket: FinanceBucket | null = null;
  for (const b of buckets) {
    if (b.paid > 0 && (!peakBucket || b.paid > peakBucket.paid)) {
      peakBucket = b;
    }
  }

  const windowEntries = buckets
    .flatMap((b) => b.entries)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));

  return {
    period,
    windowTitle,
    buckets,
    totalPaid,
    totalUnpaid,
    totalCombined: totalPaid + totalUnpaid,
    paidCount,
    unpaidCount,
    avgPaidPerActiveBucket,
    peakBucket,
    windowEntries,
  };
}

export function getCategoryBreakdown(
  entries: FinanceLedgerEntry[]
): CategoryBreakdownItem[] {
  const map = new Map<string, { paid: number; unpaid: number; count: number }>();
  for (const e of entries) {
    const prev = map.get(e.kategori) || { paid: 0, unpaid: 0, count: 0 };
    if (e.status === 'Lunas') prev.paid += e.nominal;
    else prev.unpaid += e.nominal;
    prev.count += 1;
    map.set(e.kategori, prev);
  }
  const grandTotal = entries.reduce((s, e) => s + e.nominal, 0);
  return Array.from(map.entries())
    .map(([kategori, v]) => {
      const total = v.paid + v.unpaid;
      return {
        kategori,
        paid: v.paid,
        unpaid: v.unpaid,
        total,
        count: v.count,
        sharePct: grandTotal > 0 ? Math.round((total / grandTotal) * 100) : 0,
      };
    })
    .sort((a, b) => b.total - a.total);
}

export function getTopClientsBreakdown(
  entries: FinanceLedgerEntry[],
  limit = 6
): ClientRevenueItem[] {
  const map = new Map<string, ClientRevenueItem>();
  for (const e of entries) {
    const key = e.clientId || e.klienNama.toLowerCase();
    const prev = map.get(key) || {
      clientKey: key,
      klienNama: e.klienNama,
      klienBrand: e.klienBrand,
      klienPhotoUrl: e.klienPhotoUrl,
      paid: 0,
      unpaid: 0,
      total: 0,
      count: 0,
    };
    if (!prev.klienPhotoUrl && e.klienPhotoUrl) {
      prev.klienPhotoUrl = e.klienPhotoUrl;
    }
    if (e.status === 'Lunas') prev.paid += e.nominal;
    else prev.unpaid += e.nominal;
    prev.total += e.nominal;
    prev.count += 1;
    map.set(key, prev);
  }
  return Array.from(map.values())
    .sort((a, b) => b.paid - a.paid || b.total - a.total)
    .slice(0, limit);
}

function escapeCSVCell(val: string | number): string {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates an Excel-ready UTF-8 BOM CSV ledger for accounting archival.
 */
export function buildFinanceCSV(entries: FinanceLedgerEntry[]): string {
  const header = [
    'Tanggal',
    'Referensi',
    'Klien',
    'Brand / Instansi',
    'Proyek / Layanan',
    'Kategori Jasa',
    'Skema',
    'Status',
    'Nominal (IDR)',
  ];
  const rows = entries.map((e) => [
    e.tanggal,
    e.sourceRef,
    e.klienNama,
    e.klienBrand || '',
    e.judul,
    e.kategori,
    e.skema,
    e.status,
    e.nominal,
  ]);

  const lines = [header, ...rows].map((r) => r.map(escapeCSVCell).join(','));
  return '\uFEFF' + lines.join('\r\n');
}
