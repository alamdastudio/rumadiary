import { useEffect, useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDateID, formatIDR, formatWhatsAppDisplay } from '../../utils/format';
import {
  calculatePayloadTotals,
  extractAccountNumber,
  sanitizeShareablePayload,
  type ShareableInvoicePayload,
} from '../../utils/invoiceShare';
import { deriveAccentPalette } from '../../utils/themeAccent';
import { BrandLogo } from '../ui/BrandLogo';

interface InvoiceDocumentProps {
  payload: ShareableInvoicePayload;
  accentColor?: string;
  showCopyAccount?: boolean;
}

export function InvoiceDocument({
  payload,
  accentColor,
  showCopyAccount = true,
}: InvoiceDocumentProps) {
  const { settings, clients } = useApp();
  const [copiedAcc, setCopiedAcc] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);

  const cleanPayload = useMemo(() => sanitizeShareablePayload(payload), [payload]);
  const clientPhoto = useMemo(() => {
    if (cleanPayload.cp) return cleanPayload.cp;
    const matched = clients.find(
      (c) => c.nama.trim().toLowerCase() === cleanPayload.cn.trim().toLowerCase()
    );
    return matched?.photoUrl?.trim() || undefined;
  }, [cleanPayload.cp, cleanPayload.cn, clients]);

  useEffect(() => {
    setPhotoFailed(false);
  }, [clientPhoto]);
  const activeAccent = accentColor || settings.accentColor;
  const palette = useMemo(() => deriveAccentPalette(activeAccent), [activeAccent]);

  const { subtotal, diskon, total } = calculatePayloadTotals(cleanPayload);
  const accountNumber = extractAccountNumber(cleanPayload.sr);
  const isPaid = cleanPayload.s === 1;
  const brandPrimary = palette.btnLight;

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(accountNumber);
      setCopiedAcc(true);
      setTimeout(() => setCopiedAcc(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <article className="print-only-container bg-white text-[#1D1D1F] rounded-[14px] sm:rounded-[18px] print:rounded-none border border-black/[0.09] print:border-0 shadow-[0_14px_40px_-14px_rgba(15,23,42,0.18)] print:shadow-none overflow-hidden w-full max-w-[794px] mx-auto flex flex-col sm:min-h-[1060px] print:min-h-[275mm]">
      {/* Top Signature Brand Accent Strip */}
      <div className="h-2 sm:h-2.5 shrink-0" style={{ backgroundColor: brandPrimary }} />

      {/* Full A4 Editorial Canvas */}
      <div className="flex-1 flex flex-col p-4 sm:px-12 sm:py-11 print:px-10 print:py-9">
        {/* 1. Header: Official Studio Emblem + INVOICE Wordmark */}
        <header className="flex items-start justify-between gap-3 sm:gap-5 pb-4 sm:pb-7 border-b border-[#E5E5EA]">
          <div className="flex items-start gap-2.5 sm:gap-4 min-w-0">
            <BrandLogo
              size={58}
              accentColor={activeAccent}
              title={cleanPayload.sn}
              className="h-11 w-11 sm:h-[58px] sm:w-[58px] rounded-[11px] sm:rounded-[14px] shadow-sm"
            />
            <div className="min-w-0">
              <h1 className="text-[16px] sm:text-[23px] font-bold tracking-[-0.025em] text-[#1D1D1F] leading-tight">
                {cleanPayload.sn}
              </h1>
              <p className="text-[11.5px] sm:text-[13.5px] text-[#515154] mt-0.5 sm:mt-1 leading-snug max-w-[300px]">
                {cleanPayload.st}
              </p>
              {cleanPayload.sw && (
                <p className="text-[11px] sm:text-[13px] text-[#515154] mt-0.5 sm:mt-1 tabular-nums">
                  WhatsApp: {formatWhatsAppDisplay(cleanPayload.sw)}
                </p>
              )}
            </div>
          </div>

          <div className="text-right shrink-0">
            <div
              className="text-[16px] sm:text-[28px] font-bold tracking-[0.04em] leading-none"
              style={{ color: brandPrimary }}
            >
              INVOICE
            </div>
            <div className="text-[12.5px] sm:text-[16px] font-bold text-[#1D1D1F] tabular-nums mt-1 sm:mt-2">
              {cleanPayload.n}
            </div>
            <div className="text-[11px] sm:text-[13px] text-[#515154] tabular-nums mt-0.5 sm:mt-1">
              Terbit: {formatDateID(cleanPayload.i)}
            </div>
            {isPaid && (
              <div className="mt-2 sm:mt-2.5 inline-block">
                <span className="inline-flex items-center px-2.5 sm:px-3.5 py-0.5 sm:py-1 rounded-[8px] border border-emerald-700/50 text-emerald-800 bg-emerald-50 text-[11px] sm:text-xs font-bold tracking-[0.06em]">
                  LUNAS
                </span>
              </div>
            )}
          </div>
        </header>

        {/* 2. Client & Billing Metadata */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 py-4 sm:py-7">
          <div>
            <div className="text-[11px] sm:text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#636366] mb-1.5 sm:mb-2">
              Ditagihkan Kepada
            </div>
            <div className="flex items-center gap-3 sm:gap-3.5">
              {clientPhoto && !photoFailed && (
                <div className="h-10 w-10 sm:h-[52px] sm:w-[52px] rounded-full overflow-hidden border border-[#E5E5EA] bg-[#FAF8F6] shrink-0 shadow-[0_1px_3px_rgba(15,23,42,0.08)]">
                  <img
                    src={clientPhoto}
                    alt={`Foto profil ${cleanPayload.cn}`}
                    width={52}
                    height={52}
                    onError={() => setPhotoFailed(true)}
                    className="h-full w-full object-cover block"
                  />
                </div>
              )}
              <div className="min-w-0">
                <div className="text-[16px] sm:text-[19px] font-bold tracking-[-0.015em] text-[#1D1D1F] leading-snug">
                  {cleanPayload.cn}
                </div>
                {cleanPayload.cb && (
                  <div className="text-[13px] sm:text-[14px] font-medium text-[#515154] mt-0.5">
                    {cleanPayload.cb}
                  </div>
                )}
                {cleanPayload.cw && (
                  <div className="text-[12px] sm:text-[13px] text-[#515154] mt-0.5 tabular-nums">
                    {formatWhatsAppDisplay(cleanPayload.cw)}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="pt-3.5 border-t border-[#F0F0F3] sm:pt-0 sm:border-t-0 sm:text-right">
            <div className="text-[11px] sm:text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#636366] mb-1.5 sm:mb-2">
              Detail Tagihan
            </div>
            <div className="text-[14px] sm:text-[16px] font-semibold text-[#1D1D1F] leading-snug">
              {cleanPayload.t}
            </div>
            {isPaid && cleanPayload.p && (
              <div className="text-[12.5px] sm:text-[13px] text-emerald-800 mt-1 tabular-nums font-semibold">
                Dibayar pada {formatDateID(cleanPayload.p)}
              </div>
            )}
          </div>
        </section>

        {/* 3. Itemized Service Table (Unified 4-Column A4 Layout Matching PDF 1:1) */}
        <section>
          {/* Desktop / Tablet / Print 4-Column Table */}
          <div className="hidden sm:block print:block rounded-[12px] border border-[#E5E5EA] overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr
                  className="text-white text-[12px] font-bold uppercase tracking-[0.06em]"
                  style={{ backgroundColor: brandPrimary }}
                >
                  <th className="py-3.5 px-4">Deskripsi Layanan</th>
                  <th className="py-3.5 px-2 text-center w-[68px]">Qty</th>
                  <th className="py-3.5 px-3 text-right w-[138px]">Harga</th>
                  <th className="py-3.5 px-4 text-right w-[144px]">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5EA]">
                {cleanPayload.it.map(([desc, qty, price, subdesc], idx) => (
                  <tr
                    key={`${desc}-${idx}`}
                    className={idx % 2 === 1 ? 'bg-[#FAF9F7]' : 'bg-white'}
                  >
                    <td className="py-4 px-4 align-top">
                      <div className="text-[14.5px] font-semibold text-[#1D1D1F] leading-snug">
                        {desc}
                      </div>
                      {subdesc && (
                        <div className="text-[12.5px] text-[#515154] mt-1 leading-relaxed">
                          {subdesc}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-2 text-center align-top text-[14px] text-[#515154] tabular-nums">
                      {qty}
                    </td>
                    <td className="py-4 px-3 text-right align-top text-[14px] text-[#515154] tabular-nums whitespace-nowrap">
                      {formatIDR(price)}
                    </td>
                    <td className="py-4 px-4 text-right align-top text-[14.5px] font-bold text-[#1D1D1F] tabular-nums whitespace-nowrap">
                      {formatIDR(qty * price)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Reflow (< 640px, never overflows horizontally) */}
          <div className="sm:hidden print:hidden rounded-[12px] border border-[#E5E5EA] overflow-hidden">
            <div
              className="px-3.5 py-2.5 text-white text-[11.5px] font-bold uppercase tracking-[0.06em] flex items-center justify-between"
              style={{ backgroundColor: brandPrimary }}
            >
              <span>Deskripsi Layanan</span>
              <span>Jumlah</span>
            </div>
            <div className="divide-y divide-[#E5E5EA]">
              {cleanPayload.it.map(([desc, qty, price, subdesc], idx) => (
                <div
                  key={`${desc}-${idx}`}
                  className={`p-3.5 space-y-1.5 ${
                    idx % 2 === 1 ? 'bg-[#FAF9F7]' : 'bg-white'
                  }`}
                >
                  <div className="text-[13.5px] font-semibold text-[#1D1D1F] leading-snug">
                    {desc}
                  </div>
                  {subdesc && (
                    <div className="text-[12px] text-[#515154] leading-relaxed">
                      {subdesc}
                    </div>
                  )}
                  <div className="pt-1 flex items-center justify-between gap-2 text-[13px] tabular-nums">
                    <span className="text-[#515154]">
                      {qty} × {formatIDR(price)}
                    </span>
                    <span className="font-bold text-[#1D1D1F]">
                      {formatIDR(qty * price)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Totals Summary (Aligned on exact Jumlah right axis) */}
        <section className="mt-5 sm:mt-7 flex justify-end">
          <div className="w-full sm:w-[348px] space-y-2 sm:space-y-2.5">
            <div className="flex items-center justify-between text-[13.5px] sm:text-[14px] text-[#515154] px-3.5 sm:px-4">
              <span>Subtotal</span>
              <span className="tabular-nums font-semibold text-[#1D1D1F]">
                {formatIDR(subtotal)}
              </span>
            </div>

            {diskon > 0 && (
              <div className="flex items-center justify-between text-[13.5px] sm:text-[14px] text-[#515154] px-3.5 sm:px-4">
                <span>Diskon</span>
                <span className="tabular-nums font-semibold text-emerald-800">
                  -{formatIDR(diskon)}
                </span>
              </div>
            )}

            <div
              className={`rounded-[12px] px-3.5 py-3 sm:px-4 sm:py-3.5 border flex items-center justify-between gap-3 ${
                isPaid
                  ? 'bg-emerald-50/90 border-emerald-700/25'
                  : 'bg-[#FAF7F5] border-[#E5DDD8]'
              }`}
            >
              <span className="text-[13px] sm:text-[13.5px] font-bold uppercase tracking-[0.04em] text-[#1D1D1F]">
                {isPaid ? 'Total Dibayar' : 'Total Tagihan'}
              </span>
              <span
                className="text-[17px] sm:text-[20px] font-bold tabular-nums whitespace-nowrap"
                style={{ color: isPaid ? '#065F46' : brandPrimary }}
              >
                {formatIDR(total)}
              </span>
            </div>
          </div>
        </section>

        {/* 5. Optional Notes */}
        {cleanPayload.note && cleanPayload.note.trim() && (
          <section className="mt-5 sm:mt-6 rounded-[12px] bg-[#FAF9F7] border border-[#E5E5EA] px-3.5 py-3 sm:px-4 sm:py-3.5 text-[12.5px] sm:text-[13px] text-[#3F3F46] leading-relaxed whitespace-pre-line">
            <span className="text-[11px] sm:text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#636366] block mb-1">
              Catatan
            </span>
            {cleanPayload.note}
          </section>
        )}

        {/* 6. Bottom-Anchored Full A4 Payment & Closing Zone */}
        <footer className="mt-6 sm:mt-auto sm:pt-10 print:mt-auto print:pt-8 space-y-4 sm:space-y-5">
          <div className="relative rounded-[12px] bg-[#FAF8F6] border border-[#E5E5EA] overflow-hidden">
            <div
              className="absolute top-3.5 bottom-3.5 left-3.5 w-1 rounded-full"
              style={{ backgroundColor: brandPrimary }}
            />
            <div className="pl-6 pr-3.5 py-3.5 sm:pl-8 sm:pr-5 sm:py-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] sm:text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#636366]">
                  Informasi Pembayaran
                </div>
                <div
                  className="text-[14.5px] sm:text-[17px] font-bold mt-1 tabular-nums leading-snug break-words"
                  style={{ color: brandPrimary }}
                >
                  {cleanPayload.sr}
                </div>
                <div className="text-[12.5px] sm:text-[13px] text-[#515154] mt-1 leading-snug">
                  Cantumkan{' '}
                  <strong className="font-semibold text-[#1D1D1F]">
                    {cleanPayload.n}
                  </strong>{' '}
                  saat konfirmasi transfer.
                </div>
              </div>

              {showCopyAccount && !isPaid && (
                <button
                  type="button"
                  onClick={handleCopyAccount}
                  className="no-print inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] sm:min-h-[40px] rounded-[10px] liquid-btn-primary text-xs font-semibold transition cursor-pointer shrink-0"
                >
                  {copiedAcc ? (
                    <>
                      <Check className="w-3.5 h-3.5" strokeWidth={2.3} />
                      <span>Tersalin ({accountNumber})</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Salin No. Rek</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <div className="pt-3.5 sm:pt-4 border-t border-[#E5E5EA] text-center text-[12px] sm:text-[12.5px] text-[#515154]">
            Terima kasih telah bekerja sama dengan {cleanPayload.sn}.
          </div>
        </footer>
      </div>

      {/* Bottom Framing Brand Accent Strip */}
      <div className="h-1 sm:h-1.5 shrink-0" style={{ backgroundColor: brandPrimary }} />
    </article>
  );
}
