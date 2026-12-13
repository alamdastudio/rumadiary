import type { AppSettings, Client, PackageItem, Project } from '../types';
import { getProjectBillingOverview } from './finance';
import { formatDateID, formatIDR, normalizeWhatsAppNumber } from './format';

export function getTrackingUrl(orderId: string): string {
  if (typeof window === 'undefined') return `/track/${orderId}`;
  return `${window.location.origin}/track/${orderId}`;
}

export interface BillingTemplateOverride {
  periodeTagihan?: string;
  nominalTagihan?: number;
  tanggalJatuhTempo?: string;
}

function resolveDefaultBillingVars(project: Project): {
  periode: string;
  nominal: number;
  jatuhTempo: string;
} {
  if (project.skemaPembayaran === 'Bulanan' && project.retainer) {
    const target =
      project.retainer.riwayatTagihan.find((r) => r.status !== 'Lunas') ||
      project.retainer.riwayatTagihan[0];
    if (target) {
      return {
        periode: target.periode,
        nominal: target.nominal,
        jatuhTempo: target.jatuhTempo,
      };
    }
    return {
      periode: `Bulanan (Tgl ${project.retainer.tanggalTagihan})`,
      nominal: project.retainer.biayaPerBulan,
      jatuhTempo: project.deadline,
    };
  }

  if (project.skemaPembayaran === 'Kontrak' && project.kontrak) {
    const target =
      project.kontrak.daftarTermin.find((t) => t.status !== 'Lunas') ||
      project.kontrak.daftarTermin[0];
    if (target) {
      return {
        periode: target.namaTermin,
        nominal: target.nominal,
        jatuhTempo: target.jatuhTempo,
      };
    }
    return {
      periode: `Kontrak ${project.kontrak.durasiKontrakBulan} Bulan`,
      nominal: project.kontrak.totalNilaiKontrak,
      jatuhTempo: project.deadline,
    };
  }

  return {
    periode: 'Pelunasan Proyek',
    nominal: project.keuangan.sisaTagihan || project.keuangan.totalTagihan,
    jatuhTempo: project.deadline,
  };
}

export function interpolateWhatsAppTemplate(
  templateText: string,
  params: {
    project: Project;
    client?: Client;
    pkg?: PackageItem;
    settings: AppSettings;
    billingOverride?: BillingTemplateOverride;
  }
): string {
  const { project, client, pkg, settings, billingOverride } = params;
  const sisaRevisi = Math.max(0, project.kuotaRevisi - project.revisiTerpakai);
  const trackingUrl = getTrackingUrl(project.id);
  const billingOverview = getProjectBillingOverview(project);
  const defaultBilling = resolveDefaultBillingVars(project);

  const periodeTagihan = billingOverride?.periodeTagihan || defaultBilling.periode;
  const nominalTagihan =
    billingOverride?.nominalTagihan !== undefined
      ? billingOverride.nominalTagihan
      : defaultBilling.nominal;
  const jatuhTempoRaw = billingOverride?.tanggalJatuhTempo || defaultBilling.jatuhTempo;

  const replacements: Record<string, string> = {
    '[Nama_Klien]': client?.nama || 'Klien',
    '[Nama_Travel]': client?.namaTravel || '-',
    '[Nama_Brand]': client?.namaTravel || '-',
    '[Nama_Studio]': settings.studio.namaStudio,
    '[Nomor_Order]': project.id,
    '[Judul_Proyek]': project.judulProyek,
    '[Nama_Paket]': pkg?.nama || project.namaPaketSnapshot || 'Paket Custom',
    '[Total_Tagihan]': formatIDR(billingOverview.primaryAmount),
    '[Sisa_Tagihan]': formatIDR(billingOverview.remainingAmount),
    '[Tanggal_Deadline]': formatDateID(project.deadline, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
    '[Periode_Tagihan]': periodeTagihan,
    '[Nominal_Tagihan]': formatIDR(nominalTagihan),
    '[Tanggal_Jatuh_Tempo]': formatDateID(jatuhTempoRaw, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
    '[Link_Tracking]': trackingUrl,
    '[Link_Preview]': project.linkPreview || '(Link preview belum diisi)',
    '[Link_Final]': project.linkFinal || '(Link final belum diisi)',
    '[Sisa_Revisi]': `${sisaRevisi}x`,
    '[Detail_Rekening]': settings.studio.detailRekening,
  };

  let result = templateText;
  for (const [token, value] of Object.entries(replacements)) {
    result = result.split(token).join(value);
  }
  return result;
}

export function buildWhatsAppUrl(phone: string, message?: string): string {
  const normalized = normalizeWhatsAppNumber(phone);
  const base = `https://wa.me/${normalized}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}
