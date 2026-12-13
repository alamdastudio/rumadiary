import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Calendar,
  Check,
  Download,
  ExternalLink,
  Lock,
  MessageCircle,
  Play,
  RefreshCw,
  SearchX,
  Video,
} from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { LiquidBackdrop } from '../components/ui/LiquidBackdrop';
import { LiquidCard } from '../components/ui/LiquidCard';
import {
  BillingSchemeBadge,
  ProductionStatusBadge,
  SubscriptionStatusBadge,
} from '../components/ui/StatusBadge';
import {
  PRODUCTION_STATUSES,
  PRODUCTION_STATUS_META,
} from '../constants/defaults';
import { useApp } from '../context/AppContext';
import { getContractSummary } from '../utils/finance';
import { formatDateID, formatIDR } from '../utils/format';
import { formatProjectSpecLabel } from '../utils/projectSpecs';
import { buildWhatsAppUrl } from '../utils/whatsapp';

export function PublicTrackingPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { getProjectById, getClientById, getPackageById, settings } = useApp();

  const project = orderId ? getProjectById(orderId) : undefined;
  const client = project ? getClientById(project.clientId) : undefined;
  const pkg = project ? getPackageById(project.paketId) : undefined;

  if (!project) {
    return (
      <div className="relative min-h-[100dvh] flex items-center justify-center p-5">
        <LiquidBackdrop />
        <div className="max-w-md w-full liquid-glass-strong liquid-specular rounded-[30px] p-8 text-center">
          <div className="relative z-10 h-12 w-12 rounded-2xl liquid-glass-subtle text-[var(--label-secondary)] flex items-center justify-center mx-auto mb-4">
            <SearchX className="w-6 h-6" strokeWidth={1.75} />
          </div>
          <h1 className="relative z-10 text-[20px] font-semibold tracking-tight text-[var(--label-primary)]">
            Proyek Tidak Ditemukan
          </h1>
          <p className="relative z-10 mt-2 text-[13px] text-[var(--label-secondary)] leading-relaxed">
            ID proyek <strong className="text-[var(--label-primary)]">{orderId}</strong> belum tersedia di perangkat ini atau telah diarsipkan.
          </p>
          <div className="relative z-10 mt-6 flex flex-col gap-2">
            <a
              href={buildWhatsAppUrl(
                settings.studio.whatsappEditor,
                `Halo ${settings.studio.namaStudio}, saya ingin menanyakan progres proyek ${orderId || ''}.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full liquid-btn-primary text-[13px] font-semibold"
            >
              <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
              <span>Hubungi Editor via WhatsApp</span>
            </a>
            <Link
              to="/"
              className="py-2.5 text-xs font-medium text-[var(--label-secondary)] hover:text-[var(--label-primary)]"
            >
              Masuk ke Workspace Admin
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentIdx = PRODUCTION_STATUSES.indexOf(project.status);
  const progressPct = Math.round(
    ((currentIdx + 1) / PRODUCTION_STATUSES.length) * 100
  );
  const isOneTime = project.skemaPembayaran === 'Per-Proyek';
  const isRetainer = project.skemaPembayaran === 'Bulanan' && Boolean(project.retainer);
  const isContract = project.skemaPembayaran === 'Kontrak' && Boolean(project.kontrak);

  const isPaidFullOneTime = project.keuangan.statusPembayaran === 'Lunas';
  const canDownloadFinal = isPaidFullOneTime && Boolean(project.linkFinal);

  const retainerQuotaPct =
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
  const activeRetainerPeriod = project.retainer?.riwayatTagihan[0]?.periode;
  const contractSummary = getContractSummary(project.kontrak);
  const completedVideos = project.daftarVideoSelesai || [];

  const editorWaUrl = buildWhatsAppUrl(
    settings.studio.whatsappEditor,
    `Halo ${settings.studio.namaStudio}, saya ${client?.nama || ''} ingin menanyakan progres proyek "${project.judulProyek}" (${project.id}).`
  );

  return (
    <div className="relative min-h-[100dvh] text-[var(--label-primary)] py-6 sm:py-10 px-4">
      <LiquidBackdrop />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: 'easeOut' }}
        className="max-w-lg mx-auto space-y-5"
      >
        {/* Top Studio Liquid Pill Bar */}
        <div className="liquid-glass rounded-full px-3.5 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo
              size={32}
              accentColor={settings.accentColor}
              title={settings.studio.namaStudio}
              className="h-8 w-8 rounded-[9px] shadow-sm"
            />
            <div className="min-w-0">
              <div className="text-[14px] font-semibold tracking-tight text-[var(--label-primary)] truncate">
                {settings.studio.namaStudio}
              </div>
              <div className="text-xs text-[var(--label-tertiary)] truncate">
                {settings.studio.tagline}
              </div>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-[var(--label-secondary)] liquid-glass-subtle px-2.5 py-1 rounded-full tabular-nums shrink-0">
            {project.id}
          </span>
        </div>

        {/* Apple Wallet Liquid Glass Project Pass Card */}
        <LiquidCard variant="hero" className="rounded-[30px] overflow-hidden">
          <div className="relative z-10 p-6 space-y-5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                <ProductionStatusBadge status={project.status} />
                <BillingSchemeBadge scheme={project.skemaPembayaran} />
              </div>
              <span className="text-xs font-bold text-white bg-white/18 px-2.5 py-0.5 rounded-full tabular-nums">
                {progressPct}%
              </span>
            </div>

            <div>
              <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-tight text-white leading-snug">
                {project.judulProyek}
              </h1>
              <p className="mt-1.5 text-[14px] text-white/85">
                {client?.nama || 'Klien'}
                {client?.namaTravel ? ` · ${client.namaTravel}` : ''}
              </p>
              <p className="mt-0.5 text-xs text-white/70">
                {project.kategoriVideo} · {pkg?.nama || project.namaPaketSnapshot} ({formatProjectSpecLabel(project)})
              </p>
            </div>

            <div className="h-2 w-full rounded-full bg-white/18 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-emerald-300 via-teal-200 to-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-2xl bg-white/14 border border-white/22 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-white/90">
                  <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>{isOneTime ? 'Estimasi Selesai' : 'Target Periode'}</span>
                </div>
                <div className="mt-1 text-[14px] font-semibold text-white tabular-nums">
                  {formatDateID(project.deadline)}
                </div>
              </div>

              <div className="rounded-2xl bg-white/14 border border-white/22 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-white/90">
                  <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>{isRetainer ? 'Kuota Bulan Ini' : 'Kuota Revisi'}</span>
                </div>
                <div className="mt-1 text-[14px] font-semibold text-white tabular-nums">
                  {isRetainer && project.retainer
                    ? `${project.retainer.videoSelesaiBulanIni} / ${project.retainer.kuotaVideoBulanan} video`
                    : `${project.revisiTerpakai} / ${project.kuotaRevisi} terpakai`}
                </div>
              </div>
            </div>
          </div>
        </LiquidCard>

        {/* RETAINER INFO CARD */}
        {isRetainer && project.retainer && (
          <section className="liquid-glass liquid-specular rounded-[24px] p-5 space-y-3.5">
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--label-secondary)]">
                  Langganan Aktif
                </div>
                <div className="text-[15px] font-semibold text-[var(--label-primary)] mt-0.5">
                  {activeRetainerPeriod
                    ? `Periode ${activeRetainerPeriod}`
                    : `Siklus Tagihan Tgl ${project.retainer.tanggalTagihan}`}
                </div>
              </div>
              <SubscriptionStatusBadge status={project.retainer.statusLangganan} />
            </div>

            <div className="relative z-10 space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--label-secondary)]">
                  Progres Kuota Video Bulan Ini
                </span>
                <span className="font-semibold text-accent tabular-nums">
                  {project.retainer.videoSelesaiBulanIni} /{' '}
                  {project.retainer.kuotaVideoBulanan} Video ({retainerQuotaPct}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-black/[0.07] dark:bg-white/[0.1] overflow-hidden">
                <div
                  style={{ width: `${retainerQuotaPct}%` }}
                  className="h-full rounded-full bg-accent-solid transition-all"
                />
              </div>
            </div>
          </section>
        )}

        {/* CONTRACT INFO CARD */}
        {isContract && project.kontrak && (
          <section className="liquid-glass liquid-specular rounded-[24px] p-5 space-y-3.5">
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--label-secondary)]">
                  Kontrak Produksi Aktif
                </div>
                <div className="text-[15px] font-semibold text-[var(--label-primary)] mt-0.5">
                  Durasi {project.kontrak.durasiKontrakBulan} Bulan (
                  {project.kontrak.daftarTermin.length} Termin)
                </div>
              </div>
              <span className="text-xs font-semibold text-accent tabular-nums">
                {contractSummary.percentPaid}% Terbayar
              </span>
            </div>
            <div className="relative z-10 h-2 w-full rounded-full bg-black/[0.07] dark:bg-white/[0.1] overflow-hidden">
              <div
                style={{ width: `${contractSummary.percentPaid}%` }}
                className="h-full rounded-full bg-accent-solid transition-all"
              />
            </div>
            <div className="relative z-10 text-xs text-[var(--label-secondary)] tabular-nums">
              Mulai {formatDateID(project.tanggalOrder)} hingga{' '}
              {formatDateID(project.deadline)}
            </div>
          </section>
        )}

        {/* COMPLETED VIDEOS LIST */}
        {(isRetainer || isContract) && completedVideos.length > 0 && (
          <section>
            <h2 className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--label-secondary)] px-1.5 mb-2">
              Video yang Sudah Selesai ({completedVideos.length})
            </h2>
            <div className="liquid-glass liquid-specular rounded-[24px] overflow-hidden divide-y divide-[var(--border-hairline)]">
              {completedVideos.map((vid) => (
                <a
                  key={vid.id}
                  href={vid.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 hover:bg-white/45 dark:hover:bg-white/[0.05] transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-full bg-accent-soft text-accent flex items-center justify-center shrink-0">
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
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full liquid-btn-glass text-[11px] font-semibold shrink-0">
                    <span>Buka</span>
                    <ExternalLink className="w-3 h-3" strokeWidth={1.75} />
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Deliverables */}
        <section className="space-y-3">
          {project.linkPreview && (
            <a
              href={project.linkPreview}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-between gap-3 px-5 py-4 rounded-[24px] liquid-glass liquid-specular hover:-translate-y-0.5 active:scale-[0.99] transition"
            >
              <div className="relative z-10 flex items-center gap-3.5">
                <div className="h-10 w-10 rounded-full bg-purple-500/14 text-purple-700 dark:text-purple-300 flex items-center justify-center shrink-0">
                  <Play className="w-4 h-4 fill-current" strokeWidth={1.75} />
                </div>
                <div>
                  <div className="text-[14px] font-semibold text-[var(--label-primary)]">
                    Tonton Preview Video
                  </div>
                  <div className="text-xs text-[var(--label-secondary)]">
                    Draft preview terbaru siap ditinjau
                  </div>
                </div>
              </div>
              <span className="relative z-10 px-3.5 py-1.5 rounded-full bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] text-xs font-semibold shrink-0">
                Tonton
              </span>
            </a>
          )}

          {isOneTime ? (
            canDownloadFinal ? (
              <a
                href={project.linkFinal}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between gap-3 px-5 py-4 rounded-[24px] liquid-btn-primary transition"
              >
                <div className="flex items-center gap-3.5">
                  <div className="h-10 w-10 rounded-full bg-white/18 flex items-center justify-center shrink-0">
                    <Download className="w-5 h-5" strokeWidth={1.75} />
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold">
                      Unduh Master Final
                    </div>
                    <div className="text-xs text-white/85">
                      File master final ({formatProjectSpecLabel(project)}) tanpa watermark
                    </div>
                  </div>
                </div>
                <span className="px-3.5 py-1.5 rounded-full bg-white text-[var(--accent-btn-light,#500410)] text-xs font-semibold shrink-0">
                  Unduh
                </span>
              </a>
            ) : !isPaidFullOneTime ? (
              <div className="rounded-[24px] liquid-glass p-5 flex items-start gap-3.5">
                <div className="h-10 w-10 rounded-full bg-amber-500/14 text-[#B45309] dark:text-amber-300 flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-[var(--label-primary)]">
                    File Master Final Terkunci
                  </div>
                  <p className="mt-1 text-xs text-[var(--label-secondary)] leading-relaxed">
                    Tautan unduh file master final (resolusi penuh tanpa watermark) dapat diakses setelah pelunasan sisa tagihan sebesar{' '}
                    <strong className="text-[var(--label-primary)] tabular-nums">
                      {formatIDR(project.keuangan.sisaTagihan)}
                    </strong>{' '}
                    selesai dikonfirmasi.
                  </p>
                  {project.status === 'Menunggu Pelunasan' && (
                    <div className="mt-2.5 rounded-xl liquid-glass-subtle px-3 py-2 text-xs text-[var(--label-primary)] font-medium tabular-nums">
                      Rekening: {settings.studio.detailRekening}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-500/12 border border-emerald-200 dark:border-emerald-500/25 p-4 text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
                Pelunasan sudah dikonfirmasi. Tautan unduh file master final sedang dipersiapkan oleh editor dan akan segera muncul di halaman ini.
              </div>
            )
          ) : (
            project.linkFinal && (
              <a
                href={project.linkFinal}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between gap-3 px-5 py-4 rounded-[24px] liquid-btn-primary transition"
              >
                <div className="flex items-center gap-3.5">
                  <div className="h-10 w-10 rounded-full bg-white/18 flex items-center justify-center shrink-0">
                    <Download className="w-5 h-5" strokeWidth={1.75} />
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold">
                      Buka Folder Master Final
                    </div>
                    <div className="text-xs text-white/85">
                      Akses seluruh file final periode berjalan
                    </div>
                  </div>
                </div>
                <span className="px-3.5 py-1.5 rounded-full bg-white text-[var(--accent-btn-light,#500410)] text-xs font-semibold shrink-0">
                  Buka
                </span>
              </a>
            )
          )}
        </section>

        {/* 8-Stage Vertical Liquid Glass Stepper */}
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--label-secondary)] px-1.5 mb-2.5">
            Tahapan Produksi
          </h2>
          <div className="liquid-glass liquid-specular rounded-[26px] p-5 sm:p-6">
            <ol className="relative z-10 space-y-5">
              {PRODUCTION_STATUSES.map((step, index) => {
                const isDone = index < currentIdx;
                const isCurrent = index === currentIdx;
                const isLast = index === PRODUCTION_STATUSES.length - 1;
                const meta = PRODUCTION_STATUS_META[step];

                return (
                  <li key={step} className="relative flex gap-3.5">
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className={`absolute left-[13px] top-7 bottom-[-22px] w-[2px] rounded-full ${
                          isDone
                            ? 'bg-accent-solid'
                            : 'bg-black/[0.08] dark:bg-white/[0.12]'
                        }`}
                      />
                    )}

                    <div
                      className={`relative z-10 h-7 w-7 rounded-full flex items-center justify-center shrink-0 transition ${
                        isDone
                          ? 'bg-accent-solid text-white shadow-[0_2px_8px_rgba(var(--accent-rgb),0.32)]'
                          : isCurrent
                            ? 'bg-white dark:bg-[#1C1F26] border-2 border-accent-ring ring-4 ring-[var(--accent-soft)] text-accent'
                            : 'liquid-glass-subtle text-[var(--label-tertiary)]'
                      }`}
                    >
                      {isDone ? (
                        <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                      ) : isCurrent ? (
                        <span className="h-2 w-2 rounded-full bg-accent-solid" />
                      ) : (
                        <span className="text-[11px] font-semibold tabular-nums">
                          {index + 1}
                        </span>
                      )}
                    </div>

                    <div className="pt-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[14px] ${
                            isCurrent
                              ? 'font-semibold text-accent'
                              : isDone
                                ? 'font-medium text-[var(--label-primary)]'
                                : 'font-medium text-[var(--label-tertiary)]'
                          }`}
                        >
                          {step}
                        </span>
                        {isCurrent && (
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-accent-soft text-accent">
                            Saat Ini
                          </span>
                        )}
                      </div>
                      {(isCurrent || isDone) && (
                        <p className="text-xs text-[var(--label-secondary)] mt-0.5 leading-relaxed">
                          {meta.description}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Bottom Contact Editor Capsule */}
        <div className="pt-1 pb-6 space-y-3 text-center">
          <a
            href={editorWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-full liquid-btn-glass text-[14px] font-semibold text-accent"
          >
            <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
            <span>Hubungi Editor via WhatsApp</span>
          </a>
          <p className="text-[11px] text-[var(--label-tertiary)]">
            Didukung oleh {settings.studio.namaStudio}
          </p>
        </div>
      </motion.div>
    </div>
  );
}
