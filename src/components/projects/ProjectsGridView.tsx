import { Link } from 'react-router-dom';
import { Calendar, LayoutGrid } from 'lucide-react';
import { PRODUCTION_STATUSES } from '../../constants/defaults';
import { useApp } from '../../context/AppContext';
import type { ProductionStatus, Project } from '../../types';
import { getProjectBillingOverview } from '../../utils/finance';
import { formatDateID, formatIDR, getDeadlineBadgeInfo } from '../../utils/format';
import { sanitizeClientBrand } from '../../utils/invoiceShare';
import { formatProjectSpecLabel } from '../../utils/projectSpecs';
import { ClientAvatar } from '../ui/ClientAvatar';
import { EmptyState } from '../ui/EmptyState';
import {
  BillingSchemeBadge,
  PaymentStatusBadge,
} from '../ui/StatusBadge';

export function ProjectsGridView({ projects }: { projects: Project[] }) {
  const { getClientById, updateProjectStatus } = useApp();

  if (projects.length === 0) {
    return (
      <EmptyState
        icon={<LayoutGrid className="w-5 h-5" aria-hidden="true" strokeWidth={1.75} />}
        title="Tidak ada proyek"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
      {projects.map((project) => {
        const client = getClientById(project.clientId);
        const billing = getProjectBillingOverview(project);
        const vendorLabel = sanitizeClientBrand(
          project.namaVendor || client?.namaTravel
        );
        const deadlineInfo = getDeadlineBadgeInfo(
          project.deadline,
          project.status === 'Selesai / Arsip'
        );

        const progressPct =
          project.skemaPembayaran === 'Bulanan' &&
          project.retainer &&
          project.retainer.kuotaVideoBulanan > 0
            ? Math.min(
                100,
                Math.round(
                  (project.retainer.videoSelesaiBulanIni /
                    project.retainer.kuotaVideoBulanan) *
                    100
                )
              )
            : Math.round(
                ((PRODUCTION_STATUSES.indexOf(project.status) + 1) /
                  PRODUCTION_STATUSES.length) *
                  100
              );

        const deadlineChipClass =
          deadlineInfo.tone === 'overdue'
            ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25'
            : deadlineInfo.tone === 'urgent'
              ? 'bg-amber-500/12 text-[#B45309] dark:text-amber-300 border-amber-500/25'
              : deadlineInfo.tone === 'done'
                ? 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/25'
                : 'bg-[var(--surface-well)] text-[var(--label-secondary)] border-[var(--border-subtle)]';

        return (
          <article
            key={project.id}
            className="liquid-glass rounded-2xl overflow-hidden flex flex-col hover:border-[var(--border-strong)] transition-colors"
          >
            {/* Top progress strip */}
            <div className="h-1 w-full bg-[var(--surface-well)] overflow-hidden">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full bg-[var(--accent-ring)] transition-[width] duration-300"
              />
            </div>

            <div className="p-4 space-y-3 flex-1 flex flex-col">
              {/* ID, Billing & Deadline Chip */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-xs font-semibold text-[var(--label-tertiary)] tabular-nums">
                    {project.id}
                  </span>
                  <BillingSchemeBadge scheme={project.skemaPembayaran} compact />
                </div>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full border text-xs font-semibold tabular-nums ${deadlineChipClass}`}
                >
                  {deadlineInfo.label}
                </span>
              </div>

              {/* Project Title & Client */}
              <div className="space-y-2">
                <Link
                  to={`/projects/${project.id}`}
                  className="block text-[15px] font-semibold text-[var(--label-primary)] hover:text-accent transition-colors leading-snug line-clamp-2"
                >
                  {project.judulProyek}
                </Link>

                <div className="flex items-center gap-2 min-w-0">
                  <ClientAvatar
                    name={client?.nama || 'Klien'}
                    seed={client?.id || project.id}
                    photoUrl={client?.photoUrl}
                    size="sm"
                  />
                  <span className="text-xs font-medium text-[var(--label-secondary)] truncate">
                    {client?.nama || 'Klien'}
                  </span>
                  {vendorLabel && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-accent-soft text-accent text-xs font-medium truncate max-w-[140px] shrink-0">
                      {vendorLabel}
                    </span>
                  )}
                </div>

                <div className="text-xs text-[var(--label-tertiary)] truncate">
                  {project.kategoriVideo} · {formatProjectSpecLabel(project)}
                </div>
              </div>

              {/* Inline Status Selector */}
              <div className="pt-0.5">
                <select
                  aria-label={`Status ${project.judulProyek}`}
                  value={project.status}
                  onChange={(e) =>
                    updateProjectStatus(
                      project.id,
                      e.target.value as ProductionStatus
                    )
                  }
                  className="min-h-[44px] sm:min-h-[36px] w-full rounded-[10px] liquid-btn-glass px-3 text-xs font-medium text-[var(--label-primary)]"
                >
                  {PRODUCTION_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {/* Footer: Deadline Date & Nominal */}
              <div className="mt-auto pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs text-[var(--label-secondary)] tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-[var(--label-tertiary)] shrink-0" aria-hidden="true" strokeWidth={1.75} />
                  <span>
                    {formatDateID(project.deadline, {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[13.5px] font-bold text-[var(--label-primary)] tabular-nums">
                    {formatIDR(billing.primaryAmount)}
                    {billing.amountSuffix && (
                      <span className="text-xs font-normal text-[var(--label-tertiary)]">
                        {billing.amountSuffix}
                      </span>
                    )}
                  </span>
                  <PaymentStatusBadge status={billing.paymentStatus} compact />
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
