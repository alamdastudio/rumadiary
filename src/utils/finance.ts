import type {
  AddonItem,
  ContractBilling,
  PaymentStatus,
  Project,
  ProjectFinance,
  RetainerBilling,
  SelectedAddon,
} from '../types';
import { getDaysUntilDeadline, parseLocalDate } from './format';

export function computeAddonSubtotal(
  addon: Pick<AddonItem, 'tipeHarga' | 'nilai'>,
  hargaDasar: number,
  qty = 1
): number {
  const safeQty = Math.max(1, Math.floor(qty || 1));
  if (addon.tipeHarga === 'percentage') {
    return Math.round((hargaDasar * addon.nilai) / 100);
  }
  return Math.round(addon.nilai * safeQty);
}

export function recalculateFinance(params: {
  hargaDasar: number;
  addons: SelectedAddon[];
  diskon: number;
  buktiTransfer: string;
  isPaid?: boolean;
  tanggalLunas?: string;
}): ProjectFinance {
  const hargaDasar = Math.max(0, Math.round(params.hargaDasar || 0));
  const normalizedAddons: SelectedAddon[] = params.addons.map((a) => ({
    ...a,
    qty: Math.max(1, Math.floor(a.qty || 1)),
    subtotal: computeAddonSubtotal(a, hargaDasar, a.qty),
  }));
  const addonsTotal = normalizedAddons.reduce((sum, a) => sum + a.subtotal, 0);
  const diskon = Math.max(0, Math.round(params.diskon || 0));
  const totalTagihan = Math.max(0, hargaDasar + addonsTotal - diskon);

  const isPaid = Boolean(params.isPaid);
  let tanggalLunas = params.tanggalLunas || '';
  if (isPaid && !tanggalLunas) {
    const now = new Date();
    tanggalLunas = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(now.getDate()).padStart(2, '0')}`;
  }

  const sisaTagihan = isPaid ? 0 : totalTagihan;
  const statusPembayaran: PaymentStatus = isPaid ? 'Lunas' : 'Belum Bayar';

  return {
    hargaDasar,
    addons: normalizedAddons,
    diskon,
    totalTagihan,
    tanggalLunas: isPaid ? tanggalLunas : undefined,
    sisaTagihan,
    statusPembayaran,
    buktiTransfer: params.buktiTransfer || '',
  };
}

export function getTotalTerbayar(finance: ProjectFinance): number {
  return finance.statusPembayaran === 'Lunas' ? finance.totalTagihan : 0;
}

export function getContractSummary(kontrak?: ContractBilling) {
  if (!kontrak) {
    return {
      totalNilai: 0,
      totalTerbayar: 0,
      sisaKontrak: 0,
      unpaidTerminTotal: 0,
      percentPaid: 0,
      statusPembayaran: 'Belum Bayar' as PaymentStatus,
    };
  }
  const totalTerbayar = kontrak.daftarTermin
    .filter((t) => t.status === 'Lunas')
    .reduce((sum, t) => sum + t.nominal, 0);
  const unpaidTerminTotal = kontrak.daftarTermin
    .filter((t) => t.status !== 'Lunas')
    .reduce((sum, t) => sum + t.nominal, 0);

  const totalNilai = Math.max(
    kontrak.totalNilaiKontrak || 0,
    totalTerbayar + unpaidTerminTotal
  );
  const sisaKontrak = Math.max(0, totalNilai - totalTerbayar);
  const percentPaid =
    totalNilai > 0 ? Math.min(100, Math.round((totalTerbayar / totalNilai) * 100)) : 0;

  let statusPembayaran: PaymentStatus = 'Belum Bayar';
  if (totalNilai > 0 && sisaKontrak === 0) statusPembayaran = 'Lunas';
  else if (totalTerbayar > 0) statusPembayaran = 'Sebagian';

  return {
    totalNilai,
    totalTerbayar,
    sisaKontrak,
    unpaidTerminTotal,
    percentPaid,
    statusPembayaran,
  };
}

export function getRetainerSummary(retainer?: RetainerBilling) {
  if (!retainer) {
    return {
      biayaPerBulan: 0,
      totalTerbayar: 0,
      totalBelumBayar: 0,
      unpaidCount: 0,
      statusPembayaran: 'Belum Bayar' as PaymentStatus,
    };
  }
  const totalTerbayar = retainer.riwayatTagihan
    .filter((r) => r.status === 'Lunas')
    .reduce((sum, r) => sum + r.nominal, 0);
  const unpaid = retainer.riwayatTagihan.filter((r) => r.status !== 'Lunas');
  const totalBelumBayar = unpaid.reduce((sum, r) => sum + r.nominal, 0);

  let statusPembayaran: PaymentStatus = 'Lunas';
  if (retainer.riwayatTagihan.length === 0) {
    statusPembayaran = 'Belum Bayar';
  } else if (unpaid.length === retainer.riwayatTagihan.length) {
    statusPembayaran = 'Belum Bayar';
  } else if (unpaid.length > 0) {
    statusPembayaran = 'Sebagian';
  }

  return {
    biayaPerBulan: retainer.biayaPerBulan,
    totalTerbayar,
    totalBelumBayar,
    unpaidCount: unpaid.length,
    statusPembayaran,
  };
}

/**
 * Unified billing display summary for any project across all 3 billing schemes.
 */
export function getProjectBillingOverview(project: Project): {
  primaryAmount: number;
  amountSuffix: string;
  paidAmount: number;
  remainingAmount: number;
  paymentStatus: PaymentStatus;
} {
  if (project.skemaPembayaran === 'Bulanan' && project.retainer) {
    const r = getRetainerSummary(project.retainer);
    return {
      primaryAmount: r.biayaPerBulan,
      amountSuffix: '/bln',
      paidAmount: r.totalTerbayar,
      remainingAmount: r.totalBelumBayar,
      paymentStatus: r.statusPembayaran,
    };
  }

  if (project.skemaPembayaran === 'Kontrak' && project.kontrak) {
    const c = getContractSummary(project.kontrak);
    return {
      primaryAmount: c.totalNilai,
      amountSuffix: ` (${project.kontrak.durasiKontrakBulan} bln)`,
      paidAmount: c.totalTerbayar,
      remainingAmount: c.sisaKontrak,
      paymentStatus: c.statusPembayaran,
    };
  }

  return {
    primaryAmount: project.keuangan.totalTagihan,
    amountSuffix: '',
    paidAmount: getTotalTerbayar(project.keuangan),
    remainingAmount: project.keuangan.sisaTagihan,
    paymentStatus: project.keuangan.statusPembayaran,
  };
}

export function isDateInCurrentMonth(dateStr?: string, reference = new Date()): boolean {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return false;
  return (
    parsed.getFullYear() === reference.getFullYear() &&
    parsed.getMonth() === reference.getMonth()
  );
}

/**
 * Combined monthly paid revenue across One-Time, Monthly Retainer, and Multi-Month Contract projects.
 */
export function calculateMonthlyPaidRevenue(
  projects: Project[],
  reference = new Date()
): number {
  return projects.reduce((sum, project) => {
    if (project.skemaPembayaran === 'Bulanan' && project.retainer) {
      const paidThisMonth = project.retainer.riwayatTagihan
        .filter(
          (entry) =>
            entry.status === 'Lunas' &&
            (isDateInCurrentMonth(entry.tanggalBayar, reference) ||
              isDateInCurrentMonth(entry.jatuhTempo, reference))
        )
        .reduce((s, e) => s + e.nominal, 0);
      return sum + paidThisMonth;
    }

    if (project.skemaPembayaran === 'Kontrak' && project.kontrak) {
      const paidThisMonth = project.kontrak.daftarTermin
        .filter(
          (t) =>
            t.status === 'Lunas' &&
            (isDateInCurrentMonth(t.tanggalBayar, reference) ||
              isDateInCurrentMonth(t.jatuhTempo, reference))
        )
        .reduce((s, t) => s + t.nominal, 0);
      return sum + paidThisMonth;
    }

    // One-Time (Per-Proyek — no DP)
    const f = project.keuangan;
    const paid = getTotalTerbayar(f);
    if (paid <= 0) return sum;
    const relevantInMonth =
      isDateInCurrentMonth(f.tanggalLunas, reference) ||
      isDateInCurrentMonth(project.tanggalOrder, reference);
    return relevantInMonth ? sum + paid : sum;
  }, 0);
}

/**
 * Combined total receivables (piutang) across One-Time, Monthly Retainer, and Multi-Month Contract projects.
 */
export function calculateTotalReceivables(projects: Project[]): number {
  return projects.reduce((sum, project) => {
    const overview = getProjectBillingOverview(project);
    return sum + overview.remainingAmount;
  }, 0);
}

export interface UpcomingDueBillingItem {
  id: string;
  projectId: string;
  projectTitle: string;
  clientId: string;
  scheme: 'Bulanan' | 'Kontrak';
  label: string;
  jatuhTempo: string;
  nominal: number;
  daysUntil: number;
  itemId?: string;
}

export function getUpcomingBillingReminders(
  projects: Project[],
  reference = new Date()
): UpcomingDueBillingItem[] {
  const items: UpcomingDueBillingItem[] = [];

  for (const project of projects) {
    if (project.skemaPembayaran === 'Bulanan' && project.retainer) {
      const r = project.retainer;
      if (r.statusLangganan === 'Berakhir') continue;

      const unpaidEntries = r.riwayatTagihan.filter((e) => e.status !== 'Lunas');
      if (unpaidEntries.length > 0) {
        for (const entry of unpaidEntries) {
          const days = getDaysUntilDeadline(entry.jatuhTempo) ?? 0;
          items.push({
            id: `${project.id}-${entry.id}`,
            projectId: project.id,
            projectTitle: project.judulProyek,
            clientId: project.clientId,
            scheme: 'Bulanan',
            label: `Retainer ${entry.periode}`,
            jatuhTempo: entry.jatuhTempo,
            nominal: entry.nominal,
            daysUntil: days,
            itemId: entry.id,
          });
        }
      } else if (r.statusLangganan === 'Aktif') {
        const year = reference.getFullYear();
        const month = reference.getMonth();
        const maxDay = new Date(year, month + 1, 0).getDate();
        let nextDue = new Date(year, month, Math.min(r.tanggalTagihan, maxDay));
        const todayStart = new Date(year, month, reference.getDate());
        if (nextDue.getTime() < todayStart.getTime()) {
          const nextMax = new Date(year, month + 2, 0).getDate();
          nextDue = new Date(year, month + 1, Math.min(r.tanggalTagihan, nextMax));
        }
        const isoDue = `${nextDue.getFullYear()}-${String(nextDue.getMonth() + 1).padStart(
          2,
          '0'
        )}-${String(nextDue.getDate()).padStart(2, '0')}`;
        const days = getDaysUntilDeadline(isoDue) ?? 30;
        if (days <= 14) {
          const periodLabel = new Intl.DateTimeFormat('id-ID', {
            month: 'short',
            year: 'numeric',
          }).format(nextDue);
          items.push({
            id: `${project.id}-upcoming-${isoDue}`,
            projectId: project.id,
            projectTitle: project.judulProyek,
            clientId: project.clientId,
            scheme: 'Bulanan',
            label: `Jadwal Tagihan ${periodLabel}`,
            jatuhTempo: isoDue,
            nominal: r.biayaPerBulan,
            daysUntil: days,
          });
        }
      }
    }

    if (project.skemaPembayaran === 'Kontrak' && project.kontrak) {
      for (const termin of project.kontrak.daftarTermin) {
        if (termin.status === 'Lunas') continue;
        const days = getDaysUntilDeadline(termin.jatuhTempo) ?? 0;
        items.push({
          id: `${project.id}-${termin.id}`,
          projectId: project.id,
          projectTitle: project.judulProyek,
          clientId: project.clientId,
          scheme: 'Kontrak',
          label: termin.namaTermin,
          jatuhTempo: termin.jatuhTempo,
          nominal: termin.nominal,
          daysUntil: days,
          itemId: termin.id,
        });
      }
    }
  }

  return items.sort((a, b) => a.daysUntil - b.daysUntil);
}
