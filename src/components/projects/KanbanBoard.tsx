import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Film } from 'lucide-react';
import {
  PRODUCTION_STATUSES,
  PRODUCTION_STATUS_META,
} from '../../constants/defaults';
import { useApp } from '../../context/AppContext';
import type { ProductionStatus, Project } from '../../types';
import { getProjectBillingOverview } from '../../utils/finance';
import { formatDateID, formatIDR, getDeadlineBadgeInfo } from '../../utils/format';
import { ClientAvatar } from '../ui/ClientAvatar';
import { LiquidCard } from '../ui/LiquidCard';
import { BillingSchemeBadge, PaymentStatusBadge } from '../ui/StatusBadge';

export function KanbanBoard({ projects }: { projects: Project[] }) {
  const { getClientById, updateProjectStatus } = useApp();

  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<ProductionStatus | null>(null);

  const handleDragStart = (e: React.DragEvent, projectId: string) => {
    setDraggedId(projectId);
    e.dataTransfer.setData('text/plain', projectId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, status: ProductionStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStatus !== status) {
      setDragOverStatus(status);
    }
  };

  const handleDrop = (e: React.DragEvent, targetStatus: ProductionStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggedId;
    setDraggedId(null);
    setDragOverStatus(null);
    if (!id) return;
    const project = projects.find((p) => p.id === id);
    if (project && project.status !== targetStatus) {
      updateProjectStatus(id, targetStatus);
    }
  };

  return (
    <div className="flex gap-3.5 sm:gap-4 overflow-x-auto pb-4 -mx-1 px-1 snap-x snap-mandatory">
      {PRODUCTION_STATUSES.map((status) => {
        const meta = PRODUCTION_STATUS_META[status];
        const colProjects = projects
          .filter((p) => p.status === status)
          .sort((a, b) => a.deadline.localeCompare(b.deadline));
        const isDropTarget = dragOverStatus === status;

        return (
          <div
            key={status}
            onDragOver={(e) => handleDragOver(e, status)}
            onDragLeave={() => {
              if (dragOverStatus === status) setDragOverStatus(null);
            }}
            onDrop={(e) => handleDrop(e, status)}
            className={`w-[84vw] sm:w-[300px] shrink-0 snap-start rounded-[20px] p-3 flex flex-col transition-all ${
              isDropTarget
                ? 'bg-emerald-500/12 border border-emerald-500/45 ring-2 ring-emerald-500/25'
                : 'liquid-glass-subtle'
            }`}
          >
            {/* Column Header */}
            <div className="flex items-center justify-between gap-2 px-1.5 pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className={`h-2.5 w-2.5 rounded-full shrink-0 shadow-sm ${meta.dot}`} />
                <h3 className="text-[13px] font-semibold text-[var(--label-primary)] truncate">
                  {status}
                </h3>
              </div>
              <span className="tabular-nums text-xs font-bold px-2.5 py-0.5 rounded-full bg-white/75 dark:bg-white/[0.12] text-[var(--label-secondary)] border border-white/80 dark:border-white/[0.14]">
                {colProjects.length}
              </span>
            </div>

            {/* Cards */}
            <div className="space-y-3 flex-1 min-h-[140px]">
              {colProjects.length === 0 ? (
                <div className="h-[110px] rounded-[20px] border border-dashed border-[var(--border-strong)] flex items-center justify-center text-xs text-[var(--label-tertiary)] px-4 text-center">
                  Tarik kartu ke tahap ini
                </div>
              ) : (
                colProjects.map((project) => {
                  const client = getClientById(project.clientId);
                  const billing = getProjectBillingOverview(project);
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

                  const deadlineColor =
                    deadlineInfo.tone === 'overdue'
                      ? 'text-rose-700 dark:text-rose-200 bg-rose-50/90 dark:bg-rose-500/20'
                      : deadlineInfo.tone === 'urgent'
                        ? 'text-[#B45309] dark:text-amber-200 bg-amber-50/90 dark:bg-amber-500/20'
                        : 'text-[var(--label-secondary)] bg-white/65 dark:bg-white/[0.09]';

                  return (
                    <LiquidCard
                      key={project.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, project.id)}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDragOverStatus(null);
                      }}
                      className={`group rounded-2xl p-3.5 transition-colors ${
                        draggedId === project.id ? 'opacity-50' : ''
                      }`}
                    >
                      <div>
                        {/* Top row */}
                        <div className="flex items-center justify-between gap-1.5 mb-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs font-semibold text-[var(--label-tertiary)] tabular-nums">
                              {project.id}
                            </span>
                            <BillingSchemeBadge
                              scheme={project.skemaPembayaran}
                              compact
                            />
                          </div>
                          <PaymentStatusBadge
                            status={billing.paymentStatus}
                            compact
                          />
                        </div>

                        {/* Semantic Link Title (Keyboard Accessible R-39/R-32) */}
                        <h4 className="text-[14px] font-semibold text-[var(--label-primary)] leading-snug line-clamp-2">
                          <Link
                            to={`/projects/${project.id}`}
                            className="hover:text-[var(--accent-emerald-text)] transition-colors rounded-sm"
                          >
                            {project.judulProyek}
                          </Link>
                        </h4>

                        {/* Client */}
                        <div className="mt-2.5 flex items-center gap-2 min-w-0">
                          <ClientAvatar
                            name={client?.nama || 'Klien'}
                            seed={client?.id || project.id}
                            photoUrl={client?.photoUrl}
                            size="sm"
                          />
                          <p className="text-xs font-medium text-[var(--label-secondary)] truncate">
                            {client?.nama || 'Klien'}
                            {(project.namaVendor || client?.namaTravel)
                              ? ` · ${project.namaVendor || client?.namaTravel}`
                              : ''}
                          </p>
                        </div>

                        {/* Category & Quota */}
                        <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--surface-well)] text-xs font-medium text-[var(--label-secondary)] max-w-full truncate">
                            <Film className="w-3 h-3 shrink-0" aria-hidden="true" strokeWidth={1.75} />
                            <span className="truncate">{project.kategoriVideo}</span>
                          </span>
                          {project.skemaPembayaran === 'Bulanan' && project.retainer && (
                            <span className="px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-500/20 text-teal-800 dark:text-teal-200 text-xs font-semibold tabular-nums">
                              {project.retainer.videoSelesaiBulanIni}/
                              {project.retainer.kuotaVideoBulanan} video
                            </span>
                          )}
                        </div>

                        {/* Progress bar */}
                        <div className="mt-3 h-1.5 w-full rounded-full bg-[var(--surface-well)] overflow-hidden">
                          <div
                            style={{ width: `${progressPct}%` }}
                            className="h-full rounded-full bg-accent-solid"
                          />
                        </div>

                        {/* Bottom Row: Deadline & Value */}
                        <div className="mt-3 pt-2.5 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums ${deadlineColor}`}
                          >
                            <Calendar className="w-3 h-3" aria-hidden="true" strokeWidth={1.75} />
                            {formatDateID(project.deadline, {
                              day: 'numeric',
                              month: 'short',
                            })}
                            {project.status !== 'Selesai / Arsip' &&
                              ` · ${deadlineInfo.label}`}
                          </span>
                          <span className="text-xs font-bold text-[var(--label-primary)] tabular-nums">
                            {formatIDR(billing.primaryAmount)}
                            <span className="font-normal text-[var(--label-tertiary)]">
                              {billing.amountSuffix}
                            </span>
                          </span>
                        </div>

                        {/* Quick Status Switcher (Keyboard alternative to Drag & Drop) */}
                        <div className="mt-2.5">
                          <select
                            aria-label={`Pindah status ${project.judulProyek}`}
                            value={project.status}
                            onChange={(e) =>
                              updateProjectStatus(
                                project.id,
                                e.target.value as ProductionStatus
                              )
                            }
                            className="w-full min-h-[44px] sm:min-h-[38px] rounded-[10px] liquid-input px-2.5 py-1.5 text-xs font-medium text-[var(--label-secondary)]"
                          >
                            {PRODUCTION_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                Tahap: {st}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </LiquidCard>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
