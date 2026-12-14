import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, Copy, Download, Printer, Receipt } from 'lucide-react';
import { InvoiceView } from '../components/invoice/InvoiceView';
import { EmptyState } from '../components/ui/EmptyState';
import { LiquidBackdrop } from '../components/ui/LiquidBackdrop';
import { useApp } from '../context/AppContext';
import type { InvoiceTarget } from '../types';
import {
  buildPayloadFromProject,
  buildWhatsAppBillingMessage,
} from '../utils/invoiceShare';
import { downloadInvoicePdf } from '../utils/pdfGenerator';

export function InvoicePage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { getProjectById, getClientById, getPackageById, settings } = useApp();
  const [copiedDraft, setCopiedDraft] = useState(false);

  const project = id ? getProjectById(id) : undefined;
  const client = project ? getClientById(project.clientId) : undefined;
  const pkg = project ? getPackageById(project.paketId) : undefined;

  const typeParam = searchParams.get('type');
  const itemIdParam = searchParams.get('itemId') || undefined;
  const target: InvoiceTarget | undefined =
    typeParam === 'retainer' || typeParam === 'termin' || typeParam === 'one-time'
      ? { type: typeParam, itemId: itemIdParam }
      : undefined;

  if (!project) {
    return (
      <div className="relative min-h-[100dvh] flex items-center justify-center p-6">
        <LiquidBackdrop />
        <div className="max-w-md w-full">
          <EmptyState
            icon={<Receipt className="w-5 h-5" strokeWidth={1.75} />}
            title="Invoice tidak ditemukan"
            description="Pastikan tautan ID proyek sudah benar."
            action={
              <Link
                to="/projects"
                className="min-h-[44px] inline-flex items-center px-4 py-2 rounded-[10px] liquid-btn-primary text-xs font-semibold"
              >
                Kembali ke Proyek
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const sharePayload = buildPayloadFromProject(
    project,
    client,
    pkg,
    settings.studio,
    target
  );
  const draftMsg = buildWhatsAppBillingMessage(sharePayload);

  const handleCopyDraft = async () => {
    try {
      await navigator.clipboard.writeText(draftMsg);
      setCopiedDraft(true);
      setTimeout(() => setCopiedDraft(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="relative min-h-[100dvh] py-4 px-2.5 sm:py-6 sm:px-6">
      <LiquidBackdrop />

      <div className="no-print max-w-[794px] mx-auto mb-4 sm:mb-5 flex flex-wrap items-center justify-between gap-2.5">
        <Link
          to={`/projects/${project.id}`}
          className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] liquid-btn-glass text-xs font-medium text-[var(--label-secondary)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span>Kembali</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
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
            className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] liquid-btn-primary text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Unduh PDF</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] liquid-btn-glass text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Cetak</span>
          </button>
        </div>
      </div>

      <InvoiceView
        project={project}
        client={client}
        pkg={pkg}
        settings={settings}
        target={target}
        showPrintButton={false}
      />
    </div>
  );
}
