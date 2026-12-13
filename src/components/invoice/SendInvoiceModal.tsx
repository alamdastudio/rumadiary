import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  MessageCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatIDR } from '../../utils/format';
import {
  buildWhatsAppBillingMessage,
  calculatePayloadTotals,
  type ShareableInvoicePayload,
} from '../../utils/invoiceShare';
import {
  downloadInvoicePdf,
  getInvoicePdfFilename,
} from '../../utils/pdfGenerator';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import { SheetModal } from '../ui/SheetModal';

interface SendInvoiceModalProps {
  open: boolean;
  onClose: () => void;
  payload: ShareableInvoicePayload | null;
}

export function SendInvoiceModal({ open, onClose, payload }: SendInvoiceModalProps) {
  const { settings, showToast } = useApp();
  const [message, setMessage] = useState('');
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [downloadedPdf, setDownloadedPdf] = useState(false);

  useEffect(() => {
    if (!open || !payload) return;
    setMessage(buildWhatsAppBillingMessage(payload));
    setCopiedMsg(false);
    setDownloadedPdf(false);
  }, [open, payload]);

  if (!payload) return null;

  const { total } = calculatePayloadTotals(payload);
  const pdfFilename = getInvoicePdfFilename(payload);

  const handleDownloadPdf = async () => {
    const file = await downloadInvoicePdf(payload, settings.accentColor);
    setDownloadedPdf(true);
    showToast(`${file} berhasil diunduh.`, 'success');
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopiedMsg(true);
      showToast('Draft pesan disalin.', 'success');
      setTimeout(() => setCopiedMsg(false), 2400);
    } catch {
      showToast('Gagal menyalin pesan.', 'error');
    }
  };

  const handleOpenWhatsAppChat = () => {
    const url = payload.cw
      ? buildWhatsAppUrl(payload.cw, message)
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      variant="modal"
      maxWidthClass="max-w-xl"
      title={`PDF & Draft Pesan · ${payload.n}`}
      subtitle={`${payload.cn} · Total ${formatIDR(total)}`}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleOpenWhatsAppChat}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 rounded-[10px] liquid-btn-glass text-xs font-semibold text-accent"
          >
            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2} />
            <span>Buka Chat WA</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-[10px] liquid-btn-glass text-xs font-semibold"
            >
              {downloadedPdf ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" strokeWidth={2.2} />
              ) : (
                <Download className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2} />
              )}
              <span>{downloadedPdf ? 'PDF Diunduh' : 'Unduh PDF'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyMessage}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-5 rounded-[10px] liquid-btn-primary text-[13px] font-semibold"
            >
              {copiedMsg ? (
                <Check className="w-4 h-4" aria-hidden="true" strokeWidth={2.3} />
              ) : (
                <Copy className="w-4 h-4" aria-hidden="true" strokeWidth={2} />
              )}
              <span>{copiedMsg ? 'Draft Tersalin' : 'Salin Draft Pesan'}</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Step 1: Download Real PDF File */}
        <div className="rounded-2xl bg-accent-soft border border-[var(--accent-ring)]/25 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-accent-solid text-white flex items-center justify-center shrink-0 shadow-sm">
              <FileText className="w-5 h-5" aria-hidden="true" strokeWidth={1.8} />
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-[var(--label-primary)] truncate">
                {pdfFilename}
              </div>
              <p className="text-xs text-[var(--label-secondary)] mt-0.5 leading-relaxed">
                Unduh file PDF ini untuk dilampirkan bersama pesan di bawah.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="min-h-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 rounded-[10px] liquid-btn-primary text-xs font-semibold shrink-0"
          >
            {downloadedPdf ? (
              <Check className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2.3} />
            ) : (
              <Download className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2} />
            )}
            <span>{downloadedPdf ? 'Unduh Ulang' : 'Unduh PDF'}</span>
          </button>
        </div>

        {/* Step 2: Editable Draft Copy Message */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="send-invoice-message"
              className="text-xs font-semibold text-[var(--label-secondary)]"
            >
              Draft Pesan
            </label>
            <button
              type="button"
              onClick={handleCopyMessage}
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
            >
              {copiedMsg ? (
                <Check className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2.2} />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.9} />
              )}
              <span>{copiedMsg ? 'Tersalin' : 'Salin Teks'}</span>
            </button>
          </div>
          <textarea
            id="send-invoice-message"
            rows={11}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-xl liquid-input px-3.5 py-3 text-[15px] sm:text-[13px] leading-relaxed"
          />
        </div>
      </div>
    </SheetModal>
  );
}
