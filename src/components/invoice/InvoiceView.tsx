import { useState } from 'react';
import { Check, Copy, Download, Printer } from 'lucide-react';
import type {
  AppSettings,
  Client,
  InvoiceTarget,
  PackageItem,
  Project,
} from '../../types';
import { getContractSummary } from '../../utils/finance';
import { formatDateID, formatIDR, formatWhatsAppDisplay } from '../../utils/format';
import { formatProjectSpecLabel } from '../../utils/projectSpecs';
import {
  buildPayloadFromProject,
  buildWhatsAppBillingMessage,
} from '../../utils/invoiceShare';
import { downloadInvoicePdf } from '../../utils/pdfGenerator';
import { BrandLogo } from '../ui/BrandLogo';

interface InvoiceViewProps {
  project: Project;
  client?: Client;
  pkg?: PackageItem;
  settings: AppSettings;
  target?: InvoiceTarget;
  showPrintButton?: boolean;
}

export function InvoiceView({
  project,
  client,
  pkg,
  settings,
  target,
  showPrintButton = true,
}: InvoiceViewProps) {
  // Determine effective mode
  const mode: InvoiceTarget['type'] =
    target?.type ||
    (project.skemaPembayaran === 'Bulanan'
      ? 'retainer'
      : project.skemaPembayaran === 'Kontrak'
        ? 'termin'
        : 'one-time');

  const retainerEntry =
    mode === 'retainer' && project.retainer
      ? project.retainer.riwayatTagihan.find((r) => r.id === target?.itemId) ||
        project.retainer.riwayatTagihan[0]
      : undefined;

  const terminIndex =
    mode === 'termin' && project.kontrak
      ? Math.max(
          0,
          project.kontrak.daftarTermin.findIndex((t) => t.id === target?.itemId)
        )
      : 0;
  const terminEntry =
    mode === 'termin' && project.kontrak
      ? project.kontrak.daftarTermin[terminIndex]
      : undefined;

  // Build Invoice Number, Date, and Stamp based on mode
  let invoiceNumber = `INV-${project.id}`;
  let invoiceDate = project.tanggalOrder;
  let dueDate = project.deadline;
  let billingCaption =
    project.skemaPembayaran === 'Per-Proyek'
      ? `Proyek Satuan (${project.opsiBayarSatuan || 'Bayar Penuh di Akhir'})`
      : project.skemaPembayaran;
  let stampText: 'LUNAS' | 'BELUM BAYAR' = 'BELUM BAYAR';

  if (mode === 'retainer' && retainerEntry) {
    const slug = retainerEntry.periode
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 7);
    invoiceNumber = `INV-${project.id}-${slug || 'BLN'}`;
    invoiceDate = retainerEntry.tanggalBayar || retainerEntry.jatuhTempo;
    dueDate = retainerEntry.jatuhTempo;
    billingCaption = `Langganan Bulanan - Periode ${retainerEntry.periode}`;
    stampText = retainerEntry.status === 'Lunas' ? 'LUNAS' : 'BELUM BAYAR';
  } else if (mode === 'termin' && terminEntry && project.kontrak) {
    invoiceNumber = `INV-${project.id}-T${terminIndex + 1}`;
    invoiceDate = terminEntry.tanggalBayar || terminEntry.jatuhTempo;
    dueDate = terminEntry.jatuhTempo;
    billingCaption = `Termin ${terminIndex + 1} dari ${project.kontrak.daftarTermin.length} - ${terminEntry.namaTermin}`;
    stampText = terminEntry.status === 'Lunas' ? 'LUNAS' : 'BELUM BAYAR';
  } else {
    const f = project.keuangan;
    stampText = f.statusPembayaran === 'Lunas' ? 'LUNAS' : 'BELUM BAYAR';
  }

  const stampStyles =
    stampText === 'LUNAS'
      ? 'border-emerald-700/70 text-emerald-800 bg-emerald-50/70'
      : 'border-rose-600/70 text-rose-700 bg-rose-50/70';

  const f = project.keuangan;
  const contractSummary = getContractSummary(project.kontrak);
  const [copiedDraft, setCopiedDraft] = useState(false);

  const sharePayload = buildPayloadFromProject(
    project,
    client,
    pkg,
    settings.studio,
    target
  );
  const draftMessage = buildWhatsAppBillingMessage(sharePayload);

  const handleCopyDraft = async () => {
    try {
      await navigator.clipboard.writeText(draftMessage);
      setCopiedDraft(true);
      setTimeout(() => setCopiedDraft(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-4">
      {showPrintButton && (
        <div className="no-print flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCopyDraft}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full liquid-btn-glass text-xs font-semibold cursor-pointer"
          >
            {copiedDraft ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" strokeWidth={2.2} />
            ) : (
              <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
            )}
            <span>{copiedDraft ? 'Draft Tersalin' : 'Salin Draft Pesan'}</span>
          </button>

          <button
            type="button"
            onClick={() => downloadInvoicePdf(sharePayload)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full liquid-btn-primary text-[13px] font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" strokeWidth={1.9} />
            <span>Unduh PDF</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full liquid-btn-glass text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-4 h-4" strokeWidth={1.75} />
            <span>Cetak</span>
          </button>
        </div>
      )}

      {/* Apple Digital Receipt Surface: always crisp white paper for print & screenshot clarity */}
      <article className="print-only-container bg-white text-[#1D1D1F] rounded-[24px] border border-black/[0.08] shadow-[0_2px_18px_rgba(0,0,0,0.08)] overflow-hidden max-w-2xl mx-auto">
        <div className="h-1.5 bg-[var(--accent-emerald)]" />

        <div className="p-6 sm:p-9 space-y-7">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-black/[0.07]">
            <div className="flex items-start gap-3.5">
              <BrandLogo
                size={44}
                accentColor={settings.accentColor}
                title={settings.studio.namaStudio}
                className="h-11 w-11 rounded-xl"
              />
              <div>
                <h1 className="text-[19px] font-semibold tracking-tight text-[#1D1D1F]">
                  {settings.studio.namaStudio}
                </h1>
                <p className="text-xs text-[#515154] mt-0.5 max-w-xs">
                  {settings.studio.tagline}
                </p>
                <p className="text-xs text-[#636366] mt-1 tabular-nums">
                  WhatsApp: {formatWhatsAppDisplay(settings.studio.whatsappEditor)}
                </p>
              </div>
            </div>

            <div className="sm:text-right">
              <div className="text-xs font-semibold uppercase tracking-[0.06em] text-[#636366]">
                Nota Pembayaran
              </div>
              <div className="text-[16px] font-semibold text-[#1D1D1F] tabular-nums mt-0.5">
                {invoiceNumber}
              </div>
              <div className="text-xs text-[#515154] tabular-nums mt-1">
                Tanggal: {formatDateID(invoiceDate)}
              </div>
              <div className="mt-2.5 inline-block">
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full border text-xs font-bold tracking-[0.04em] ${stampStyles}`}
                >
                  {stampText}
                </span>
              </div>
            </div>
          </div>

          {/* Client & Project Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-[13px]">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.04em] text-[#636366] mb-1.5">
                Ditagihkan Kepada
              </div>
              <div className="font-semibold text-[#1D1D1F] text-[15px]">
                {client?.nama || 'Klien'}
              </div>
              {client?.namaTravel && (
                <div className="text-[#515154] mt-0.5">{client.namaTravel}</div>
              )}
              <div className="text-[#515154] mt-0.5">{client?.kategori}</div>
              {client?.whatsapp && (
                <div className="text-[#636366] text-xs mt-1 tabular-nums">
                  {formatWhatsAppDisplay(client.whatsapp)}
                </div>
              )}
            </div>

            <div className="sm:text-right">
              <div className="text-xs font-semibold uppercase tracking-[0.04em] text-[#636366] mb-1.5">
                Detail Layanan
              </div>
              <div className="font-semibold text-[#1D1D1F]">
                {project.judulProyek}
              </div>
              <div className="text-xs font-medium text-[var(--accent-btn-light,#500410)] mt-1">
                {billingCaption}
              </div>
              <div className="text-[#515154] text-xs mt-0.5 tabular-nums">
                Jatuh Tempo / Target: {formatDateID(dueDate)}
              </div>
            </div>
          </div>

          {/* Itemized Table - Dynamic per Billing Scheme */}
          <div className="rounded-2xl border border-black/[0.08] overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F5F5F7] border-b border-black/[0.08] text-xs font-semibold uppercase tracking-[0.03em] text-[#515154]">
                  <th className="py-2.5 px-4">Deskripsi Layanan</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-4 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06] text-[13px]">
                {mode === 'retainer' && retainerEntry && project.retainer ? (
                  <tr>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#1D1D1F]">
                        Retainer Bulanan - Periode {retainerEntry.periode}
                      </div>
                      <div className="text-xs text-[#636366] mt-0.5">
                        {project.kategoriVideo} · Kuota {project.retainer.kuotaVideoBulanan} / Bulan ({formatProjectSpecLabel(project)})
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-center text-[#515154] tabular-nums">
                      1 Bln
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-[#1D1D1F] tabular-nums">
                      {formatIDR(retainerEntry.nominal)}
                    </td>
                  </tr>
                ) : mode === 'termin' && terminEntry && project.kontrak ? (
                  <tr>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#1D1D1F]">
                        {terminEntry.namaTermin}
                      </div>
                      <div className="text-xs text-[#515154] mt-0.5">
                        Bagian dari Kontrak {project.kontrak.durasiKontrakBulan} Bulan (Total Nilai Kontrak:{' '}
                        {formatIDR(contractSummary.totalNilai)}) · {project.kategoriVideo}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-center text-[#515154] tabular-nums">
                      {terminIndex + 1}/{project.kontrak.daftarTermin.length}
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-[#1D1D1F] tabular-nums">
                      {formatIDR(terminEntry.nominal)}
                    </td>
                  </tr>
                ) : (
                  <>
                    <tr>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[#1D1D1F]">
                          {pkg?.nama || project.namaPaketSnapshot || project.kategoriVideo}
                        </div>
                        <div className="text-xs text-[#515154] mt-0.5">
                          {project.kategoriVideo} · {formatProjectSpecLabel(project)} · Kuota Revisi {project.kuotaRevisi}x
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-center text-[#515154] tabular-nums">
                        1
                      </td>
                      <td className="py-3.5 px-4 text-right font-medium text-[#1D1D1F] tabular-nums">
                        {formatIDR(f.hargaDasar)}
                      </td>
                    </tr>

                    {f.addons.map((addon) => (
                      <tr key={addon.addonId}>
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#1D1D1F]">{addon.nama}</div>
                          <div className="text-xs text-[#515154]">
                            {addon.tipeHarga === 'percentage'
                              ? `Tambahan +${addon.nilai}% paket dasar`
                              : `${formatIDR(addon.nilai)} / ${addon.satuan}`}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center text-[#6E6E73] tabular-nums">
                          {addon.qty}
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-[#1D1D1F] tabular-nums">
                          {formatIDR(addon.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </>
                )}
              </tbody>
            </table>
          </div>

          {/* Totals Section */}
          <div className="flex justify-end">
            {mode === 'retainer' && retainerEntry ? (
              <div className="w-full sm:w-80 space-y-2 text-[13px]">
                <div className="flex items-center justify-between pt-1 text-[15px]">
                  <span className="font-semibold text-[#1D1D1F]">Total Tagihan Periode</span>
                  <span className="font-semibold text-[#1D1D1F] tabular-nums">
                    {formatIDR(retainerEntry.nominal)}
                  </span>
                </div>
                {retainerEntry.status === 'Lunas' && retainerEntry.tanggalBayar && (
                  <div className="flex items-center justify-between text-[#6E6E73]">
                    <span>Tanggal Dibayar</span>
                    <span className="tabular-nums font-medium text-emerald-700">
                      {formatDateID(retainerEntry.tanggalBayar)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-2.5 border-t border-black/[0.08] text-[15px]">
                  <span className="font-semibold text-[#1D1D1F]">Sisa Tagihan</span>
                  <span
                    className={`font-bold tabular-nums ${
                      retainerEntry.status === 'Lunas'
                        ? 'text-emerald-700'
                        : 'text-[#B45309]'
                    }`}
                  >
                    {formatIDR(retainerEntry.status === 'Lunas' ? 0 : retainerEntry.nominal)}
                  </span>
                </div>
              </div>
            ) : mode === 'termin' && terminEntry ? (
              <div className="w-full sm:w-80 space-y-2 text-[13px]">
                <div className="flex items-center justify-between text-[#6E6E73]">
                  <span>Total Nilai Kontrak</span>
                  <span className="tabular-nums font-medium text-[#1D1D1F]">
                    {formatIDR(contractSummary.totalNilai)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-black/[0.07] text-[15px]">
                  <span className="font-semibold text-[#1D1D1F]">Nominal Termin Ini</span>
                  <span className="font-semibold text-[#1D1D1F] tabular-nums">
                    {formatIDR(terminEntry.nominal)}
                  </span>
                </div>
                {terminEntry.status === 'Lunas' && terminEntry.tanggalBayar && (
                  <div className="flex items-center justify-between text-[#6E6E73]">
                    <span>Tanggal Dibayar</span>
                    <span className="tabular-nums font-medium text-emerald-700">
                      {formatDateID(terminEntry.tanggalBayar)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-2.5 border-t border-black/[0.08] text-[15px]">
                  <span className="font-semibold text-[#1D1D1F]">
                    Sisa Termin Ini
                  </span>
                  <span
                    className={`font-bold tabular-nums ${
                      terminEntry.status === 'Lunas'
                        ? 'text-emerald-700'
                        : 'text-[#B45309]'
                    }`}
                  >
                    {formatIDR(terminEntry.status === 'Lunas' ? 0 : terminEntry.nominal)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="w-full sm:w-80 space-y-2 text-[13px]">
                {f.diskon > 0 && (
                  <div className="flex items-center justify-between text-[#6E6E73]">
                    <span>Diskon</span>
                    <span className="tabular-nums text-emerald-700 font-medium">
                      -{formatIDR(f.diskon)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-black/[0.07] text-[15px]">
                  <span className="font-semibold text-[#1D1D1F]">Total Tagihan</span>
                  <span className="font-semibold text-[#1D1D1F] tabular-nums">
                    {formatIDR(f.totalTagihan)}
                  </span>
                </div>

                {f.statusPembayaran === 'Lunas' && f.tanggalLunas && (
                  <div className="flex items-center justify-between text-[#6E6E73]">
                    <span>Tanggal Dibayar</span>
                    <span className="tabular-nums font-medium text-emerald-700">
                      {formatDateID(f.tanggalLunas)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2.5 border-t border-black/[0.08] text-[15px]">
                  <span className="font-semibold text-[#1D1D1F]">Sisa Tagihan</span>
                  <span
                    className={`font-bold tabular-nums ${
                      f.sisaTagihan === 0 ? 'text-emerald-700' : 'text-[#B45309]'
                    }`}
                  >
                    {formatIDR(f.sisaTagihan)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Payment Info Footer */}
          <div className="rounded-2xl bg-[#F5F5F7] border border-black/[0.05] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.04em] text-[#636366]">
                Informasi Rekening Pembayaran
              </div>
              <div className="text-[14px] font-semibold text-[#1D1D1F] mt-1 tabular-nums">
                {settings.studio.detailRekening}
              </div>
            </div>
            <div className="text-xs text-[#515154] sm:text-right leading-relaxed">
              Mohon sertakan nomor invoice{' '}
              <strong className="text-[#1D1D1F]">{invoiceNumber}</strong> saat konfirmasi transfer.
            </div>
          </div>

          <div className="text-center text-xs text-[#636366] pt-1">
            Terima kasih atas kepercayaan Anda bekerja sama bersama {settings.studio.namaStudio}.
          </div>
        </div>
      </article>
    </div>
  );
}
