import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDateID, formatIDR, formatWhatsAppDisplay } from '../../utils/format';
import {
  calculatePayloadTotals,
  extractAccountNumber,
  type ShareableInvoicePayload,
} from '../../utils/invoiceShare';
import { BrandLogo } from '../ui/BrandLogo';

interface InvoiceDocumentProps {
  payload: ShareableInvoicePayload;
  showCopyAccount?: boolean;
}

export function InvoiceDocument({
  payload,
  showCopyAccount = true,
}: InvoiceDocumentProps) {
  const { settings } = useApp();
  const [copiedAcc, setCopiedAcc] = useState(false);
  const { subtotal, diskon, total, sisa } = calculatePayloadTotals(payload);
  const accountNumber = extractAccountNumber(payload.sr);
  const isPaid = payload.s === 1;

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
    <article className="print-only-container bg-white text-[#1D1D1F] rounded-[24px] border border-black/[0.08] shadow-[0_6px_28px_-6px_rgba(15,23,42,0.14)] overflow-hidden max-w-2xl mx-auto">
      <div className="h-1.5 bg-[var(--accent-emerald)]" />

      <div className="p-5 sm:p-9 space-y-6 sm:space-y-7">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 sm:pb-6 border-b border-black/[0.07]">
          <div className="flex items-start gap-3.5">
            <BrandLogo
              size={44}
              accentColor={settings.accentColor}
              title={payload.sn}
              className="h-11 w-11 rounded-xl shadow-sm"
            />
            <div>
              <h1 className="text-[19px] font-bold tracking-tight text-[#1D1D1F]">
                {payload.sn}
              </h1>
              <p className="text-xs text-[#515154] mt-0.5 max-w-xs">
                {payload.st}
              </p>
              {payload.sw && (
                <p className="text-xs text-[#636366] mt-1 tabular-nums">
                  WhatsApp: {formatWhatsAppDisplay(payload.sw)}
                </p>
              )}
            </div>
          </div>

          <div className="sm:text-right">
            <div className="text-xs font-semibold uppercase tracking-[0.06em] text-[#636366]">
              Invoice Tagihan
            </div>
            <div className="text-[16px] font-bold text-[#1D1D1F] tabular-nums mt-0.5">
              {payload.n}
            </div>
            <div className="text-xs text-[#515154] tabular-nums mt-1">
              Terbit: {formatDateID(payload.i)}
            </div>
            <div className="mt-2.5 inline-block">
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full border text-xs font-bold tracking-[0.04em] ${
                  isPaid
                    ? 'border-emerald-700/60 text-emerald-800 bg-emerald-50'
                    : 'border-amber-600/60 text-[#9A3412] bg-amber-50'
                }`}
              >
                {isPaid ? 'LUNAS' : 'MENUNGGU PEMBAYARAN'}
              </span>
            </div>
          </div>
        </div>

        {/* Client & Service Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 text-[13px]">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.04em] text-[#636366] mb-1">
              Ditagihkan Kepada
            </div>
            <div className="font-semibold text-[#1D1D1F] text-[15px]">
              {payload.cn}
            </div>
            {payload.cb && (
              <div className="text-[#515154] mt-0.5">{payload.cb}</div>
            )}
            {payload.cw && (
              <div className="text-[#636366] text-xs mt-1 tabular-nums">
                {formatWhatsAppDisplay(payload.cw)}
              </div>
            )}
          </div>

          <div className="sm:text-right">
            <div className="text-xs font-semibold uppercase tracking-[0.04em] text-[#636366] mb-1">
              Perihal Tagihan
            </div>
            <div className="font-semibold text-[#1D1D1F]">{payload.t}</div>
            <div className="text-[#515154] text-xs mt-1 tabular-nums">
              Jatuh Tempo:{' '}
              <strong className="text-[#1D1D1F]">{formatDateID(payload.d)}</strong>
            </div>
            {isPaid && payload.p && (
              <div className="text-emerald-800 text-xs mt-0.5 tabular-nums font-medium">
                Dibayar pada {formatDateID(payload.p)}
              </div>
            )}
          </div>
        </div>

        {/* Itemized Table */}
        <div className="rounded-2xl border border-black/[0.08] overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F5F5F7] border-b border-black/[0.08] text-xs font-semibold uppercase tracking-[0.03em] text-[#515154]">
                <th className="py-2.5 px-3.5 sm:px-4">Deskripsi Layanan</th>
                <th className="py-2.5 px-2 sm:px-3 text-center">Qty</th>
                <th className="py-2.5 px-3.5 sm:px-4 text-right">Jumlah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06] text-[13px]">
              {payload.it.map(([desc, qty, price, subdesc], idx) => (
                <tr key={`${desc}-${idx}`}>
                  <td className="py-3.5 px-3.5 sm:px-4">
                    <div className="font-medium text-[#1D1D1F]">{desc}</div>
                    {subdesc && (
                      <div className="text-xs text-[#636366] mt-0.5">{subdesc}</div>
                    )}
                    {qty > 1 && (
                      <div className="text-xs text-[#636366] mt-0.5 tabular-nums">
                        {formatIDR(price)} × {qty}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-2 sm:px-3 text-center text-[#515154] tabular-nums">
                    {qty}
                  </td>
                  <td className="py-3.5 px-3.5 sm:px-4 text-right font-semibold text-[#1D1D1F] tabular-nums whitespace-nowrap">
                    {formatIDR(qty * price)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-full sm:w-80 space-y-2 text-[13px]">
            <div className="flex items-center justify-between text-[#515154]">
              <span>Subtotal</span>
              <span className="tabular-nums font-medium text-[#1D1D1F]">
                {formatIDR(subtotal)}
              </span>
            </div>
            {diskon > 0 && (
              <div className="flex items-center justify-between text-[#515154]">
                <span>Diskon</span>
                <span className="tabular-nums font-medium text-emerald-800">
                  -{formatIDR(diskon)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between pt-2 border-t border-black/[0.08] text-[15px]">
              <span className="font-semibold text-[#1D1D1F]">Total Tagihan</span>
              <span className="font-bold text-[#1D1D1F] tabular-nums">
                {formatIDR(total)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-black/[0.08] text-[15px]">
              <span className="font-semibold text-[#1D1D1F]">Sisa Tagihan</span>
              <span
                className={`font-bold tabular-nums ${
                  sisa === 0 ? 'text-emerald-800' : 'text-[#9A3412]'
                }`}
              >
                {formatIDR(sisa)}
              </span>
            </div>
          </div>
        </div>

        {/* Optional Note */}
        {payload.note && (
          <div className="rounded-2xl bg-[#FAFAFC] border border-black/[0.06] px-4 py-3 text-xs text-[#515154] leading-relaxed whitespace-pre-line">
            <span className="font-semibold text-[#1D1D1F] block mb-1">Catatan:</span>
            {payload.note}
          </div>
        )}

        {/* Payment Instruction Box */}
        <div className="rounded-2xl bg-[#F5F5F7] border border-black/[0.06] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-semibold uppercase tracking-[0.04em] text-[#636366]">
              Transfer Pembayaran ke Rekening
            </div>
            <div className="text-[14px] sm:text-[15px] font-bold text-[#1D1D1F] mt-1 tabular-nums">
              {payload.sr}
            </div>
            <div className="text-xs text-[#515154] mt-1">
              Sertakan no. invoice <strong className="text-[#1D1D1F]">{payload.n}</strong> saat konfirmasi transfer.
            </div>
          </div>

          {showCopyAccount && !isPaid && (
            <button
              type="button"
              onClick={handleCopyAccount}
              className="no-print inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] sm:min-h-0 rounded-[10px] liquid-btn-primary text-xs font-semibold transition cursor-pointer shrink-0"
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

        <div className="text-center text-xs text-[#636366] pt-1">
          Terima kasih atas kepercayaan Anda bekerja sama bersama {payload.sn}.
        </div>
      </div>
    </article>
  );
}
