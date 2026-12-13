import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  Pencil,
  Plus,
  Printer,
  Receipt,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import { InvoiceDocument } from '../components/invoice/InvoiceDocument';
import { InvoiceFormSheet } from '../components/invoice/InvoiceFormSheet';
import { SendInvoiceModal } from '../components/invoice/SendInvoiceModal';
import { ClientAvatar } from '../components/ui/ClientAvatar';
import { EmptyState } from '../components/ui/EmptyState';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { SheetModal } from '../components/ui/SheetModal';
import { SpatialCard3D } from '../components/ui/SpatialCard3D';
import { useApp } from '../context/AppContext';
import type { InvoiceRecord } from '../types';
import {
  formatDateID,
  formatIDR,
  getDaysUntilDeadline,
} from '../utils/format';
import {
  buildPayloadFromInvoiceRecord,
  calculateInvoiceTotals,
  extractAccountNumber,
  sanitizeClientBrand,
  sanitizeInvoiceSubdeskripsi,
  type ShareableInvoicePayload,
} from '../utils/invoiceShare';
import { downloadInvoicePdf } from '../utils/pdfGenerator';
import { getInProgressUnpaidByClient } from '../utils/unpaidBilling';

type InvoiceFilter = 'Semua' | 'Belum Bayar' | 'Lunas';

export function InvoicesPage() {
  const {
    invoices,
    projects,
    clients,
    settings,
    toggleInvoicePaid,
    deleteInvoice,
    updateProjectStatus,
    showToast,
  } = useApp();

  const [filter, setFilter] = useState<InvoiceFilter>('Semua');
  const [search, setSearch] = useState('');
  const [copiedBank, setCopiedBank] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<InvoiceRecord | null>(null);

  const [previewInvoice, setPreviewInvoice] = useState<InvoiceRecord | null>(null);
  const [draftPayload, setDraftPayload] = useState<ShareableInvoicePayload | null>(
    null
  );

  const openManualCreate = () => {
    setEditingInvoice(null);
    setFormOpen(true);
  };

  const openEdit = (inv: InvoiceRecord) => {
    setEditingInvoice(inv);
    setFormOpen(true);
  };

  const resolveClientPhoto = (inv: InvoiceRecord): string | undefined => {
    const matched = clients.find(
      (c) =>
        (inv.clientId && c.id === inv.clientId) ||
        c.nama.trim().toLowerCase() === inv.klienNama.trim().toLowerCase()
    );
    return matched?.photoUrl?.trim() || undefined;
  };

  const openDraftModal = (inv: InvoiceRecord) => {
    setDraftPayload(
      buildPayloadFromInvoiceRecord(inv, settings.studio, resolveClientPhoto(inv))
    );
  };

  const handleDownloadPdf = async (inv: InvoiceRecord) => {
    const payload = buildPayloadFromInvoiceRecord(
      inv,
      settings.studio,
      resolveClientPhoto(inv)
    );
    const filename = await downloadInvoicePdf(payload, settings.accentColor);
    showToast(`${filename} berhasil diunduh.`, 'success');
  };

  const handleCopyStudioAccount = async () => {
    const acc = extractAccountNumber(settings.studio.detailRekening);
    try {
      await navigator.clipboard.writeText(acc);
      setCopiedBank(true);
      showToast(`Nomor rekening ${acc} disalin.`, 'success');
      setTimeout(() => setCopiedBank(false), 2000);
    } catch {
      showToast('Gagal menyalin nomor rekening.', 'error');
    }
  };

  const inProgressQueues = useMemo(
    () => getInProgressUnpaidByClient(projects, clients),
    [projects, clients]
  );

  const inProgressByClientId = useMemo(
    () => new Map(inProgressQueues.map((q) => [q.clientId, q])),
    [inProgressQueues]
  );

  const stats = useMemo(() => {
    let unpaidAmount = 0;
    let unpaidCount = 0;
    let paidAmount = 0;
    let paidCount = 0;

    for (const inv of invoices) {
      const { total } = calculateInvoiceTotals(inv.items, inv.diskon);
      if (inv.status === 'Lunas') {
        paidAmount += total;
        paidCount += 1;
      } else {
        unpaidAmount += total;
        unpaidCount += 1;
      }
    }

    const inProgressAmount = inProgressQueues.reduce(
      (sum, q) => sum + q.totalNominal,
      0
    );
    const inProgressProjectCount = inProgressQueues.reduce(
      (sum, q) => sum + q.projects.length,
      0
    );

    return {
      unpaidAmount,
      unpaidCount,
      paidAmount,
      paidCount,
      inProgressAmount,
      inProgressProjectCount,
    };
  }, [invoices, inProgressQueues]);

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (filter === 'Belum Bayar' && inv.status !== 'Belum Bayar') return false;
      if (filter === 'Lunas' && inv.status !== 'Lunas') return false;
      if (!q) return true;
      return (
        inv.id.toLowerCase().includes(q) ||
        inv.klienNama.toLowerCase().includes(q) ||
        (inv.klienBrand || '').toLowerCase().includes(q) ||
        inv.judul.toLowerCase().includes(q) ||
        inv.items.some((it) => it.deskripsi.toLowerCase().includes(q))
      );
    });
  }, [invoices, filter, search]);

  const unpaidInvoices = useMemo(
    () => filteredInvoices.filter((inv) => inv.status !== 'Lunas'),
    [filteredInvoices]
  );

  const paidInvoices = useMemo(
    () => filteredInvoices.filter((inv) => inv.status === 'Lunas'),
    [filteredInvoices]
  );

  const activeUnpaidClientIds = useMemo(
    () =>
      new Set(
        invoices
          .filter((inv) => inv.status !== 'Lunas' && inv.clientId)
          .map((inv) => inv.clientId!)
      ),
    [invoices]
  );

  const standaloneInProgressClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inProgressQueues.filter((queue) => {
      if (activeUnpaidClientIds.has(queue.clientId)) return false;
      if (!q) return true;
      return (
        queue.client.nama.toLowerCase().includes(q) ||
        (queue.client.namaTravel || '').toLowerCase().includes(q) ||
        queue.projects.some((p) => p.judulProyek.toLowerCase().includes(q))
      );
    });
  }, [inProgressQueues, activeUnpaidClientIds, search]);

  const previewPayload = previewInvoice
    ? buildPayloadFromInvoiceRecord(
        previewInvoice,
        settings.studio,
        resolveClientPhoto(previewInvoice)
      )
    : null;

  const renderInvoiceCard = (inv: InvoiceRecord) => {
    const { total, diskon } = calculateInvoiceTotals(inv.items, inv.diskon);
    const isPaid = inv.status === 'Lunas';
    const daysLeft = getDaysUntilDeadline(inv.jatuhTempo);
    const isOverdue = !isPaid && daysLeft !== null && daysLeft < 0;
    const canDelete = isPaid || !inv.autoSynced;
    const clientQueue =
      !isPaid && inv.clientId ? inProgressByClientId.get(inv.clientId) : undefined;
    const projectCount = inv.projectIds?.length ?? (inv.projectId ? 1 : 0);
    const cleanBrand = sanitizeClientBrand(inv.klienBrand);
    const linkedClient = clients.find(
      (c) =>
        (inv.clientId && c.id === inv.clientId) ||
        c.nama.toLowerCase() === inv.klienNama.toLowerCase()
    );

    return (
      <article
        key={inv.id}
        className="liquid-glass rounded-2xl p-4 sm:p-5 space-y-4"
      >
        {/* Top Row: Client Name First + Invoice Metadata + Total */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <ClientAvatar
              name={inv.klienNama}
              seed={linkedClient?.id || inv.clientId || inv.klienNama}
              photoUrl={linkedClient?.photoUrl}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-x-2 gap-y-0.5 flex-wrap">
                <h3 className="text-[16px] sm:text-[18px] font-bold tracking-tight text-[var(--label-primary)] leading-snug break-words">
                  {inv.klienNama}
                </h3>
                {cleanBrand && (
                  <span className="text-xs font-medium text-[var(--label-secondary)] break-words">
                    · {cleanBrand}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap mt-1">
                <span className="text-xs font-semibold text-[var(--label-secondary)] bg-[var(--surface-well)] px-2.5 py-0.5 rounded-full tabular-nums">
                  {inv.id}
                </span>
                {inv.autoSynced && !isPaid && projectCount > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-accent-soft text-accent text-xs font-semibold">
                    {projectCount} Proyek
                  </span>
                )}
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                    isPaid
                      ? 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/25'
                      : isOverdue
                        ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25'
                        : 'bg-amber-500/12 text-[#B45309] dark:text-amber-300 border-amber-500/25'
                  }`}
                >
                  {isPaid
                    ? `Lunas${inv.tanggalLunas ? ` · ${formatDateID(inv.tanggalLunas)}` : ''}`
                    : isOverdue
                      ? `Lewat ${Math.abs(daysLeft!)} hari`
                      : 'Belum Bayar'}
                </span>
              </div>
            </div>
          </div>

          <div className="sm:text-right shrink-0 flex sm:flex-col items-baseline sm:items-end justify-between gap-2 pt-1 sm:pt-0">
            <div className="text-xs text-[var(--label-secondary)] tabular-nums">
              Tempo: <strong className="text-[var(--label-primary)]">{formatDateID(inv.jatuhTempo)}</strong>
            </div>
            <div
              className={`text-[22px] sm:text-[24px] font-bold tracking-[-0.025em] tabular-nums leading-tight ${
                isPaid
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-[var(--label-primary)]'
              }`}
            >
              {formatIDR(total)}
            </div>
          </div>
        </div>

        {/* Inline Breakdown of Projects Included in This Invoice */}
        <div className="rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] overflow-hidden">
          {inv.items.map((item) => {
            const cleanSub = sanitizeInvoiceSubdeskripsi(item.subdeskripsi);
            return (
              <div
                key={item.id}
                className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-[13px]"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 rounded-full bg-accent-soft text-accent flex items-center justify-center shrink-0"
                  >
                    <Check className="w-2.5 h-2.5" strokeWidth={3} />
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--label-primary)] leading-snug line-clamp-2 sm:truncate">
                      {item.deskripsi}
                      {item.qty > 1 ? ` (×${item.qty})` : ''}
                    </div>
                    {cleanSub && (
                      <div className="text-xs text-[var(--label-tertiary)] leading-snug line-clamp-2 sm:truncate mt-0.5">
                        {cleanSub}
                      </div>
                    )}
                  </div>
                </div>
                <span className="font-semibold text-[var(--label-primary)] tabular-nums shrink-0">
                  {formatIDR(item.qty * item.hargaSatuan)}
                </span>
              </div>
            );
          })}
          {diskon > 0 && (
            <div className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs bg-accent-soft">
              <span className="text-[var(--label-secondary)] font-medium">
                Total Diskon
              </span>
              <span className="font-semibold text-accent tabular-nums">
                -{formatIDR(diskon)}
              </span>
            </div>
          )}
        </div>

        {/* Live Upcoming In-Progress Projects For This SAME Client */}
        {clientQueue && clientQueue.projects.length > 0 && (
          <div className="rounded-xl bg-[var(--surface-well)] border border-[var(--border-hairline)] px-3.5 py-3 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--label-secondary)]">
              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" strokeWidth={2} />
              <span>
                {clientQueue.projects.length} proyek sedang dikerjakan untuk{' '}
                <strong className="text-[var(--label-primary)]">{inv.id}</strong>:
              </span>
            </div>
            <div className="space-y-1.5">
              {clientQueue.projects.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[var(--surface-solid)] border border-[var(--border-subtle)] rounded-[10px] px-3 py-2"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/projects/${p.id}`}
                      className="font-semibold text-[var(--label-primary)] hover:underline truncate block"
                    >
                      {p.judulProyek}
                    </Link>
                    <span className="text-xs text-[var(--label-secondary)] tabular-nums">
                      {p.id} · {p.status} · +{formatIDR(p.nominal)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateProjectStatus(p.id, 'Menunggu Pelunasan')}
                    className="min-h-[44px] sm:min-h-[38px] inline-flex items-center px-3.5 rounded-[10px] liquid-btn-glass text-xs font-semibold text-accent shrink-0"
                  >
                    Selesai & Gabungkan
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Bar (Balanced 2-row touch layout on mobile, single row on sm+) */}
        <div className="pt-2.5 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleDownloadPdf(inv)}
              className="min-h-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 rounded-[10px] liquid-btn-primary text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" strokeWidth={2} />
              <span>Unduh PDF</span>
            </button>

            <button
              type="button"
              onClick={() => openDraftModal(inv)}
              className="min-h-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 rounded-[10px] liquid-btn-glass text-xs font-semibold"
            >
              <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" strokeWidth={1.85} />
              <span>Draft Pesan</span>
            </button>

            <button
              type="button"
              onClick={() => setPreviewInvoice(inv)}
              aria-label={`Pratinjau ${inv.id}`}
              className="col-span-2 sm:col-span-1 min-h-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 rounded-[10px] liquid-btn-glass text-xs font-medium text-[var(--label-secondary)]"
            >
              <Eye className="w-4 h-4 shrink-0" aria-hidden="true" strokeWidth={1.8} />
              <span>Pratinjau Invoice</span>
            </button>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-1.5">
            <button
              type="button"
              onClick={() => toggleInvoicePaid(inv.id)}
              className={`flex-1 sm:flex-none min-h-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 rounded-[10px] text-xs font-semibold transition-colors ${
                isPaid
                  ? 'liquid-btn-glass text-[var(--label-secondary)]'
                  : 'bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/25'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" strokeWidth={2} />
              <span>{isPaid ? 'Batal Lunas' : 'Tandai Lunas'}</span>
            </button>

            <button
              type="button"
              onClick={() => openEdit(inv)}
              title="Edit Catatan atau Jatuh Tempo"
              aria-label={`Edit invoice ${inv.id}`}
              className="h-11 w-11 sm:h-9 sm:w-9 rounded-[10px] liquid-btn-glass flex items-center justify-center text-[var(--label-secondary)]"
            >
              <Pencil className="w-4 h-4" aria-hidden="true" strokeWidth={1.8} />
            </button>

            {canDelete && (
              <button
                type="button"
                onClick={() => deleteInvoice(inv.id)}
                title="Hapus Invoice"
                aria-label={`Hapus invoice ${inv.id}`}
                className="h-11 w-11 sm:h-9 sm:w-9 rounded-[10px] liquid-btn-glass flex items-center justify-center text-[var(--label-tertiary)] hover:text-rose-600 dark:hover:text-rose-400"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" strokeWidth={1.8} />
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      {/* Clean Apple Large Title Header (No Sparkles, No Eyebrow Pill) */}
      <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] sm:text-[34px] font-bold tracking-[-0.028em] text-[var(--label-primary)] leading-tight">
            Invoice & Tagihan
          </h1>
          <p className="text-xs sm:text-[13px] text-[var(--label-secondary)] mt-1 tabular-nums">
            {stats.unpaidCount} belum bayar · {stats.paidCount} lunas
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
          <Link
            to="/finance"
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 rounded-[10px] liquid-btn-glass text-xs font-semibold text-accent"
          >
            <Wallet className="w-4 h-4 shrink-0" aria-hidden="true" strokeWidth={1.9} />
            <span>Keuangan</span>
          </Link>
          <button
            type="button"
            onClick={openManualCreate}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 rounded-[10px] liquid-btn-glass text-xs font-semibold"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" strokeWidth={2.2} />
            <span>Invoice Manual</span>
          </button>
        </div>
      </div>

      {/* Weighted Financial Summary (Reflows cleanly across phone, tablet md, and desktop lg) */}
      <div className="no-print grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4">
        <div className="md:col-span-2 lg:col-span-5">
          <SpatialCard3D accentSheen maxTilt={7} className="rounded-2xl p-5 flex flex-col justify-between h-full">
            <div className="spatial-pop-1 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--label-secondary)]">
                Total Belum Dibayar
              </span>
              <span className="text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] tabular-nums">
                {stats.unpaidCount} klien siap ditagih
              </span>
            </div>
            <div className="spatial-pop-2 mt-3 text-[28px] sm:text-[32px] font-bold tracking-[-0.03em] text-[var(--label-primary)] tabular-nums leading-none">
              {formatIDR(stats.unpaidAmount)}
            </div>
            <div className="spatial-pop-1 mt-3 pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2 text-xs">
              <span className="text-[var(--label-secondary)] truncate tabular-nums">
                {settings.studio.detailRekening}
              </span>
              <button
                type="button"
                onClick={handleCopyStudioAccount}
                className="shrink-0 font-semibold text-accent hover:underline"
              >
                {copiedBank ? 'Tersalin' : 'Salin Rek'}
              </button>
            </div>
          </SpatialCard3D>
        </div>

        <div className="md:col-span-2 lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SpatialCard3D accentSheen maxTilt={7} className="rounded-2xl p-5 flex flex-col justify-between h-full">
            <span className="spatial-pop-1 text-xs font-medium text-[var(--label-secondary)]">
              Sudah Lunas
            </span>
            <div className="spatial-pop-2 mt-3 text-[24px] font-bold tracking-[-0.025em] text-emerald-700 dark:text-emerald-400 tabular-nums leading-none">
              {formatIDR(stats.paidAmount)}
            </div>
            <span className="spatial-pop-1 mt-2 text-xs text-[var(--label-tertiary)] tabular-nums">
              {stats.paidCount} invoice terarsip
            </span>
          </SpatialCard3D>

          <SpatialCard3D accentSheen maxTilt={7} className="rounded-2xl p-5 flex flex-col justify-between h-full">
            <span className="spatial-pop-1 text-xs font-medium text-[var(--label-secondary)]">
              Sedang Dikerjakan
            </span>
            <div className="spatial-pop-2 mt-3 text-[24px] font-bold tracking-[-0.025em] text-[var(--label-primary)] tabular-nums leading-none">
              {formatIDR(stats.inProgressAmount)}
            </div>
            <span className="spatial-pop-1 mt-2 text-xs text-[var(--label-tertiary)] tabular-nums">
              {stats.inProgressProjectCount} proyek berjalan
            </span>
          </SpatialCard3D>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SegmentedControl<InvoiceFilter>
          value={filter}
          onChange={setFilter}
          size="sm"
          options={[
            { value: 'Semua', label: 'Semua', count: invoices.length },
            { value: 'Belum Bayar', label: 'Belum Bayar', count: stats.unpaidCount },
            { value: 'Lunas', label: 'Lunas', count: stats.paidCount },
          ]}
        />

        <div className="relative w-full sm:w-72">
          <Search
            aria-hidden="true"
            className="w-4 h-4 text-[var(--label-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            type="search"
            aria-label="Cari invoice berdasarkan klien atau proyek"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari klien, proyek, invoice..."
            className="w-full min-h-[42px] rounded-[10px] liquid-input pl-9 pr-3.5 py-2 text-[16px] sm:text-[13px]"
          />
        </div>
      </div>

      {/* SECTION 1: Active Unpaid Client Invoices */}
      {filter !== 'Lunas' && (
        <section className="no-print space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[13px] font-semibold text-[var(--label-secondary)] tracking-tight">
              Daftar Klien Belum Lunas ({unpaidInvoices.length})
            </h2>
          </div>

          {unpaidInvoices.length === 0 ? (
            <EmptyState
              icon={<Receipt className="w-5 h-5" aria-hidden="true" strokeWidth={1.75} />}
              title={
                standaloneInProgressClients.length > 0
                  ? 'Belum ada proyek selesai untuk ditagih'
                  : 'Semua tagihan klien sudah bersih'
              }
              description={
                standaloneInProgressClients.length > 0
                  ? 'Proyek dengan status Menunggu Pelunasan atau Selesai akan tampil di daftar ini.'
                  : 'Belum ada tagihan proyek yang menunggu pembayaran.'
              }
            />
          ) : (
            <div className="space-y-3.5">{unpaidInvoices.map(renderInvoiceCard)}</div>
          )}
        </section>
      )}

      {/* SECTION 2: Clients Whose Projects Are Still In Progress */}
      {filter !== 'Lunas' && standaloneInProgressClients.length > 0 && (
        <section className="no-print space-y-3 pt-1">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[13px] font-semibold text-[var(--label-secondary)] tracking-tight">
              Menunggu Pengerjaan Selesai ({standaloneInProgressClients.length} Klien)
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {standaloneInProgressClients.map((queue) => (
              <div
                key={queue.clientId}
                className="liquid-glass rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ClientAvatar
                      name={queue.client.nama}
                      seed={queue.client.id}
                      photoUrl={queue.client.photoUrl}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold text-[var(--label-primary)] truncate">
                        {queue.client.nama}
                      </div>
                      <div className="text-xs text-[var(--label-secondary)] tabular-nums">
                        {queue.projects.length} proyek sedang dikerjakan
                      </div>
                    </div>
                  </div>
                  <span className="text-[14px] font-bold text-[var(--label-primary)] tabular-nums shrink-0">
                    {formatIDR(queue.totalNominal)}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {queue.projects.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-[var(--surface-well)] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <Link
                          to={`/projects/${p.id}`}
                          className="font-semibold text-[var(--label-primary)] hover:underline truncate block"
                        >
                          {p.judulProyek}
                        </Link>
                        <div className="text-xs text-[var(--label-secondary)] tabular-nums">
                          {p.id} · {p.status} · {formatIDR(p.nominal)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateProjectStatus(p.id, 'Menunggu Pelunasan')}
                        className="min-h-[44px] sm:min-h-[38px] inline-flex items-center px-3.5 rounded-[10px] liquid-btn-glass text-xs font-semibold text-accent shrink-0"
                      >
                        Selesai & Tagih
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SECTION 3: Paid Invoice Archive */}
      {filter !== 'Belum Bayar' && paidInvoices.length > 0 && (
        <section className="no-print space-y-3 pt-1">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[13px] font-semibold text-[var(--label-secondary)] tracking-tight">
              Riwayat Invoice Lunas ({paidInvoices.length})
            </h2>
          </div>
          <div className="space-y-3.5">{paidInvoices.map(renderInvoiceCard)}</div>
        </section>
      )}

      {filter === 'Lunas' && paidInvoices.length === 0 && (
        <div className="no-print">
          <EmptyState
            icon={<AlertCircle className="w-5 h-5" aria-hidden="true" strokeWidth={1.75} />}
            title="Belum ada invoice lunas"
            description="Invoice yang sudah lunas tercatat di sini."
          />
        </div>
      )}

      {/* Optional Manual / Edit Invoice Modal */}
      <InvoiceFormSheet
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingInvoice(null);
        }}
        initialInvoice={editingInvoice}
        onSaved={(saved, openDraftAfter) => {
          setFormOpen(false);
          setEditingInvoice(null);
          if (openDraftAfter) {
            setDraftPayload(
              buildPayloadFromInvoiceRecord(
                saved,
                settings.studio,
                resolveClientPhoto(saved)
              )
            );
          }
        }}
      />

      {/* Preview & Direct PDF Modal */}
      <SheetModal
        open={Boolean(previewPayload)}
        onClose={() => setPreviewInvoice(null)}
        variant="modal"
        maxWidthClass="max-w-4xl"
        title={previewInvoice ? `Pratinjau ${previewInvoice.id}` : 'Pratinjau Invoice'}
        subtitle="Tampilan Full A4 yang identik dengan dokumen PDF unduhan"
        headerActions={
          previewInvoice && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleDownloadPdf(previewInvoice)}
                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-[10px] liquid-btn-primary text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2} />
                <span className="hidden sm:inline">Unduh PDF</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const inv = previewInvoice;
                  setPreviewInvoice(null);
                  openDraftModal(inv);
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-[9px] liquid-btn-glass text-xs font-semibold"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.8} />
                <span className="hidden sm:inline">Draft Pesan</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                title="Cetak"
                aria-label="Cetak invoice"
                className="h-9 w-9 rounded-[9px] liquid-btn-glass flex items-center justify-center"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.8} />
              </button>
            </div>
          )
        }
      >
        {previewPayload && (
          <InvoiceDocument
            payload={previewPayload}
            accentColor={settings.accentColor}
          />
        )}
      </SheetModal>

      {/* PDF Download & Draft Copy Message Modal */}
      <SendInvoiceModal
        open={Boolean(draftPayload)}
        onClose={() => setDraftPayload(null)}
        payload={draftPayload}
      />
    </div>
  );
}
