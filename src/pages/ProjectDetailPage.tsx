import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Film,
  Image as ImageIcon,
  Link2,
  MessageCircle,
  Minus,
  Music,
  Pencil,
  Plus,
  Receipt,
  RotateCcw,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { InvoiceView } from '../components/invoice/InvoiceView';
import type { AppOutletContext } from '../components/layout/AppShell';
import { WhatsAppModal } from '../components/projects/WhatsAppModal';
import { EmptyState } from '../components/ui/EmptyState';
import { InsetGroup, InsetRow } from '../components/ui/InsetList';
import { SheetModal } from '../components/ui/SheetModal';
import {
  BillingSchemeBadge,
  PaymentStatusBadge,
  ProductionStatusBadge,
  SubscriptionStatusBadge,
} from '../components/ui/StatusBadge';
import {
  PRODUCTION_STATUSES,
  PRODUCTION_STATUS_META,
  SUBSCRIPTION_STATUSES,
} from '../constants/defaults';
import { useApp } from '../context/AppContext';
import type {
  InvoiceTarget,
  ProductionStatus,
  SubscriptionStatus,
  WhatsAppTemplateKey,
} from '../types';
import {
  getContractSummary,
  getProjectBillingOverview,
  getRetainerSummary,
  getTotalTerbayar,
} from '../utils/finance';
import {
  formatDateID,
  formatIDR,
  formatWhatsAppDisplay,
  getDeadlineBadgeInfo,
  getTodayISO,
} from '../utils/format';
import { getTrackingUrl, type BillingTemplateOverride } from '../utils/whatsapp';
import {
  formatProjectSpecLabel,
  getDisciplineConfig,
  inferProjectDiscipline,
} from '../utils/projectSpecs';

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { openEditProject } = useOutletContext<AppOutletContext>();

  const {
    getProjectById,
    getClientById,
    getPackageById,
    settings,
    updateProject,
    updateProjectStatus,
    markProjectPaidInFull,
    addRevisionLog,
    toggleRevisionDone,
    deleteRevisionLog,
    deleteProject,
    adjustRetainerVideoCount,
    resetRetainerVideoCount,
    updateRetainerStatus,
    addMonthlyBillingEntry,
    markMonthlyEntryPaid,
    updateMonthlyEntryProof,
    deleteMonthlyEntry,
    addContractInstallment,
    markInstallmentPaid,
    updateInstallmentProof,
    deleteContractInstallment,
    addCompletedVideo,
    deleteCompletedVideo,
    showToast,
  } = useApp();

  const project = id ? getProjectById(id) : undefined;
  const client = project ? getClientById(project.clientId) : undefined;
  const pkg = project ? getPackageById(project.paketId) : undefined;

  const [waOpen, setWaOpen] = useState(false);
  const [waPresetKey, setWaPresetKey] = useState<WhatsAppTemplateKey | undefined>();
  const [waBillingOverride, setWaBillingOverride] = useState<
    BillingTemplateOverride | undefined
  >();

  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [invoiceTarget, setInvoiceTarget] = useState<InvoiceTarget | undefined>();
  const [proofPreviewSrc, setProofPreviewSrc] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [linkRaw, setLinkRaw] = useState('');
  const [linkPreview, setLinkPreview] = useState('');
  const [linkFinal, setLinkFinal] = useState('');
  const [proofUrlInput, setProofUrlInput] = useState('');

  const [revisionNote, setRevisionNote] = useState('');

  const [videoJudul, setVideoJudul] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoPeriode, setVideoPeriode] = useState('');

  const [showAddMonthForm, setShowAddMonthForm] = useState(false);
  const [newMonthPeriode, setNewMonthPeriode] = useState('');
  const [newMonthDue, setNewMonthDue] = useState(getTodayISO());
  const [newMonthNominal, setNewMonthNominal] = useState(0);

  const [showAddTerminForm, setShowAddTerminForm] = useState(false);
  const [newTerminName, setNewTerminName] = useState('');
  const [newTerminDue, setNewTerminDue] = useState(getTodayISO());
  const [newTerminNominal, setNewTerminNominal] = useState(0);

  useEffect(() => {
    if (!project) return;
    setLinkRaw(project.linkRawFootage);
    setLinkPreview(project.linkPreview);
    setLinkFinal(project.linkFinal);
    setProofUrlInput(
      project.keuangan.buktiTransfer.startsWith('data:')
        ? ''
        : project.keuangan.buktiTransfer
    );
    if (project.retainer) {
      setNewMonthNominal(project.retainer.biayaPerBulan);
      const nextDate = new Date();
      const label = new Intl.DateTimeFormat('id-ID', {
        month: 'short',
        year: 'numeric',
      }).format(nextDate);
      setNewMonthPeriode(label);
      const day = Math.min(
        project.retainer.tanggalTagihan,
        new Date(nextDate.getFullYear(), nextDate.getMonth() + 1, 0).getDate()
      );
      setNewMonthDue(
        `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(
          2,
          '0'
        )}-${String(day).padStart(2, '0')}`
      );
    }
    if (project.kontrak) {
      const nextIdx = project.kontrak.daftarTermin.length + 1;
      setNewTerminName(`Termin ${nextIdx}`);
      const summary = getContractSummary(project.kontrak);
      setNewTerminNominal(summary.sisaKontrak > 0 ? summary.sisaKontrak : 1000000);
    }
  }, [project]);

  if (!project) {
    return (
      <div className="max-w-lg mx-auto pt-10">
        <EmptyState
          icon={<Film className="w-5 h-5" strokeWidth={1.75} />}
          title="Proyek tidak ditemukan"
          description="ID proyek yang Anda cari tidak tersedia atau telah dihapus."
          action={
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full liquid-btn-primary text-xs font-semibold"
            >
              Kembali ke Daftar Proyek
            </Link>
          }
        />
      </div>
    );
  }

  const f = project.keuangan;
  const billingOverview = getProjectBillingOverview(project);
  const totalTerbayarOneTime = getTotalTerbayar(f);
  const retainerSummary = getRetainerSummary(project.retainer);
  const contractSummary = getContractSummary(project.kontrak);
  const trackingUrl = getTrackingUrl(project.id);
  const currentStepIdx = PRODUCTION_STATUSES.indexOf(project.status);
  const projectDiscipline = inferProjectDiscipline(project);
  const disciplineCfg = getDisciplineConfig(projectDiscipline);
  const projectSpecLabel = formatProjectSpecLabel(project);
  const deadlineInfo = getDeadlineBadgeInfo(
    project.deadline,
    project.status === 'Selesai / Arsip'
  );

  const openInvoice = (target?: InvoiceTarget) => {
    setInvoiceTarget(target);
    setInvoiceOpen(true);
  };

  const openWa = (
    presetKey?: WhatsAppTemplateKey,
    override?: BillingTemplateOverride
  ) => {
    setWaPresetKey(presetKey);
    setWaBillingOverride(override);
    setWaOpen(true);
  };

  const copyText = async (value: string, label: string) => {
    if (!value) {
      showToast(`${label} masih kosong.`, 'error');
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      showToast(`${label} disalin.`, 'success');
    } catch {
      showToast('Gagal menyalin ke clipboard.', 'error');
    }
  };

  const saveLinks = () => {
    updateProject(project.id, {
      linkRawFootage: linkRaw.trim(),
      linkPreview: linkPreview.trim(),
      linkFinal: linkFinal.trim(),
    });
    showToast('Tautan produksi disimpan.', 'success');
  };

  const handleAddRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revisionNote.trim()) return;
    addRevisionLog(project.id, revisionNote, true);
    setRevisionNote('');
  };

  const handleAddVideo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoJudul.trim() || !videoUrl.trim()) {
      showToast('Judul video dan tautan wajib diisi.', 'error');
      return;
    }
    addCompletedVideo(
      project.id,
      {
        judul: videoJudul.trim(),
        url: videoUrl.trim(),
        periode: videoPeriode.trim() || undefined,
      },
      project.skemaPembayaran === 'Bulanan'
    );
    setVideoJudul('');
    setVideoUrl('');
    setVideoPeriode('');
  };

  const readProofImage = (
    file: File | undefined,
    onLoaded: (dataUrl: string) => void
  ) => {
    if (!file) return;
    if (file.size > 2.5 * 1024 * 1024) {
      showToast('Ukuran file maksimal 2,5 MB untuk penyimpanan lokal.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onLoaded(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleOneTimeProofFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    readProofImage(e.target.files?.[0], (dataUrl) => {
      updateProject(project.id, {
        keuangan: { ...project.keuangan, buktiTransfer: dataUrl },
      });
      showToast('Bukti transfer diunggah.', 'success');
    });
  };

  const handleSaveProofUrl = () => {
    updateProject(project.id, {
      keuangan: { ...project.keuangan, buktiTransfer: proofUrlInput.trim() },
    });
    showToast('URL bukti transfer disimpan.', 'success');
  };

  const handleCreateMonthEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMonthPeriode.trim()) return;
    addMonthlyBillingEntry(project.id, {
      periode: newMonthPeriode.trim(),
      jatuhTempo: newMonthDue,
      nominal: Math.max(0, Math.round(newMonthNominal)),
      status: 'Belum Bayar',
    });
    setShowAddMonthForm(false);
  };

  const handleCreateTermin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTerminName.trim()) return;
    addContractInstallment(project.id, {
      namaTermin: newTerminName.trim(),
      jatuhTempo: newTerminDue,
      nominal: Math.max(0, Math.round(newTerminNominal)),
      status: 'Belum Bayar',
    });
    setShowAddTerminForm(false);
  };

  const handleDelete = () => {
    deleteProject(project.id);
    navigate('/projects');
  };

  const linksDirty =
    linkRaw !== project.linkRawFootage ||
    linkPreview !== project.linkPreview ||
    linkFinal !== project.linkFinal;

  const fullInvoiceUrl = invoiceTarget?.itemId
    ? `/invoice/${project.id}?type=${invoiceTarget.type}&itemId=${encodeURIComponent(
        invoiceTarget.itemId
      )}`
    : `/invoice/${project.id}`;

  const quotaPct =
    project.retainer && project.retainer.kuotaVideoBulanan > 0
      ? Math.min(
          100,
          Math.round(
            (project.retainer.videoSelesaiBulanIni /
              project.retainer.kuotaVideoBulanan) *
              100
          )
        )
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Top Bar */}
      <div className={`flex flex-col gap-4 ${invoiceOpen ? 'no-print' : ''}`}>
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full liquid-btn-glass text-xs font-medium text-[var(--label-secondary)] self-start"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span>Daftar Proyek</span>
        </Link>

        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-xs font-semibold text-[var(--label-secondary)] tabular-nums liquid-glass-subtle px-2.5 py-0.5 rounded-full">
                {project.id}
              </span>
              <BillingSchemeBadge scheme={project.skemaPembayaran} />
              <ProductionStatusBadge status={project.status} />
              <PaymentStatusBadge status={billingOverview.paymentStatus} />
            </div>
            <h1 className="text-[26px] sm:text-[34px] font-semibold tracking-tight text-[var(--label-primary)] leading-tight">
              {project.judulProyek}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-[14px] text-[var(--label-secondary)] mt-1">
              <span>{client?.nama || 'Klien'}</span>
              {(project.namaVendor || client?.namaTravel) && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-accent-soft text-accent text-xs font-semibold">
                  {project.namaVendor || client?.namaTravel}
                </span>
              )}
              <span>· {project.kategoriVideo}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openWa()}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-[10px] liquid-btn-primary text-[13px] font-semibold"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" strokeWidth={1.85} />
              <span>Kirim WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={() => openInvoice()}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-[10px] liquid-btn-glass text-[13px] font-medium"
            >
              <Receipt
                aria-hidden="true"
                className="w-4 h-4 text-[var(--label-secondary)]"
                strokeWidth={1.75}
              />
              <span>Invoice</span>
            </button>

            <button
              type="button"
              onClick={() => openEditProject(project)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-[10px] liquid-btn-glass text-[13px] font-medium"
            >
              <Pencil
                aria-hidden="true"
                className="w-4 h-4 text-[var(--label-secondary)]"
                strokeWidth={1.75}
              />
              <span>Edit</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2-Column Layout */}
      <div
        className={`grid grid-cols-1 lg:grid-cols-12 gap-6 items-start ${
          invoiceOpen ? 'no-print' : ''
        }`}
      >
        {/* LEFT COLUMN (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* RETAINER WIDGET */}
          {project.skemaPembayaran === 'Bulanan' && project.retainer && (
            <section className="liquid-glass liquid-specular rounded-[24px] p-5 space-y-4">
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-[15px] font-semibold text-[var(--label-primary)]">
                      Progress Kuota Video Bulan Ini
                    </h2>
                    <SubscriptionStatusBadge
                      status={project.retainer.statusLangganan}
                    />
                  </div>
                  <p className="text-xs text-[var(--label-secondary)] mt-0.5 tabular-nums">
                    Tagihan rutin setiap tanggal {project.retainer.tanggalTagihan} ·{' '}
                    {formatIDR(project.retainer.biayaPerBulan)}/bln
                  </p>
                </div>

                <select
                  aria-label="Status langganan"
                  value={project.retainer.statusLangganan}
                  onChange={(e) =>
                    updateRetainerStatus(
                      project.id,
                      e.target.value as SubscriptionStatus
                    )
                  }
                  className="rounded-full liquid-btn-glass px-3.5 py-1.5 text-xs font-medium cursor-pointer"
                >
                  {SUBSCRIPTION_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      Status: {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative z-10 space-y-2">
                <div className="flex items-baseline justify-between">
                  <div className="text-[28px] font-semibold tracking-tight text-[var(--label-primary)] tabular-nums">
                    {project.retainer.videoSelesaiBulanIni}{' '}
                    <span className="text-[16px] font-medium text-[var(--label-tertiary)]">
                      / {project.retainer.kuotaVideoBulanan} Video
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-accent tabular-nums">
                    {quotaPct}% selesai
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.1] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${quotaPct}%` }}
                    transition={{ duration: 0.45, ease: 'easeOut' }}
                    className="h-full rounded-full bg-accent-solid"
                  />
                </div>
              </div>

              <div className="relative z-10 flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => adjustRetainerVideoCount(project.id, 1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full liquid-btn-primary text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
                  <span>+1 Video Selesai</span>
                </button>
                <button
                  type="button"
                  onClick={() => adjustRetainerVideoCount(project.id, -1)}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full liquid-btn-glass text-xs font-semibold cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>1</span>
                </button>
                <button
                  type="button"
                  onClick={() => resetRetainerVideoCount(project.id)}
                  className="ml-auto inline-flex items-center gap-1 px-3.5 py-2 rounded-full liquid-btn-glass text-xs font-medium text-[var(--label-secondary)] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Reset Bulan</span>
                </button>
              </div>
            </section>
          )}

          {/* Spesifikasi & Klien */}
          <InsetGroup title="Spesifikasi & Klien">
            <InsetRow
              label="Klien"
              sublabel={client?.kategori}
              value={
                <span className="font-medium text-[var(--label-primary)]">
                  {client?.nama || '-'}
                  {client?.namaTravel ? ` (${client.namaTravel})` : ''}
                </span>
              }
            />
            <InsetRow
              label="WhatsApp Klien"
              value={
                <span className="tabular-nums font-medium text-[var(--label-primary)]">
                  {client ? formatWhatsAppDisplay(client.whatsapp) : '-'}
                </span>
              }
            />
            <InsetRow
              label="Kategori & Format"
              value={
                <span className="font-medium text-[var(--label-primary)]">
                  {project.kategoriVideo} · {projectSpecLabel}
                </span>
              }
            />
            <InsetRow
              label="Skema Billing"
              value={
                <span className="font-medium text-[var(--label-primary)]">
                  {project.skemaPembayaran === 'Per-Proyek'
                    ? `Per-Proyek (${project.opsiBayarSatuan || 'Bayar Penuh di Akhir'})`
                    : project.skemaPembayaran === 'Bulanan'
                      ? 'Langganan Bulanan (Retainer)'
                      : `Kontrak ${project.kontrak?.durasiKontrakBulan || 1} Bulan (Termin)`}
                </span>
              }
            />
            <InsetRow
              label="Estimasi / Target Selesai"
              value={
                <span className="inline-flex items-center gap-2 tabular-nums">
                  <span className="font-semibold text-[var(--label-primary)]">
                    {formatDateID(project.deadline)}
                  </span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                      deadlineInfo.tone === 'overdue'
                        ? 'bg-rose-50/85 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : deadlineInfo.tone === 'urgent'
                          ? 'bg-amber-50/85 dark:bg-amber-500/15 text-[#B45309] dark:text-amber-300'
                          : 'bg-white/60 dark:bg-white/[0.08] text-[var(--label-secondary)]'
                    }`}
                  >
                    {deadlineInfo.label}
                  </span>
                </span>
              }
            />
          </InsetGroup>

          {/* Daftar Video Selesai */}
          {project.skemaPembayaran !== 'Per-Proyek' && (
            <section>
              <div className="flex items-center justify-between px-1.5 mb-2.5">
                <h2 className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--label-secondary)]">
                  Daftar Video Selesai (Tampil di Portal Klien)
                </h2>
                <span className="text-xs text-[var(--label-tertiary)] tabular-nums">
                  {(project.daftarVideoSelesai || []).length} video
                </span>
              </div>

              <div className="liquid-glass liquid-specular rounded-[24px] overflow-hidden">
                <form
                  onSubmit={handleAddVideo}
                  className="relative z-10 p-4 border-b border-[var(--border-hairline)] space-y-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={videoJudul}
                      onChange={(e) => setVideoJudul(e.target.value)}
                      placeholder="Judul video (cth. Reels #08 Promo)"
                      className="sm:col-span-2 rounded-xl liquid-input px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={videoPeriode}
                      onChange={(e) => setVideoPeriode(e.target.value)}
                      placeholder="Periode (opsional)"
                      className="rounded-xl liquid-input px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={videoUrl}
                      onChange={(e) => setVideoUrl(e.target.value)}
                      placeholder="https://drive.google.com/... (link hasil video)"
                      className="flex-1 rounded-xl liquid-input px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-4 rounded-[10px] liquid-btn-primary text-xs font-semibold shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2.2} />
                      <span>Tambah</span>
                    </button>
                  </div>
                </form>

                {!project.daftarVideoSelesai?.length ? (
                  <div className="relative z-10 px-5 py-7 text-center text-xs text-[var(--label-tertiary)]">
                    Belum ada tautan video selesai yang dicatat.
                  </div>
                ) : (
                  <div className="relative z-10 divide-y divide-[var(--border-hairline)]">
                    {project.daftarVideoSelesai.map((vid) => (
                      <div
                        key={vid.id}
                        className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-8 w-8 rounded-full bg-accent-soft text-accent flex items-center justify-center shrink-0">
                            <Video className="w-4 h-4" strokeWidth={1.75} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-[var(--label-primary)] truncate">
                              {vid.judul}
                            </div>
                            <div className="text-[11px] text-[var(--label-tertiary)] tabular-nums">
                              {formatDateID(vid.tanggal)}
                              {vid.periode ? ` · ${vid.periode}` : ''}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={vid.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[38px] inline-flex items-center gap-1 px-3 rounded-[10px] liquid-btn-glass text-xs font-medium"
                          >
                            <ExternalLink className="w-3 h-3" aria-hidden="true" strokeWidth={1.75} />
                            <span>Buka</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => deleteCompletedVideo(project.id, vid.id)}
                            aria-label="Hapus video"
                            className="p-1.5 rounded-lg text-[var(--label-tertiary)] hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Brief & Request Musik (Music row only for Video/Hybrid or when already filled) */}
          <InsetGroup title="Brief & Arahan Kreatif">
            <div className="relative z-10 px-4 sm:px-5 py-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--label-secondary)]">
                <FileText className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Catatan Brief</span>
              </div>
              <p className="text-[14px] text-[var(--label-primary)] leading-relaxed whitespace-pre-line">
                {project.briefCatatan || 'Belum ada catatan brief khusus.'}
              </p>
            </div>
            {(disciplineCfg.showMusicField || Boolean(project.requestMusik)) && (
              <div className="relative z-10 px-4 sm:px-5 py-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--label-secondary)]">
                  <Music className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Request Musik / Audio</span>
                </div>
                <p className="text-[14px] text-[var(--label-primary)]">
                  {project.requestMusik || 'Menyesuaikan pilihan editor.'}
                </p>
              </div>
            )}
          </InsetGroup>

          {/* Tautan Produksi */}
          <InsetGroup
            title="Tautan File Produksi"
            action={
              linksDirty ? (
                <button
                  type="button"
                  onClick={saveLinks}
                  className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                >
                  Simpan Tautan
                </button>
              ) : undefined
            }
          >
            {[
              {
                label:
                  projectDiscipline === 'design'
                    ? 'Link Bahan / Data / Referensi'
                    : projectDiscipline === 'photo'
                      ? 'Link Foto Mentah'
                      : 'Raw Footage',
                value: linkRaw,
                setter: setLinkRaw,
                placeholder: disciplineCfg.rawLinkPlaceholder,
              },
              {
                label: 'Link Preview Klien',
                value: linkPreview,
                setter: setLinkPreview,
                placeholder: 'https://frame.io/... atau Google Drive preview',
              },
              {
                label: 'Link Master Final / Folder Hasil',
                value: linkFinal,
                setter: setLinkFinal,
                placeholder: 'https://drive.google.com/...',
              },
            ].map((item) => (
              <div key={item.label} className="relative z-10 px-4 sm:px-5 py-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--label-secondary)]">
                    {item.label}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => copyText(item.value, item.label)}
                      className="min-h-[38px] inline-flex items-center gap-1 px-3 rounded-[10px] liquid-btn-glass text-xs font-medium"
                    >
                      <Copy className="w-3 h-3" aria-hidden="true" strokeWidth={1.75} />
                      <span>Salin</span>
                    </button>
                    {item.value && (
                      <a
                        href={item.value}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent-soft text-[11px] font-semibold text-accent transition"
                      >
                        <ExternalLink className="w-3 h-3" strokeWidth={1.75} />
                        <span>Buka</span>
                      </a>
                    )}
                  </div>
                </div>
                <input
                  type="url"
                  value={item.value}
                  onChange={(e) => item.setter(e.target.value)}
                  onBlur={() => {
                    if (linksDirty) saveLinks();
                  }}
                  placeholder={item.placeholder}
                  className="w-full rounded-xl liquid-input px-3 py-2 text-[16px] sm:text-[13px]"
                />
              </div>
            ))}
          </InsetGroup>

          {/* Tracker Revisi */}
          <section>
            <div className="flex items-center justify-between px-1.5 mb-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--label-secondary)]">
                Tracker Revisi
              </h2>
              <span
                className={`tabular-nums text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                  project.revisiTerpakai > project.kuotaRevisi
                    ? 'bg-rose-50/85 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200/80'
                    : 'liquid-glass-subtle text-[var(--label-primary)]'
                }`}
              >
                Terpakai {project.revisiTerpakai} / {project.kuotaRevisi}
              </span>
            </div>

            <div className="liquid-glass liquid-specular rounded-[24px] overflow-hidden">
              <form
                onSubmit={handleAddRevision}
                className="relative z-10 p-4 border-b border-[var(--border-hairline)] flex flex-col sm:flex-row gap-2.5"
              >
                <input
                  type="text"
                  value={revisionNote}
                  onChange={(e) => setRevisionNote(e.target.value)}
                  placeholder="Catat poin revisi baru (cth. Ganti klip menit 01:15)..."
                  className="flex-1 rounded-full liquid-input px-4 py-2.5 text-[16px] sm:text-[13px]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full liquid-btn-primary text-[13px] font-semibold cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" strokeWidth={2.2} />
                  <span>Tambah Revisi</span>
                </button>
              </form>

              {project.logRevisi.length === 0 ? (
                <div className="relative z-10 px-5 py-8 text-center text-[13px] text-[var(--label-tertiary)]">
                  Belum ada catatan revisi untuk proyek ini.
                </div>
              ) : (
                <div className="relative z-10 divide-y divide-[var(--border-hairline)]">
                  {project.logRevisi.map((rev, idx) => (
                    <div
                      key={rev.id}
                      className="px-4 sm:px-5 py-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleRevisionDone(project.id, rev.id)}
                          aria-label="Tandai revisi selesai"
                          className={`mt-0.5 h-5 w-5 rounded-full border flex items-center justify-center shrink-0 transition cursor-pointer ${
                            rev.selesai
                              ? 'bg-accent-solid border-transparent text-white'
                              : 'border-black/25 dark:border-white/25 hover:border-[var(--accent-ring)]'
                          }`}
                        >
                          {rev.selesai && <Check className="w-3 h-3" strokeWidth={2.5} />}
                        </button>
                        <div className="min-w-0">
                          <p
                            className={`text-[13px] leading-relaxed ${
                              rev.selesai
                                ? 'line-through text-[var(--label-tertiary)]'
                                : 'text-[var(--label-primary)]'
                            }`}
                          >
                            {rev.catatan}
                          </p>
                          <div className="text-[11px] text-[var(--label-tertiary)] mt-1 tabular-nums">
                            Revisi #{project.logRevisi.length - idx} ·{' '}
                            {formatDateID(rev.tanggal)}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => deleteRevisionLog(project.id, rev.id)}
                        aria-label="Hapus catatan revisi"
                        className="p-1.5 rounded-lg text-[var(--label-tertiary)] hover:text-rose-500 transition cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (5 cols): Status, Client Portal, Dynamic Billing Panel */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-6">
          {/* Status Produksi Panel */}
          <div className="liquid-glass liquid-specular rounded-[24px] p-5 space-y-4">
            <div className="relative z-10 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--label-secondary)]">
                Tahap Produksi
              </h2>
              <span className="text-xs font-semibold text-accent tabular-nums">
                Tahap {currentStepIdx + 1} / {PRODUCTION_STATUSES.length}
              </span>
            </div>

            <select
              aria-label="Ubah status produksi"
              value={project.status}
              onChange={(e) =>
                updateProjectStatus(project.id, e.target.value as ProductionStatus)
              }
              className="relative z-10 w-full rounded-xl liquid-input px-3.5 py-2.5 text-[16px] sm:text-[14px] font-medium cursor-pointer"
            >
              {PRODUCTION_STATUSES.map((st, idx) => (
                <option key={st} value={st}>
                  {idx + 1}. {st}
                </option>
              ))}
            </select>

            <div className="relative z-10 grid grid-cols-8 gap-1.5">
              {PRODUCTION_STATUSES.map((st, idx) => (
                <button
                  key={st}
                  type="button"
                  title={st}
                  onClick={() => updateProjectStatus(project.id, st)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx <= currentStepIdx
                      ? 'bg-accent-solid shadow-[0_0_8px_rgba(var(--accent-rgb),0.35)]'
                      : 'bg-black/[0.08] dark:bg-white/[0.12] hover:opacity-80'
                  }`}
                />
              ))}
            </div>
            <p className="relative z-10 text-xs text-[var(--label-secondary)]">
              {PRODUCTION_STATUS_META[project.status].description}
            </p>
          </div>

          {/* Client Tracking Portal Card */}
          <div className="liquid-glass liquid-specular rounded-[24px] p-5 space-y-3.5">
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Link2
                  className="w-4 h-4 text-accent"
                  strokeWidth={1.75}
                />
                <h2 className="text-[14px] font-semibold text-[var(--label-primary)]">
                  Portal Tracking Klien
                </h2>
              </div>
              <span className="text-[11px] font-semibold text-accent bg-accent-soft px-2.5 py-0.5 rounded-full">
                Publik
              </span>
            </div>

            <div className="relative z-10 rounded-xl liquid-glass-subtle px-3 py-2 text-xs text-[var(--label-secondary)] truncate font-mono">
              {trackingUrl}
            </div>

            <div className="relative z-10 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => copyText(trackingUrl, 'Link tracking klien')}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full liquid-btn-primary text-xs font-semibold cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Salin Link</span>
              </button>
              <Link
                to={`/track/${project.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full liquid-btn-glass text-xs font-semibold"
              >
                <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Pratinjau Klien</span>
              </Link>
            </div>
          </div>

          {/* DYNAMIC BILLING PANEL: BULANAN */}
          {project.skemaPembayaran === 'Bulanan' && project.retainer && (
            <div className="liquid-glass liquid-specular rounded-[24px] overflow-hidden">
              <div className="relative z-10 p-5 space-y-3 border-b border-[var(--border-hairline)]">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--label-secondary)]">
                    Riwayat Pembayaran Bulanan
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowAddMonthForm((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline cursor-pointer"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Catat Bulan Baru</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <div className="rounded-2xl liquid-glass-subtle p-3">
                    <div className="text-[11px] text-[var(--label-secondary)]">
                      Total Diterima
                    </div>
                    <div className="text-[15px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums mt-0.5">
                      {formatIDR(retainerSummary.totalTerbayar)}
                    </div>
                  </div>
                  <div className="rounded-2xl liquid-glass-subtle p-3">
                    <div className="text-[11px] text-[var(--label-secondary)]">
                      Belum Dibayar
                    </div>
                    <div className="text-[15px] font-semibold text-[#B45309] dark:text-amber-300 tabular-nums mt-0.5">
                      {formatIDR(retainerSummary.totalBelumBayar)}
                    </div>
                  </div>
                </div>

                {showAddMonthForm && (
                  <form
                    onSubmit={handleCreateMonthEntry}
                    className="rounded-2xl liquid-glass-subtle p-3.5 space-y-2.5"
                  >
                    <div className="text-xs font-semibold text-[var(--label-primary)]">
                      Catat Tagihan Bulan Baru
                    </div>
                    <input
                      type="text"
                      value={newMonthPeriode}
                      onChange={(e) => setNewMonthPeriode(e.target.value)}
                      placeholder="cth. Des 2026"
                      className="w-full rounded-xl liquid-input px-3 py-2 text-xs"
                      required
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        value={newMonthDue}
                        onChange={(e) => setNewMonthDue(e.target.value)}
                        className="rounded-xl liquid-input px-2.5 py-2 text-xs tabular-nums"
                        required
                      />
                      <input
                        type="number"
                        min={0}
                        step={50000}
                        value={newMonthNominal}
                        onChange={(e) => setNewMonthNominal(Number(e.target.value))}
                        className="rounded-xl liquid-input px-2.5 py-2 text-xs tabular-nums"
                        required
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowAddMonthForm(false)}
                        className="px-3 py-1.5 rounded-full liquid-btn-glass text-xs font-medium cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-full liquid-btn-primary text-xs font-semibold cursor-pointer"
                      >
                        Simpan
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <div className="relative z-10 divide-y divide-[var(--border-hairline)]">
                {project.retainer.riwayatTagihan.length === 0 ? (
                  <div className="px-5 py-7 text-center text-xs text-[var(--label-tertiary)]">
                    Belum ada riwayat tagihan bulanan.
                  </div>
                ) : (
                  project.retainer.riwayatTagihan.map((entry) => (
                    <div key={entry.id} className="p-4 sm:px-5 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[14px] font-semibold text-[var(--label-primary)]">
                              {entry.periode}
                            </span>
                            <PaymentStatusBadge status={entry.status} compact />
                          </div>
                          <div className="text-[11px] text-[var(--label-secondary)] mt-0.5 tabular-nums">
                            Jatuh tempo: {formatDateID(entry.jatuhTempo)}
                            {entry.tanggalBayar
                              ? ` · Dibayar ${formatDateID(entry.tanggalBayar)}`
                              : ''}
                          </div>
                        </div>
                        <div className="text-[14px] font-semibold text-[var(--label-primary)] tabular-nums">
                          {formatIDR(entry.nominal)}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {entry.status !== 'Lunas' && (
                          <button
                            type="button"
                            onClick={() => markMonthlyEntryPaid(project.id, entry.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full liquid-btn-primary text-[11px] font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" strokeWidth={2} />
                            <span>Tandai Lunas</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            openInvoice({ type: 'retainer', itemId: entry.id })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full liquid-btn-glass text-[11px] font-medium cursor-pointer"
                        >
                          <Receipt className="w-3 h-3" strokeWidth={1.75} />
                          <span>Invoice</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openWa('pengingatTagihan', {
                              periodeTagihan: entry.periode,
                              nominalTagihan: entry.nominal,
                              tanggalJatuhTempo: entry.jatuhTempo,
                            })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-accent-soft text-accent text-[11px] font-semibold cursor-pointer"
                        >
                          <MessageCircle className="w-3 h-3" strokeWidth={1.75} />
                          <span>WA Tagih</span>
                        </button>
                        {entry.buktiTransfer ? (
                          <button
                            type="button"
                            onClick={() => setProofPreviewSrc(entry.buktiTransfer!)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full liquid-btn-glass text-[11px] font-medium text-accent cursor-pointer"
                          >
                            <ImageIcon className="w-3 h-3" strokeWidth={1.75} />
                            <span>Bukti</span>
                          </button>
                        ) : (
                          <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full liquid-btn-glass text-[11px] font-medium text-[var(--label-secondary)] cursor-pointer">
                            <Upload className="w-3 h-3" strokeWidth={1.75} />
                            <span>Bukti</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                readProofImage(e.target.files?.[0], (url) =>
                                  updateMonthlyEntryProof(project.id, entry.id, url)
                                )
                              }
                            />
                          </label>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteMonthlyEntry(project.id, entry.id)}
                          aria-label="Hapus periode"
                          className="ml-auto p-1.5 rounded-lg text-[var(--label-tertiary)] hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* DYNAMIC BILLING PANEL: KONTRAK */}
          {project.skemaPembayaran === 'Kontrak' && project.kontrak && (
            <div className="liquid-glass liquid-specular rounded-[24px] overflow-hidden">
              <div className="relative z-10 p-5 space-y-3.5 border-b border-[var(--border-hairline)]">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--label-secondary)]">
                    Kontrak {project.kontrak.durasiKontrakBulan} Bulan & Termin
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowAddTerminForm((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                    <span>Tambah Termin</span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-[var(--label-secondary)]">
                      Pelunasan Kontrak
                    </span>
                    <span className="font-semibold text-accent tabular-nums">
                      {contractSummary.percentPaid}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.1] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${contractSummary.percentPaid}%` }}
                      transition={{ duration: 0.45 }}
                      className="h-full rounded-full bg-accent-solid"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 text-xs pt-1">
                  <div className="flex justify-between">
                    <span className="text-[var(--label-secondary)]">
                      Total Nilai Kontrak
                    </span>
                    <span className="font-semibold text-[var(--label-primary)] tabular-nums">
                      {formatIDR(contractSummary.totalNilai)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--label-secondary)]">Sudah Dibayar</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                      {formatIDR(contractSummary.totalTerbayar)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--label-secondary)]">Sisa Kontrak</span>
                    <span className="font-bold text-[#B45309] dark:text-amber-300 tabular-nums">
                      {formatIDR(contractSummary.sisaKontrak)}
                    </span>
                  </div>
                </div>

                {showAddTerminForm && (
                  <form
                    onSubmit={handleCreateTermin}
                    className="rounded-2xl liquid-glass-subtle p-3.5 space-y-2.5"
                  >
                    <div className="text-xs font-semibold text-[var(--label-primary)]">
                      Tambah Termin Baru
                    </div>
                    <input
                      type="text"
                      value={newTerminName}
                      onChange={(e) => setNewTerminName(e.target.value)}
                      placeholder="cth. Termin 4 (Pelunasan)"
                      className="w-full rounded-xl liquid-input px-3 py-2 text-xs"
                      required
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        value={newTerminDue}
                        onChange={(e) => setNewTerminDue(e.target.value)}
                        className="rounded-xl liquid-input px-2.5 py-2 text-xs tabular-nums"
                        required
                      />
                      <input
                        type="number"
                        min={0}
                        step={50000}
                        value={newTerminNominal}
                        onChange={(e) => setNewTerminNominal(Number(e.target.value))}
                        className="rounded-xl liquid-input px-2.5 py-2 text-xs tabular-nums"
                        required
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAddTerminForm(false)}
                        className="px-3 py-1.5 rounded-full liquid-btn-glass text-xs font-medium cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-full liquid-btn-primary text-xs font-semibold cursor-pointer"
                      >
                        Simpan
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <div className="relative z-10 divide-y divide-[var(--border-hairline)]">
                {project.kontrak.daftarTermin.map((termin) => (
                  <div key={termin.id} className="p-4 sm:px-5 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[13px] font-semibold text-[var(--label-primary)]">
                            {termin.namaTermin}
                          </span>
                          <PaymentStatusBadge status={termin.status} compact />
                        </div>
                        <div className="text-[11px] text-[var(--label-secondary)] mt-0.5 tabular-nums">
                          Jatuh tempo: {formatDateID(termin.jatuhTempo)}
                          {termin.tanggalBayar
                            ? ` · Dibayar ${formatDateID(termin.tanggalBayar)}`
                            : ''}
                        </div>
                      </div>
                      <div className="text-[14px] font-semibold text-[var(--label-primary)] tabular-nums shrink-0">
                        {formatIDR(termin.nominal)}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {termin.status !== 'Lunas' && (
                        <button
                          type="button"
                          onClick={() => markInstallmentPaid(project.id, termin.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full liquid-btn-primary text-[11px] font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" strokeWidth={2} />
                          <span>Tandai Lunas</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          openInvoice({ type: 'termin', itemId: termin.id })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full liquid-btn-glass text-[11px] font-medium cursor-pointer"
                      >
                        <Receipt className="w-3 h-3" strokeWidth={1.75} />
                        <span>Invoice</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openWa('pengingatTagihan', {
                            periodeTagihan: termin.namaTermin,
                            nominalTagihan: termin.nominal,
                            tanggalJatuhTempo: termin.jatuhTempo,
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-accent-soft text-accent text-[11px] font-semibold cursor-pointer"
                      >
                        <MessageCircle className="w-3 h-3" strokeWidth={1.75} />
                        <span>WA Tagih</span>
                      </button>
                      {termin.buktiTransfer ? (
                        <button
                          type="button"
                          onClick={() => setProofPreviewSrc(termin.buktiTransfer!)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full liquid-btn-glass text-[11px] font-medium text-accent cursor-pointer"
                        >
                          <ImageIcon className="w-3 h-3" strokeWidth={1.75} />
                          <span>Bukti</span>
                        </button>
                      ) : (
                        <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full liquid-btn-glass text-[11px] font-medium text-[var(--label-secondary)] cursor-pointer">
                          <Upload className="w-3 h-3" strokeWidth={1.75} />
                          <span>Bukti</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              readProofImage(e.target.files?.[0], (url) =>
                                updateInstallmentProof(project.id, termin.id, url)
                              )
                            }
                          />
                        </label>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          deleteContractInstallment(project.id, termin.id)
                        }
                        aria-label="Hapus termin"
                        className="ml-auto p-1.5 rounded-lg text-[var(--label-tertiary)] hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DYNAMIC BILLING PANEL: PER-PROYEK */}
          {project.skemaPembayaran === 'Per-Proyek' && (
            <div className="liquid-glass liquid-specular rounded-[24px] overflow-hidden">
              <div className="relative z-10 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--label-secondary)]">
                    Keuangan & Pembayaran
                  </h2>
                  <PaymentStatusBadge status={f.statusPembayaran} compact />
                </div>

                <div className="text-[11px] text-[var(--label-tertiary)]">
                  Skema: {project.opsiBayarSatuan || 'Bayar Penuh di Akhir'}
                </div>

                <div className="space-y-2 text-[13px] pt-1">
                  <div className="flex justify-between">
                    <span className="text-[var(--label-secondary)]">Paket Dasar</span>
                    <span className="font-medium text-[var(--label-primary)] tabular-nums">
                      {formatIDR(f.hargaDasar)}
                    </span>
                  </div>

                  {f.addons.map((addon) => (
                    <div key={addon.addonId} className="flex justify-between gap-2">
                      <span className="text-[var(--label-secondary)] truncate">
                        + {addon.nama}
                        {addon.qty > 1 ? ` (×${addon.qty})` : ''}
                      </span>
                      <span className="font-medium text-[var(--label-primary)] tabular-nums shrink-0">
                        {formatIDR(addon.subtotal)}
                      </span>
                    </div>
                  ))}

                  {f.diskon > 0 && (
                    <div className="flex justify-between">
                      <span className="text-[var(--label-secondary)]">Diskon</span>
                      <span className="font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
                        -{formatIDR(f.diskon)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between pt-2.5 border-t border-[var(--border-hairline)] text-[14px]">
                    <span className="font-semibold text-[var(--label-primary)]">
                      Total Tagihan
                    </span>
                    <span className="font-semibold text-[var(--label-primary)] tabular-nums">
                      {formatIDR(f.totalTagihan)}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-[var(--label-secondary)]">
                      Terbayar
                      {f.tanggalLunas ? ` (${formatDateID(f.tanggalLunas)})` : ''}
                    </span>
                    <span className="font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
                      {formatIDR(totalTerbayarOneTime)}
                    </span>
                  </div>

                  <div className="flex justify-between pt-2 border-t border-[var(--border-hairline)] text-[15px]">
                    <span className="font-semibold text-[var(--label-primary)]">
                      Sisa Tagihan
                    </span>
                    <span
                      className={`font-bold tabular-nums ${
                        f.sisaTagihan === 0
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-[#B45309] dark:text-amber-300'
                      }`}
                    >
                      {formatIDR(f.sisaTagihan)}
                    </span>
                  </div>
                </div>

                <div className="pt-2 flex flex-col gap-2">
                  {f.statusPembayaran !== 'Lunas' && (
                    <button
                      type="button"
                      onClick={() => markProjectPaidInFull(project.id)}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full liquid-btn-primary text-[13px] font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
                      <span>Tandai Lunas</span>
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => openInvoice({ type: 'one-time' })}
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full liquid-btn-glass text-xs font-semibold cursor-pointer"
                    >
                      <Receipt className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Lihat Invoice</span>
                    </button>
                    <Link
                      to={`/invoice/${project.id}`}
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full liquid-btn-glass text-xs font-semibold"
                    >
                      <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Halaman Print</span>
                    </Link>
                  </div>
                </div>
              </div>

              {/* Bukti Transfer */}
              <div className="relative z-10 bg-white/30 dark:bg-white/[0.03] border-t border-[var(--border-hairline)] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--label-secondary)]">
                    Bukti Transfer
                  </span>
                  <label className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline cursor-pointer">
                    <Upload className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Upload Gambar</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleOneTimeProofFile}
                      className="hidden"
                    />
                  </label>
                </div>

                {f.buktiTransfer ? (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setProofPreviewSrc(f.buktiTransfer)}
                      className="block w-full rounded-2xl overflow-hidden border border-[var(--border-hairline)] cursor-pointer group"
                    >
                      <img
                        src={f.buktiTransfer}
                        alt="Bukti Transfer"
                        width={640}
                        height={288}
                        className="w-full h-36 object-cover group-hover:scale-[1.02] transition duration-200"
                      />
                    </button>
                    <div className="flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => setProofPreviewSrc(f.buktiTransfer)}
                        className="font-medium text-accent hover:underline cursor-pointer"
                      >
                        Lihat ukuran penuh
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateProject(project.id, {
                            keuangan: { ...f, buktiTransfer: '' },
                          });
                          setProofUrlInput('');
                          showToast('Bukti transfer dihapus.');
                        }}
                        className="font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={proofUrlInput}
                        onChange={(e) => setProofUrlInput(e.target.value)}
                        placeholder="Atau tempel URL gambar bukti transfer..."
                        className="flex-1 rounded-xl liquid-input px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleSaveProofUrl}
                        className="px-3.5 py-2 rounded-full liquid-btn-glass text-xs font-medium cursor-pointer"
                      >
                        Simpan
                      </button>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-[var(--label-tertiary)]">
                      <ImageIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Mendukung PNG/JPG (maks. 2,5 MB) atau tautan URL.</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Danger Zone */}
          <div className="px-1">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:opacity-80 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Hapus Proyek Ini</span>
              </button>
            ) : (
              <div className="rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 p-3.5 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-rose-800 dark:text-rose-200">
                  Yakin hapus {project.id}?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 py-1.5 rounded-full liquid-btn-glass text-xs font-medium cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="px-3.5 py-1.5 rounded-full bg-rose-600 text-xs font-semibold text-white cursor-pointer"
                  >
                    Ya, Hapus
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* WhatsApp 1-Click Modal */}
      <WhatsAppModal
        open={waOpen}
        onClose={() => setWaOpen(false)}
        project={project}
        client={client}
        pkg={pkg}
        initialTemplateKey={waPresetKey}
        billingOverride={waBillingOverride}
      />

      {/* Invoice Preview Modal */}
      <SheetModal
        open={invoiceOpen}
        onClose={() => setInvoiceOpen(false)}
        variant="modal"
        maxWidthClass="max-w-4xl"
        title={`Invoice ${project.id}`}
        subtitle={client?.nama}
        bodyClassName="px-2 py-2.5 sm:px-6 sm:py-6 bg-[var(--surface-well)]"
        headerActions={
          <Link
            to={fullInvoiceUrl}
            className="text-xs font-semibold text-accent hover:underline mr-1"
          >
            Buka Layar Penuh
          </Link>
        }
      >
        <InvoiceView
          project={project}
          client={client}
          pkg={pkg}
          settings={settings}
          target={invoiceTarget}
        />
      </SheetModal>

      {/* Proof Full Preview Modal */}
      <SheetModal
        open={Boolean(proofPreviewSrc)}
        onClose={() => setProofPreviewSrc(null)}
        variant="modal"
        maxWidthClass="max-w-xl"
        title="Bukti Transfer"
        subtitle={`${project.id} · ${client?.nama || 'Klien'}`}
      >
        {proofPreviewSrc && (
          <img
            src={proofPreviewSrc}
            alt="Bukti Transfer Penuh"
            width={1200}
            height={900}
            className="w-full h-auto rounded-xl border border-[var(--border-hairline)]"
          />
        )}
      </SheetModal>
    </motion.div>
  );
}
