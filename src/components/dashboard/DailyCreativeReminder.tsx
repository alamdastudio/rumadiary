import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Plus,
  Quote,
  Receipt,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  DAILY_CREATIVE_MOTIVATIONS,
  getDailyMotivationIndex,
  getTimeOfDayCreativePrompt,
} from '../../constants/dailyMotivation';
import type { InvoiceRecord, Project } from '../../types';
import { getDaysUntilDeadline, getTodayISO } from '../../utils/format';

interface PersonalDailyTask {
  id: string;
  text: string;
  done: boolean;
}

const DAILY_FOCUS_PREFIX = 'alamda_daily_focus_';

function loadTodayTasks(todayISO: string): PersonalDailyTask[] {
  try {
    const raw = localStorage.getItem(`${DAILY_FOCUS_PREFIX}${todayISO}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PersonalDailyTask =>
        item &&
        typeof item.id === 'string' &&
        typeof item.text === 'string' &&
        typeof item.done === 'boolean'
    );
  } catch {
    return [];
  }
}

function saveTodayTasks(todayISO: string, tasks: PersonalDailyTask[]) {
  try {
    localStorage.setItem(`${DAILY_FOCUS_PREFIX}${todayISO}`, JSON.stringify(tasks));
  } catch {
    // ignore quota errors
  }
}

interface DailyMotivationPulseProps {
  variant?: 'default' | 'hero-mobile';
}

/**
 * Editorial Daily Life, Wisdom & Human Spirit Quote Card.
 * Curated quotes from philosophers, thinkers, and Nusantara figures
 * with clean attribution and grounded daily reflection.
 */
export function DailyMotivationPulse({ variant = 'default' }: DailyMotivationPulseProps) {
  const [offset, setOffset] = useState(0);
  const [showTip, setShowTip] = useState(variant !== 'hero-mobile');
  const baseIndex = useMemo(() => getDailyMotivationIndex(), []);
  const current =
    DAILY_CREATIVE_MOTIVATIONS[
      (baseIndex + offset) % DAILY_CREATIVE_MOTIVATIONS.length
    ];
  const phase = useMemo(() => getTimeOfDayCreativePrompt(), []);

  if (variant === 'hero-mobile') {
    return (
      <div className="liquid-glass rounded-[20px] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-accent-soft text-accent text-xs font-semibold min-w-0">
            <Quote className="w-3.5 h-3.5 shrink-0" aria-hidden="true" strokeWidth={2} />
            <span className="truncate">{current.tag}</span>
          </div>

          <button
            type="button"
            onClick={() => setOffset((n) => n + 1)}
            aria-label="Ganti kutipan penyemangat hari ini"
            className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-[10px] liquid-btn-glass text-xs font-semibold text-[var(--label-secondary)] hover:text-[var(--label-primary)] shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.9} />
            <span>Kutipan Lain</span>
          </button>
        </div>

        <blockquote className="space-y-1.5">
          <p className="text-[15px] font-semibold tracking-[-0.015em] text-[var(--label-primary)] leading-relaxed">
            "{current.quote}"
          </p>
          <footer className="text-xs font-medium text-[var(--label-secondary)]">
            <strong className="text-[var(--label-primary)] font-semibold">
              {current.author}
            </strong>{' '}
            · {current.role}
          </footer>
        </blockquote>

        {showTip ? (
          <div className="flex items-start gap-2 rounded-xl bg-[var(--surface-well)] px-3 py-2.5 text-xs text-[var(--label-secondary)] leading-relaxed">
            <Compass
              className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5"
              aria-hidden="true"
              strokeWidth={2}
            />
            <span>
              <strong className="text-[var(--label-primary)]">Refleksi hari ini:</strong>{' '}
              {current.actionTip}
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowTip(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--label-secondary)] hover:text-accent transition-colors"
          >
            <Compass className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" strokeWidth={2} />
            <span>Baca refleksi penyemangat hari ini</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="liquid-glass rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-accent-soft text-accent text-xs font-semibold">
            <Quote className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2} />
            <span>{current.tag}</span>
          </span>
          <span className="text-xs font-medium text-[var(--label-tertiary)] truncate">
            {phase.phaseLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setOffset((n) => n + 1)}
          aria-label="Ganti kutipan penyemangat hari ini"
          className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-[10px] liquid-btn-glass text-xs font-semibold text-[var(--label-secondary)] hover:text-[var(--label-primary)] shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.9} />
          <span>Kutipan Lain</span>
        </button>
      </div>

      <blockquote className="space-y-1">
        <p className="text-[15px] font-semibold text-[var(--label-primary)] leading-relaxed">
          "{current.quote}"
        </p>
        <footer className="text-xs font-medium text-[var(--label-secondary)]">
          <strong className="text-[var(--label-primary)] font-semibold">
            {current.author}
          </strong>{' '}
          · {current.role}
        </footer>
      </blockquote>

      <div className="flex items-start gap-2 rounded-xl bg-[var(--surface-well)] px-3 py-2 text-xs text-[var(--label-secondary)] leading-relaxed">
        <Compass
          className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5"
          aria-hidden="true"
          strokeWidth={2}
        />
        <span>
          <strong className="text-[var(--label-primary)]">Refleksi hari ini:</strong>{' '}
          {current.actionTip}
        </span>
      </div>
    </div>
  );
}

interface DailyStudioReminderCardProps {
  projects: Project[];
  invoices: InvoiceRecord[];
}

interface SmartReminderItem {
  id: string;
  label: string;
  sublabel: string;
  href: string;
  tone: 'urgent' | 'accent' | 'neutral';
}

/**
 * Interactive Daily Studio Reminder & Personal Focus Checklist.
 * Combines live workspace nudges (deadlines, revisions, unpaid invoices)
 * with a persistent daily personal checklist so every work session stays
 * active, positive, and well-structured.
 */
export function DailyStudioReminderCard({
  projects,
  invoices,
}: DailyStudioReminderCardProps) {
  const todayISO = useMemo(() => getTodayISO(), []);
  const phase = useMemo(() => getTimeOfDayCreativePrompt(), []);
  const [tasks, setTasks] = useState<PersonalDailyTask[]>(() =>
    loadTodayTasks(todayISO)
  );
  const [draft, setDraft] = useState('');

  useEffect(() => {
    saveTodayTasks(todayISO, tasks);
  }, [todayISO, tasks]);

  const smartReminders = useMemo<SmartReminderItem[]>(() => {
    const list: SmartReminderItem[] = [];
    const active = projects.filter((p) => p.status !== 'Selesai / Arsip');

    const urgentProjects = active
      .filter((p) => {
        const days = getDaysUntilDeadline(p.deadline);
        return days !== null && days <= 2;
      })
      .sort((a, b) => a.deadline.localeCompare(b.deadline));

    if (urgentProjects.length > 0) {
      const top = urgentProjects[0];
      const days = getDaysUntilDeadline(top.deadline) ?? 0;
      list.push({
        id: `urgent-${top.id}`,
        label: `Prioritaskan "${top.judulProyek}"`,
        sublabel:
          days < 0
            ? `Tenggat lewat ${Math.abs(days)} hari. Selesaikan langkah utama sekarang.`
            : days === 0
              ? 'Jatuh tempo hari ini. Kunci finalisasi & kirim ke klien.'
              : `Jatuh tempo H-${days}. Fokuskan 1 sesi kerja tanpa distraksi.`,
        href: `/projects/${top.id}`,
        tone: 'urgent',
      });
    }

    const revisionProjects = active.filter((p) => p.status === 'Revisi');
    if (revisionProjects.length > 0) {
      const rev = revisionProjects[0];
      list.push({
        id: `rev-${rev.id}`,
        label: `Tuntaskan revisi "${rev.judulProyek}"`,
        sublabel: `${revisionProjects.length} proyek dalam tahap revisi. Eksekusi poin penting agar cepat ACC.`,
        href: `/projects/${rev.id}`,
        tone: 'accent',
      });
    }

    const unpaidInvoices = invoices.filter((i) => i.status !== 'Lunas');
    if (unpaidInvoices.length > 0) {
      const firstInv = unpaidInvoices[0];
      list.push({
        id: `inv-${firstInv.id}`,
        label: `Kirim / follow up tagihan ${firstInv.klienNama}`,
        sublabel: `${unpaidInvoices.length} invoice klien aktif menunggu pelunasan. Unduh PDF & kirim draft pesan.`,
        href: '/invoices',
        tone: 'accent',
      });
    }

    if (list.length === 0) {
      list.push({
        id: 'proactive-portfolio',
        label: 'Waktu tepat untuk merawat portofolio & ide kreatif baru',
        sublabel:
          'Antrean mendesak sedang bersih. Siapkan 1 karya terbaik untuk etalase atau cek target di Database Keuangan.',
        href: '/finance',
        tone: 'neutral',
      });
    }

    return list.slice(0, 3);
  }, [projects, invoices]);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    setTasks((prev) => [
      ...prev,
      {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: cleaned,
        done: false,
      },
    ]);
    setDraft('');
  };

  const toggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const removeTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const doneCount = tasks.filter((t) => t.done).length;
  const pctDone =
    tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  return (
    <section className="liquid-glass rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--label-primary)]">
            Reminder & Fokus Harian
          </h2>
          <p className="text-xs text-[var(--label-secondary)] mt-0.5">
            {phase.guidance}
          </p>
        </div>

        {tasks.length > 0 && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent-soft text-accent text-xs font-semibold tabular-nums">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2} />
            <span>
              {doneCount}/{tasks.length} selesai
            </span>
          </span>
        )}
      </div>

      {/* Live Workspace Smart Reminders */}
      <div className="space-y-2">
        {smartReminders.map((item) => (
          <Link
            key={item.id}
            to={item.href}
            className="flex items-start gap-3 rounded-xl bg-[var(--surface-secondary)] hover:bg-[var(--surface-well)] border border-[var(--border-subtle)] px-3.5 py-3 transition-colors"
          >
            <span
              className={`mt-0.5 h-7 w-7 rounded-[9px] flex items-center justify-center shrink-0 ${
                item.tone === 'urgent'
                  ? 'bg-amber-500/15 text-[#B45309] dark:text-[#FBBF24]'
                  : 'bg-accent-soft text-accent'
              }`}
              aria-hidden="true"
            >
              {item.id.startsWith('inv-') ? (
                <Receipt className="w-4 h-4" strokeWidth={1.9} />
              ) : (
                <Clock className="w-4 h-4" strokeWidth={1.9} />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold text-[var(--label-primary)] leading-snug">
                {item.label}
              </div>
              <div className="text-xs text-[var(--label-secondary)] mt-0.5 leading-relaxed">
                {item.sublabel}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Interactive Personal Daily Checklist */}
      <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--label-secondary)]">
            Target Pribadi Hari Ini
          </span>
          {tasks.length > 0 && (
            <span className="text-xs font-semibold text-accent tabular-nums">
              {pctDone}%
            </span>
          )}
        </div>

        {tasks.length > 0 && (
          <div className="h-1.5 w-full rounded-full bg-[var(--surface-well)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent-ring)] transition-[width] duration-300"
              style={{ width: `${pctDone}%` }}
            />
          </div>
        )}

        <form onSubmit={handleAddTask} className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Tambah pengingat harian (cth. Backup footage, upload reel)..."
            aria-label="Tambah pengingat harian pribadi"
            className="flex-1 min-w-0 min-h-[42px] rounded-[10px] liquid-input px-3.5 py-2 text-[14px] sm:text-[13px] placeholder:text-[var(--label-tertiary)]"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="Tambahkan target harian"
            className="min-h-[42px] px-3.5 rounded-[10px] liquid-btn-primary inline-flex items-center gap-1.5 text-xs font-semibold shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" strokeWidth={2.2} />
            <span>Tambah</span>
          </button>
        </form>

        {tasks.length > 0 ? (
          <ul className="space-y-1.5">
            {tasks.map((task) => (
              <li
                key={task.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)] px-3 py-2"
              >
                <button
                  type="button"
                  onClick={() => toggleTask(task.id)}
                  aria-pressed={task.done}
                  className="flex items-center gap-2.5 min-w-0 flex-1 text-left py-0.5"
                >
                  <span
                    aria-hidden="true"
                    className={`h-5 w-5 rounded-[6px] border flex items-center justify-center shrink-0 transition-colors ${
                      task.done
                        ? 'bg-accent-solid border-transparent text-white'
                        : 'border-[var(--border-strong)] bg-[var(--surface-solid)]'
                    }`}
                  >
                    {task.done && <Check className="w-3.5 h-3.5" strokeWidth={2.6} />}
                  </span>
                  <span
                    className={`text-[13px] leading-snug break-words ${
                      task.done
                        ? 'line-through text-[var(--label-tertiary)]'
                        : 'text-[var(--label-primary)] font-medium'
                    }`}
                  >
                    {task.text}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => removeTask(task.id)}
                  aria-label={`Hapus pengingat ${task.text}`}
                  className="h-11 w-11 sm:h-8 sm:w-8 rounded-[10px] sm:rounded-[8px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-[var(--label-tertiary)] hover:text-rose-600 dark:hover:text-rose-400 flex items-center justify-center shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.8} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-[var(--label-tertiary)] leading-relaxed">
            Catat 1 hingga 3 target kecil hari ini agar ritme kreatif tetap aktif dan terukur.
          </p>
        )}

        {tasks.length > 0 && doneCount === tasks.length && (
          <div className="rounded-xl bg-accent-soft px-3.5 py-2.5 text-xs font-semibold text-accent">
            Semua target hari ini sudah selesai.
          </div>
        )}
      </div>
    </section>
  );
}
