import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { PRODUCTION_STATUS_META } from '../../constants/defaults';
import { useApp } from '../../context/AppContext';
import type { Project } from '../../types';
import { getProjectBillingOverview } from '../../utils/finance';
import {
  formatDateID,
  formatIDR,
  getTodayISO,
} from '../../utils/format';
import { sanitizeClientBrand } from '../../utils/invoiceShare';
import { ClientAvatar } from '../ui/ClientAvatar';
import { EmptyState } from '../ui/EmptyState';
import {
  PaymentStatusBadge,
  ProductionStatusBadge,
} from '../ui/StatusBadge';

const WEEKDAYS_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function toLocalISO(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function ProjectsCalendarView({ projects }: { projects: Project[] }) {
  const { getClientById } = useApp();
  const todayISO = getTodayISO();

  const [viewMonth, setViewMonth] = useState<{ year: number; month: number }>(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDateISO, setSelectedDateISO] = useState<string | null>(null);

  const projectsByDate = useMemo(() => {
    const map = new Map<string, Project[]>();
    for (const p of projects) {
      if (!p.deadline) continue;
      const list = map.get(p.deadline) ?? [];
      list.push(p);
      map.set(p.deadline, list);
    }
    return map;
  }, [projects]);

  const monthLabel = useMemo(() => {
    const dt = new Date(viewMonth.year, viewMonth.month, 1);
    return new Intl.DateTimeFormat('id-ID', {
      month: 'long',
      year: 'numeric',
    }).format(dt);
  }, [viewMonth.year, viewMonth.month]);

  const monthPrefix = `${viewMonth.year}-${String(viewMonth.month + 1).padStart(2, '0')}`;

  const monthProjects = useMemo(
    () =>
      projects
        .filter((p) => p.deadline?.startsWith(monthPrefix))
        .sort((a, b) => a.deadline.localeCompare(b.deadline)),
    [projects, monthPrefix]
  );

  // Monday-first grid (0 = Senin .. 6 = Minggu)
  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewMonth.year, viewMonth.month, 1);
    const daysInMonth = new Date(viewMonth.year, viewMonth.month + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7;

    const cells: ({ day: number; iso: string } | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: toLocalISO(viewMonth.year, viewMonth.month, d) });
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [viewMonth.year, viewMonth.month]);

  const goPrevMonth = () => {
    setSelectedDateISO(null);
    setViewMonth((prev) =>
      prev.month === 0
        ? { year: prev.year - 1, month: 11 }
        : { year: prev.year, month: prev.month - 1 }
    );
  };

  const goNextMonth = () => {
    setSelectedDateISO(null);
    setViewMonth((prev) =>
      prev.month === 11
        ? { year: prev.year + 1, month: 0 }
        : { year: prev.year, month: prev.month + 1 }
    );
  };

  const goToday = () => {
    const now = new Date();
    setViewMonth({ year: now.getFullYear(), month: now.getMonth() });
    setSelectedDateISO(todayISO);
  };

  if (projects.length === 0) {
    return (
      <EmptyState
        icon={<CalendarDays className="w-5 h-5" aria-hidden="true" strokeWidth={1.75} />}
        title="Tidak ada proyek"
      />
    );
  }

  const activeList = selectedDateISO
    ? projectsByDate.get(selectedDateISO) ?? []
    : monthProjects;

  return (
    <div className="space-y-4">
      {/* Month Navigation Header */}
      <div className="liquid-glass rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[16px] sm:text-[18px] font-bold text-[var(--label-primary)] capitalize leading-tight">
            {monthLabel}
          </h2>
          <p className="text-xs text-[var(--label-secondary)] tabular-nums mt-0.5">
            {monthProjects.length} proyek pada bulan ini
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Bulan sebelumnya"
            className="h-11 w-11 sm:h-9 sm:w-9 rounded-[10px] liquid-btn-glass flex items-center justify-center text-[var(--label-primary)]"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" strokeWidth={1.9} />
          </button>
          <button
            type="button"
            onClick={goToday}
            className="min-h-[44px] sm:min-h-[36px] px-3.5 rounded-[10px] liquid-btn-glass text-xs font-semibold text-[var(--label-primary)]"
          >
            Hari Ini
          </button>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Bulan berikutnya"
            className="h-11 w-11 sm:h-9 sm:w-9 rounded-[10px] liquid-btn-glass flex items-center justify-center text-[var(--label-primary)]"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" strokeWidth={1.9} />
          </button>
        </div>
      </div>

      {/* Desktop Calendar Grid */}
      <div className="hidden md:block liquid-glass rounded-2xl overflow-hidden">
        <div className="grid grid-cols-7 border-b border-[var(--border-hairline)] bg-[var(--surface-secondary)]">
          {WEEKDAYS_ID.map((day) => (
            <div
              key={day}
              className="py-2.5 text-center text-xs font-semibold text-[var(--label-secondary)]"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-[var(--border-hairline)]">
          {calendarCells.map((cell, idx) => {
            if (!cell) {
              return (
                <div
                  key={`empty-${idx}`}
                  className="min-h-[112px] bg-[var(--surface-secondary)]/55"
                />
              );
            }

            const dayItems = projectsByDate.get(cell.iso) ?? [];
            const isToday = cell.iso === todayISO;
            const isSelected = cell.iso === selectedDateISO;

            return (
              <div
                key={cell.iso}
                className={`min-h-[112px] p-2 flex flex-col gap-1.5 transition-colors ${
                  isSelected
                    ? 'bg-accent-soft'
                    : isToday
                      ? 'bg-[var(--surface-well)]/75'
                      : 'bg-transparent'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedDateISO((prev) =>
                        prev === cell.iso ? null : cell.iso
                      )
                    }
                    className={`h-7 min-w-[28px] px-1.5 rounded-full text-xs font-semibold tabular-nums transition-colors ${
                      isToday
                        ? 'bg-accent-solid text-white'
                        : isSelected
                          ? 'ring-2 ring-[var(--accent-ring)] text-accent'
                          : 'text-[var(--label-primary)] hover:bg-[var(--surface-well)]'
                    }`}
                  >
                    {cell.day}
                  </button>
                  {dayItems.length > 0 && (
                    <span className="text-[11px] font-medium text-[var(--label-tertiary)] tabular-nums">
                      {dayItems.length}
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  {dayItems.slice(0, 3).map((project) => {
                    const meta = PRODUCTION_STATUS_META[project.status];
                    return (
                      <Link
                        key={project.id}
                        to={`/projects/${project.id}`}
                        title={project.judulProyek}
                        className="flex items-center gap-1.5 px-2 py-1 rounded-[7px] bg-[var(--surface-solid)] border border-[var(--border-subtle)] hover:border-[var(--accent-ring)] text-[11px] font-medium text-[var(--label-primary)] transition-colors min-w-0"
                      >
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 rounded-full shrink-0 ${meta.dot}`}
                        />
                        <span className="truncate">{project.judulProyek}</span>
                      </Link>
                    );
                  })}
                  {dayItems.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setSelectedDateISO(cell.iso)}
                      className="w-full text-left px-1.5 text-[11px] font-semibold text-accent hover:underline"
                    >
                      +{dayItems.length - 3} lainnya
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile Compact 7-Column Calendar */}
      <div className="md:hidden liquid-glass rounded-2xl p-3 space-y-2">
        <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-[var(--label-secondary)] pb-1">
          {WEEKDAYS_ID.map((day) => (
            <div key={day}>{day}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((cell, idx) => {
            if (!cell) return <div key={`m-empty-${idx}`} className="min-h-[44px]" />;

            const dayItems = projectsByDate.get(cell.iso) ?? [];
            const isToday = cell.iso === todayISO;
            const isSelected = cell.iso === selectedDateISO;

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() =>
                  setSelectedDateISO((prev) => (prev === cell.iso ? null : cell.iso))
                }
                aria-label={`${cell.day} ${monthLabel}${dayItems.length ? `, ${dayItems.length} proyek` : ''}`}
                aria-pressed={isSelected}
                className={`min-h-[44px] rounded-[10px] flex flex-col items-center justify-center gap-1 text-xs font-semibold tabular-nums transition-colors ${
                  isSelected
                    ? 'bg-accent-solid text-white shadow-sm'
                    : isToday
                      ? 'bg-accent-soft text-accent ring-1 ring-[var(--accent-ring)]'
                      : dayItems.length > 0
                        ? 'bg-[var(--surface-well)] text-[var(--label-primary)]'
                        : 'text-[var(--label-secondary)]'
                }`}
              >
                <span>{cell.day}</span>
                {dayItems.length > 0 && (
                  <span className="flex items-center gap-0.5" aria-hidden="true">
                    {dayItems.slice(0, 3).map((p) => (
                      <span
                        key={p.id}
                        className={`h-1.5 w-1.5 rounded-full ${
                          isSelected
                            ? 'bg-white'
                            : PRODUCTION_STATUS_META[p.status].dot
                        }`}
                      />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day or Monthly Agenda List */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <h3 className="text-[13px] font-semibold text-[var(--label-secondary)]">
            {selectedDateISO
              ? `Deadline ${formatDateID(selectedDateISO)}`
              : `Daftar Deadline ${monthLabel}`}
          </h3>
          {selectedDateISO && (
            <button
              type="button"
              onClick={() => setSelectedDateISO(null)}
              className="text-xs font-semibold text-accent hover:underline"
            >
              Semua bulan ini
            </button>
          )}
        </div>

        {activeList.length === 0 ? (
          <div className="liquid-glass rounded-2xl px-4 py-8 text-center text-xs text-[var(--label-secondary)]">
            Tidak ada deadline pada tanggal ini.
          </div>
        ) : (
          <div className="space-y-2.5">
            {activeList.map((project) => {
              const client = getClientById(project.clientId);
              const billing = getProjectBillingOverview(project);
              const vendorLabel = sanitizeClientBrand(
                project.namaVendor || client?.namaTravel
              );

              return (
                <Link
                  key={project.id}
                  to={`/projects/${project.id}`}
                  className="block liquid-glass rounded-2xl p-3.5 sm:p-4 hover:border-[var(--border-strong)] transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <ClientAvatar
                        name={client?.nama || 'Klien'}
                        seed={client?.id || project.id}
                        photoUrl={client?.photoUrl}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-[var(--label-primary)] truncate">
                          {project.judulProyek}
                        </div>
                        <div className="text-xs text-[var(--label-secondary)] truncate">
                          {client?.nama || 'Klien'}
                          {vendorLabel ? ` · ${vendorLabel}` : ''} ·{' '}
                          {formatDateID(project.deadline, {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                      <div className="flex items-center gap-1.5">
                        <ProductionStatusBadge status={project.status} compact />
                        <PaymentStatusBadge status={billing.paymentStatus} compact />
                      </div>
                      <span className="text-[13px] font-bold text-[var(--label-primary)] tabular-nums">
                        {formatIDR(billing.primaryAmount)}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
