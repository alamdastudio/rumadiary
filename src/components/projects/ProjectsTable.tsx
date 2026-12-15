import { Link } from 'react-router-dom';
import { Calendar, ChevronRight, Search } from 'lucide-react';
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
  ProductionStatusBadge,
} from '../ui/StatusBadge';

export type ProjectSortOrder = 'deadline_asc' | 'deadline_desc' | 'order_desc';

export function ProjectsTable({ projects }: { projects: Project[] }) {
  const { getClientById, updateProjectStatus } = useApp();

  if (projects.length === 0) {
    return (
      <EmptyState
        icon={<Search className="w-5 h-5" aria-hidden="true" strokeWidth={1.75} />}
        title="Tidak ada proyek"
      />
    );
  }

  return (
    <>
      {/* Mobile Semantic Card List (Zero horizontal table scroll on phones) */}
      <div className="md:hidden space-y-3">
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

          return (
            <Link
              key={project.id}
              to={`/projects/${project.id}`}
              className="block liquid-glass rounded-2xl p-4 space-y-3 hover:border-[var(--border-strong)] transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ClientAvatar
                    name={client?.nama || 'Klien'}
                    seed={client?.id || project.id}
                    photoUrl={client?.photoUrl}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-semibold text-[var(--label-tertiary)] tabular-nums">
                        {project.id}
                      </span>
                      <BillingSchemeBadge scheme={project.skemaPembayaran} compact />
                    </div>
                    <div className="text-[14px] font-semibold text-[var(--label-primary)] truncate mt-0.5">
                      {project.judulProyek}
                    </div>
                    <div className="text-xs text-[var(--label-secondary)] truncate">
                      {client?.nama || 'Klien'}
                      {vendorLabel ? ` · ${vendorLabel}` : ''} · {project.kategoriVideo}
                    </div>
                  </div>
                </div>
                <ChevronRight
                  aria-hidden="true"
                  className="w-4 h-4 text-[var(--label-tertiary)] shrink-0 mt-1"
                  strokeWidth={1.75}
                />
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap pt-2.5 border-t border-[var(--border-hairline)]">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <ProductionStatusBadge status={project.status} compact />
                  <PaymentStatusBadge status={billing.paymentStatus} compact />
                </div>
                <div className="text-right">
                  <div className="text-[14px] font-bold text-[var(--label-primary)] tabular-nums">
                    {formatIDR(billing.primaryAmount)}
                    <span className="text-xs font-normal text-[var(--label-tertiary)]">
                      {billing.amountSuffix}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1 text-xs text-[var(--label-tertiary)] tabular-nums">
                    <Calendar className="w-3 h-3" aria-hidden="true" strokeWidth={1.75} />
                    <span>
                      {formatDateID(project.deadline, {
                        day: 'numeric',
                        month: 'short',
                      })}{' '}
                      · {deadlineInfo.label}
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block liquid-glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--surface-secondary)] text-xs font-semibold text-[var(--label-secondary)]">
                <th className="py-3.5 pl-5 pr-3">Proyek & Klien</th>
                <th className="py-3.5 px-3">Kategori & Billing</th>
                <th className="py-3.5 px-3">Status Produksi</th>
                <th className="py-3.5 px-3">Deadline</th>
                <th className="py-3.5 px-3 text-right">Nilai & Status Bayar</th>
                <th className="py-3.5 pl-2 pr-5 text-right w-14">
                  <span className="sr-only">Buka</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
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

                return (
                  <tr
                    key={project.id}
                    className="group hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-3.5 pl-5 pr-3 max-w-[320px]">
                      <div className="flex items-center gap-3 min-w-0">
                        <ClientAvatar
                          name={client?.nama || 'Klien'}
                          seed={client?.id || project.id}
                          photoUrl={client?.photoUrl}
                          size="md"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 mb-0.5 text-xs">
                            <span className="font-semibold text-[var(--label-tertiary)] tabular-nums">
                              {project.id}
                            </span>
                            <span className="text-[var(--label-tertiary)]">·</span>
                            <span className="text-[var(--label-secondary)] tabular-nums">
                              {project.skemaPembayaran === 'Bulanan' && project.retainer
                                ? `Kuota ${project.retainer.videoSelesaiBulanIni}/${project.retainer.kuotaVideoBulanan}`
                                : `Revisi ${project.revisiTerpakai}/${project.kuotaRevisi}`}
                            </span>
                          </div>
                          <Link
                            to={`/projects/${project.id}`}
                            className="block text-[14px] font-semibold text-[var(--label-primary)] hover:text-accent transition-colors truncate"
                          >
                            {project.judulProyek}
                          </Link>
                          <div className="text-xs text-[var(--label-secondary)] flex items-center gap-1.5 flex-wrap mt-0.5">
                            <span className="truncate">{client?.nama || 'Klien'}</span>
                            {vendorLabel && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-accent-soft text-accent text-xs font-medium truncate max-w-[160px]">
                                {vendorLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 max-w-[210px]">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <BillingSchemeBadge
                          scheme={project.skemaPembayaran}
                          compact
                        />
                      </div>
                      <div className="text-xs font-medium text-[var(--label-primary)] truncate mt-1">
                        {project.kategoriVideo}
                      </div>
                      <div className="text-xs text-[var(--label-tertiary)]">
                        {formatProjectSpecLabel(project)}
                      </div>
                    </td>

                    <td className="py-3.5 px-3">
                      <select
                        aria-label={`Status ${project.judulProyek}`}
                        value={project.status}
                        onChange={(e) =>
                          updateProjectStatus(
                            project.id,
                            e.target.value as ProductionStatus
                          )
                        }
                        className="min-h-[36px] rounded-[9px] liquid-btn-glass px-2.5 py-1 text-xs font-medium text-[var(--label-primary)]"
                      >
                        {PRODUCTION_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="text-[13px] font-medium text-[var(--label-primary)] tabular-nums">
                        {formatDateID(project.deadline)}
                      </div>
                      <div
                        className={`text-xs font-medium mt-0.5 tabular-nums ${
                          deadlineInfo.tone === 'overdue'
                            ? 'text-rose-600 dark:text-rose-400'
                            : deadlineInfo.tone === 'urgent'
                              ? 'text-[#B45309] dark:text-amber-400'
                              : 'text-[var(--label-tertiary)]'
                        }`}
                      >
                        {deadlineInfo.label}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 text-right whitespace-nowrap">
                      <div className="text-[13px] font-semibold text-[var(--label-primary)] tabular-nums">
                        {formatIDR(billing.primaryAmount)}
                        <span className="text-xs font-normal text-[var(--label-tertiary)]">
                          {billing.amountSuffix}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-end gap-1.5">
                        <PaymentStatusBadge
                          status={billing.paymentStatus}
                          compact
                        />
                      </div>
                    </td>

                    <td className="py-3.5 pl-2 pr-5 text-right">
                      <Link
                        to={`/projects/${project.id}`}
                        aria-label={`Buka detail ${project.judulProyek}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[9px] text-[var(--label-tertiary)] hover:bg-[var(--surface-well)] hover:text-[var(--label-primary)] transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" aria-hidden="true" strokeWidth={1.85} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
