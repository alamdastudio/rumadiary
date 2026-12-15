import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CalendarRange, ChevronRight } from 'lucide-react';
import { PRODUCTION_STATUSES } from '../../constants/defaults';
import { useApp } from '../../context/AppContext';
import type { Project } from '../../types';
import { getProjectBillingOverview } from '../../utils/finance';
import {
  formatDateID,
  formatIDR,
  getDaysUntilDeadline,
  getDeadlineBadgeInfo,
} from '../../utils/format';
import { sanitizeClientBrand } from '../../utils/invoiceShare';
import { formatProjectSpecLabel } from '../../utils/projectSpecs';
import { ClientAvatar } from '../ui/ClientAvatar';
import { EmptyState } from '../ui/EmptyState';
import {
  PaymentStatusBadge,
  ProductionStatusBadge,
} from '../ui/StatusBadge';

interface TimelineBucket {
  id: string;
  label: string;
  dotClass: string;
  projects: Project[];
  subtotal: number;
}

export function ProjectsTimelineView({ projects }: { projects: Project[] }) {
  const { getClientById } = useApp();

  const buckets = useMemo<TimelineBucket[]>(() => {
    const overdue: Project[] = [];
    const urgent: Project[] = [];
    const thisWeek: Project[] = [];
    const upcoming: Project[] = [];
    const done: Project[] = [];

    for (const p of projects) {
      if (p.status === 'Selesai / Arsip') {
        done.push(p);
        continue;
      }
      const daysLeft = getDaysUntilDeadline(p.deadline);
      if (daysLeft === null) {
        upcoming.push(p);
      } else if (daysLeft < 0) {
        overdue.push(p);
      } else if (daysLeft <= 1) {
        urgent.push(p);
      } else if (daysLeft <= 7) {
        thisWeek.push(p);
      } else {
        upcoming.push(p);
      }
    }

    const defs: Omit<TimelineBucket, 'subtotal'>[] = [
      {
        id: 'overdue',
        label: 'Lewat Tenggat',
        dotClass: 'bg-rose-500 ring-rose-500/20',
        projects: overdue,
      },
      {
        id: 'urgent',
        label: 'Hari Ini & Besok',
        dotClass: 'bg-amber-500 ring-amber-500/20',
        projects: urgent,
      },
      {
        id: 'week',
        label: 'Minggu Ini',
        dotClass: 'bg-[var(--accent-ring)] ring-[var(--accent-soft)]',
        projects: thisWeek,
      },
      {
        id: 'upcoming',
        label: 'Mendatang',
        dotClass: 'bg-slate-400 dark:bg-slate-500 ring-black/5 dark:ring-white/10',
        projects: upcoming,
      },
      {
        id: 'done',
        label: 'Selesai',
        dotClass: 'bg-emerald-500 ring-emerald-500/20',
        projects: done,
      },
    ];

    return defs
      .filter((b) => b.projects.length > 0)
      .map((b) => ({
        ...b,
        subtotal: b.projects.reduce(
          (sum, p) => sum + getProjectBillingOverview(p).primaryAmount,
          0
        ),
      }));
  }, [projects]);

  if (projects.length === 0) {
    return (
      <EmptyState
        icon={<CalendarRange className="w-5 h-5" aria-hidden="true" strokeWidth={1.75} />}
        title="Tidak ada proyek"
      />
    );
  }

  return (
    <div className="space-y-6">
      {buckets.map((bucket) => (
        <section key={bucket.id} className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 min-w-0">
              <span
                aria-hidden="true"
                className={`h-2.5 w-2.5 rounded-full ring-4 shrink-0 ${bucket.dotClass}`}
              />
              <h2 className="text-[13px] font-semibold text-[var(--label-primary)] truncate">
                {bucket.label}
              </h2>
              <span className="text-xs font-semibold text-[var(--label-secondary)] bg-[var(--surface-well)] px-2 py-0.5 rounded-full tabular-nums">
                {bucket.projects.length}
              </span>
            </div>
            <span className="text-xs font-semibold text-[var(--label-secondary)] tabular-nums shrink-0">
              {formatIDR(bucket.subtotal)}
            </span>
          </div>

          <div className="border-l-2 border-[var(--border-hairline)] ml-3 pl-4 sm:pl-6 space-y-3">
            {bucket.projects.map((project) => {
              const client = getClientById(project.clientId);
              const billing = getProjectBillingOverview(project);
              const vendorLabel = sanitizeClientBrand(
                project.namaVendor || client?.namaTravel
              );
              const deadlineInfo = getDeadlineBadgeInfo(
                project.deadline,
                project.status === 'Selesai / Arsip'
              );
              const stagePct =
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

              return (
                <div key={project.id} className="relative">
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[22px] sm:-left-[30px] top-5 h-3 w-3 rounded-full ring-4 border-2 border-[var(--bg-grouped)] ${bucket.dotClass}`}
                  />

                  <Link
                    to={`/projects/${project.id}`}
                    className="block liquid-glass rounded-2xl p-4 hover:border-[var(--border-strong)] transition-colors space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                      <div className="min-w-0 space-y-1.5 flex-1">
                        <div className="flex items-center gap-2 flex-wrap text-xs">
                          <span className="font-semibold text-[var(--label-primary)] bg-[var(--surface-well)] px-2.5 py-0.5 rounded-full tabular-nums">
                            {formatDateID(project.deadline, {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                          <span className="font-medium text-[var(--label-secondary)] tabular-nums">
                            {deadlineInfo.label}
                          </span>
                          <span className="text-[var(--label-tertiary)] tabular-nums">
                            · {project.id}
                          </span>
                        </div>

                        <div className="text-[15px] font-semibold text-[var(--label-primary)] leading-snug">
                          {project.judulProyek}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--label-secondary)]">
                          <ClientAvatar
                            name={client?.nama || 'Klien'}
                            seed={client?.id || project.id}
                            photoUrl={client?.photoUrl}
                            size="sm"
                          />
                          <span className="font-medium text-[var(--label-primary)]">
                            {client?.nama || 'Klien'}
                          </span>
                          {vendorLabel && (
                            <span className="px-2 py-0.5 rounded-full bg-accent-soft text-accent font-medium">
                              {vendorLabel}
                            </span>
                          )}
                          <span className="text-[var(--label-tertiary)]">
                            · {project.kategoriVideo} ({formatProjectSpecLabel(project)})
                          </span>
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0">
                        <div className="text-[14px] font-bold text-[var(--label-primary)] tabular-nums">
                          {formatIDR(billing.primaryAmount)}
                          {billing.amountSuffix && (
                            <span className="text-xs font-normal text-[var(--label-tertiary)]">
                              {billing.amountSuffix}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <ProductionStatusBadge status={project.status} compact />
                          <PaymentStatusBadge status={billing.paymentStatus} compact />
                          <ChevronRight
                            aria-hidden="true"
                            className="w-4 h-4 text-[var(--label-tertiary)] hidden sm:block"
                            strokeWidth={1.75}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Order-to-deadline span + stage progress */}
                    <div className="pt-2.5 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <span className="text-[var(--label-tertiary)] tabular-nums">
                        Mulai {formatDateID(project.tanggalOrder, { day: 'numeric', month: 'short' })} {'->'}{' '}
                        Deadline {formatDateID(project.deadline, { day: 'numeric', month: 'short' })}
                      </span>
                      <div className="flex items-center gap-2 w-full sm:w-44">
                        <div className="h-1.5 flex-1 rounded-full bg-[var(--surface-well)] overflow-hidden">
                          <div
                            style={{ width: `${stagePct}%` }}
                            className="h-full rounded-full bg-[var(--accent-ring)]"
                          />
                        </div>
                        <span className="font-semibold text-[var(--label-secondary)] tabular-nums w-9 text-right">
                          {stagePct}%
                        </span>
                      </div>
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
