import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Check,
  Copy,
  Download,
  MessageCircle,
  Printer,
  SearchX,
} from 'lucide-react';
import { InvoiceDocument } from '../components/invoice/InvoiceDocument';
import { BrandLogo } from '../components/ui/BrandLogo';
import { LiquidBackdrop } from '../components/ui/LiquidBackdrop';
import { useApp } from '../context/AppContext';
import { formatIDR } from '../utils/format';
import {
  calculatePayloadTotals,
  decodeShareableInvoice,
  extractAccountNumber,
} from '../utils/invoiceShare';
import { downloadInvoicePdf } from '../utils/pdfGenerator';
import { buildWhatsAppUrl } from '../utils/whatsapp';

export function PublicInvoicePage() {
  const { settings } = useApp();
  const [searchParams] = useSearchParams();
  const [copiedAcc, setCopiedAcc] = useState(false);

  const token = searchParams.get('d') || '';
  const payload = token ? decodeShareableInvoice(token) : null;

  if (!payload) {
    return (
      <div className="relative min-h-[100dvh] flex items-center justify-center p-5">
        <LiquidBackdrop />
        <div className="max-w-md w-full liquid-glass-strong liquid-specular rounded-[30px] p-8 text-center">
          <div className="relative z-10 h-12 w-12 rounded-2xl liquid-glass-subtle text-[var(--label-secondary)] flex items-center justify-center mx-auto mb-4">
            <SearchX className="w-6 h-6" strokeWidth={1.75} />
          </div>
          <h1 className="relative z-10 text-[20px] font-semibold tracking-tight text-[var(--label-primary)]">
            Tautan Invoice Tidak Valid
          </h1>
          <p className="relative z-10 mt-2 text-[13px] text-[var(--label-secondary)] leading-relaxed">
            Pastikan Anda membuka link invoice lengkap yang dikirimkan oleh Ruma Diary Studio.
          </p>
          <div className="relative z-10 mt-6">
            <Link
              to="/"
              className="inline-flex items-center justify-center py-2.5 px-5 rounded-full liquid-btn-primary text-xs font-semibold"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { total } = calculatePayloadTotals(payload);
  const accountNumber = extractAccountNumber(payload.sr);
  const isPaid = payload.s === 1;

  const confirmMessage = [
    `Halo ${payload.sn},`,
    `Saya ${payload.cn} ingin mengonfirmasi pembayaran untuk invoice *${payload.n}* (${payload.t}) sebesar *${formatIDR(total)}*.`,
    'Berikut saya lampirkan bukti transfernya. Terima kasih!',
  ].join('\n');

  const confirmWaUrl = payload.sw
    ? buildWhatsAppUrl(payload.sw, confirmMessage)
    : undefined;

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
    <div className="relative min-h-[100dvh] py-5 sm:py-9 px-3.5 sm:px-6 text-[var(--label-primary)]">
      <LiquidBackdrop />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="max-w-[794px] mx-auto space-y-4 sm:space-y-5"
      >
        {/* Top Action Bar for Client */}
        <div className="no-print liquid-glass-strong rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo
              size={34}
              accentColor={settings.accentColor}
              title={payload.sn}
              className="h-8 w-8 rounded-[9px] shadow-sm"
            />
            <div className="min-w-0">
              <div className="text-[13px] font-bold tracking-tight text-[var(--label-primary)] truncate">
                {payload.sn}
              </div>
              <div className="text-xs text-[var(--label-tertiary)] truncate">
                Invoice Resmi · {payload.n}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void downloadInvoicePdf(payload, settings.accentColor)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[10px] liquid-btn-primary text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Unduh PDF</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Cetak invoice"
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] liquid-btn-glass text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span className="hidden sm:inline">Cetak</span>
            </button>
          </div>
        </div>

        {/* Crisp Full A4 Editorial Invoice */}
        <InvoiceDocument
          payload={payload}
          accentColor={settings.accentColor}
          showCopyAccount
        />

        {/* Client Quick Payment Confirmation CTA */}
        {!isPaid && (
          <div className="no-print liquid-glass rounded-[24px] p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-[var(--label-primary)]">
                Sudah melakukan transfer?
              </div>
              <div className="text-xs text-[var(--label-secondary)] mt-0.5">
                Salin nomor rekening atau langsung kirim bukti transfer ke WhatsApp kami.
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyAccount}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full liquid-btn-glass text-xs font-semibold cursor-pointer"
              >
                {copiedAcc ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" strokeWidth={2.2} />
                ) : (
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.8} />
                )}
                <span>{copiedAcc ? 'Rekening Tersalin' : 'Salin Rekening'}</span>
              </button>
              {confirmWaUrl && (
                <a
                  href={confirmWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full liquid-btn-primary text-xs font-semibold"
                >
                  <MessageCircle className="w-4 h-4" strokeWidth={2} />
                  <span>Konfirmasi via WA</span>
                </a>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
