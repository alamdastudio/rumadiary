import { useEffect, useState } from 'react';
import { Clock, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const DAYS_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function getPhaseTag(hour: number): string {
  if (hour < 11) return 'Pagi';
  if (hour < 15) return 'Siang';
  if (hour < 18) return 'Sore';
  return 'Malam';
}

function formatClockParts(now: Date) {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const dateStr = `${DAYS_SHORT[now.getDay()]}, ${now.getDate()} ${MONTHS_SHORT[now.getMonth()]}`;
  const phase = getPhaseTag(now.getHours());
  return { hh, mm, ss, dateStr, phase };
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface StudioClockProps {
  variant?: 'sidebar' | 'sidebar-compact' | 'mobile-pill' | 'mobile-inline' | 'inline';
}

/**
 * Live real-time Studio Clock with optional quick Focus Session timer (25m / 50m)
 * so the studio owner always stays aware of time without losing flow.
 */
export function StudioClock({ variant = 'sidebar' }: StudioClockProps) {
  const { showToast } = useApp();
  const [now, setNow] = useState(() => new Date());
  const [timerOpen, setTimerOpen] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [remainingSec, setRemainingSec] = useState(0);
  const [selectedMins, setSelectedMins] = useState(25);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          showToast(
            `Sesi fokus ${selectedMins} menit selesai! Istirahat mata sejenak 5 menit.`,
            'success'
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, selectedMins, showToast]);

  const { hh, mm, ss, dateStr, phase } = formatClockParts(now);

  if (variant === 'inline') {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-accent-soft text-accent text-xs font-semibold tabular-nums"
        aria-label={`Jam saat ini ${hh}:${mm}:${ss}`}
      >
        <Clock className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2} />
        <span>
          {hh}:{mm}:{ss}
        </span>
      </span>
    );
  }

  if (variant === 'mobile-inline') {
    return (
      <span
        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--label-secondary)] tabular-nums leading-tight"
        aria-label={`Jam saat ini ${hh}:${mm}, ${phase}`}
      >
        <span className="font-semibold text-accent">
          {hh}:{mm}
        </span>
        <span aria-hidden="true">·</span>
        <span>{phase}</span>
      </span>
    );
  }

  if (variant === 'mobile-pill') {
    return (
      <div
        className="inline-flex items-center gap-1 px-2.5 h-9 rounded-[9px] bg-[var(--surface-well)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--label-primary)] tabular-nums shrink-0"
        aria-label={`Jam ${hh}:${mm}`}
        title={`${dateStr} · ${hh}:${mm}:${ss}`}
      >
        <Clock className="w-3.5 h-3.5 text-accent" aria-hidden="true" strokeWidth={2} />
        <span>
          {hh}:{mm}
        </span>
      </div>
    );
  }

  if (variant === 'sidebar-compact') {
    return (
      <div
        title={`${dateStr} · ${hh}:${mm}:${ss} (${phase})`}
        aria-label={`Jam ${hh}:${mm}`}
        className="w-11 py-1.5 rounded-[10px] bg-[var(--surface-well)] border border-[var(--border-subtle)] flex flex-col items-center justify-center text-center tabular-nums"
      >
        <span className="text-xs font-bold text-[var(--label-primary)] leading-tight">
          {hh}
        </span>
        <span className="text-xs font-bold text-accent leading-tight">
          {mm}
        </span>
      </div>
    );
  }

  const startPreset = (mins: number) => {
    setSelectedMins(mins);
    setRemainingSec(mins * 60);
    setTimerRunning(true);
  };

  return (
    <div className="rounded-[14px] bg-[var(--surface-well)] border border-[var(--border-subtle)] p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-baseline gap-1 tabular-nums leading-none">
            <span className="text-[20px] font-bold tracking-tight text-[var(--label-primary)]">
              {hh}:{mm}
            </span>
            <span className="text-xs font-semibold text-accent">{ss}</span>
          </div>
          <div className="mt-1 text-xs font-medium text-[var(--label-secondary)] truncate">
            {dateStr} · {phase}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setTimerOpen((v) => !v)}
          aria-expanded={timerOpen}
          aria-label="Buka pengingat sesi fokus"
          title="Timer Fokus"
          className={`h-11 w-11 sm:h-9 sm:w-9 rounded-[10px] flex items-center justify-center shrink-0 transition-colors ${
            timerRunning || timerOpen
              ? 'bg-accent-soft text-accent'
              : 'liquid-btn-glass text-[var(--label-secondary)] hover:text-[var(--label-primary)]'
          }`}
        >
          <Timer className="w-4 h-4" aria-hidden="true" strokeWidth={1.9} />
        </button>
      </div>

      {/* Live active countdown badge even when controls are collapsed */}
      {!timerOpen && remainingSec > 0 && (
        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--border-subtle)] text-xs tabular-nums">
          <span className="font-semibold text-accent">
            Fokus {formatCountdown(remainingSec)}
          </span>
          <button
            type="button"
            onClick={() => setTimerRunning((r) => !r)}
            className="font-semibold text-[var(--label-secondary)] hover:text-[var(--label-primary)]"
          >
            {timerRunning ? 'Jeda' : 'Lanjut'}
          </button>
        </div>
      )}

      {/* Expandable Focus Timer Bar */}
      {timerOpen && (
        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
          {remainingSec > 0 ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[15px] font-bold text-accent tabular-nums">
                {formatCountdown(remainingSec)}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  aria-label={timerRunning ? 'Jeda timer' : 'Lanjutkan timer'}
                  className="h-11 w-11 sm:h-8 sm:w-8 rounded-[10px] sm:rounded-[8px] liquid-btn-glass flex items-center justify-center text-[var(--label-primary)]"
                >
                  {timerRunning ? (
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2} />
                  ) : (
                    <Play className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2} />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setRemainingSec(0);
                  }}
                  aria-label="Reset timer fokus"
                  className="h-11 w-11 sm:h-8 sm:w-8 rounded-[10px] sm:rounded-[8px] liquid-btn-glass flex items-center justify-center text-[var(--label-secondary)]"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2} />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => startPreset(25)}
                className="flex-1 py-1.5 rounded-[8px] liquid-btn-glass text-xs font-semibold text-[var(--label-primary)]"
              >
                Fokus 25m
              </button>
              <button
                type="button"
                onClick={() => startPreset(50)}
                className="flex-1 py-1.5 rounded-[8px] liquid-btn-glass text-xs font-semibold text-[var(--label-primary)]"
              >
                Fokus 50m
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
