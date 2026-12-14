import { useState } from 'react';
import { Check, Copy, Download, Printer } from 'lucide-react';
import type {
  AppSettings,
  Client,
  InvoiceTarget,
  PackageItem,
  Project,
} from '../../types';
import {
  buildPayloadFromProject,
  buildWhatsAppBillingMessage,
} from '../../utils/invoiceShare';
import { downloadInvoicePdf } from '../../utils/pdfGenerator';
import { InvoiceDocument } from './InvoiceDocument';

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
        <div className="no-print max-w-[794px] mx-auto flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCopyDraft}
            className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] liquid-btn-glass text-xs font-semibold cursor-pointer"
          >
            {copiedDraft ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" strokeWidth={2.2} />
            ) : (
              <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
            )}
            <span>{copiedDraft ? 'Tersalin' : 'Salin Pesan'}</span>
          </button>

          <button
            type="button"
            onClick={() => void downloadInvoicePdf(sharePayload, settings.accentColor)}
            className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] liquid-btn-primary text-[13px] font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" strokeWidth={1.9} />
            <span>Unduh PDF</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] liquid-btn-glass text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-4 h-4" strokeWidth={1.75} />
            <span>Cetak</span>
          </button>
        </div>
      )}

      {/* Unified Full A4 Editorial Invoice Surface (1:1 parity with PDF) */}
      <InvoiceDocument
        payload={sharePayload}
        accentColor={settings.accentColor}
        showCopyAccount={false}
      />
    </div>
  );
}
