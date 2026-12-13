export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const formatted = new Intl.NumberFormat('id-ID').format(Math.abs(safe));
  return safe < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formatDateID(dateStr?: string, options?: Intl.DateTimeFormatOptions): string {
  if (!dateStr) return '-';
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  }).format(parsed);
}

export function formatLongDateID(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function parseLocalDate(dateStr?: string): Date | null {
  if (!dateStr) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  const d = new Date(dateStr);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysUntilDeadline(deadlineStr?: string): number | null {
  const target = parseLocalDate(deadlineStr);
  if (!target) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function getDeadlineBadgeInfo(
  deadlineStr: string,
  isCompleted: boolean
): {
  label: string;
  tone: 'overdue' | 'urgent' | 'soon' | 'normal' | 'done';
} {
  if (isCompleted) {
    return { label: 'Selesai', tone: 'done' };
  }
  const days = getDaysUntilDeadline(deadlineStr);
  if (days === null) return { label: '-', tone: 'normal' };
  if (days < 0) {
    return { label: `Lewat ${Math.abs(days)} hari`, tone: 'overdue' };
  }
  if (days === 0) {
    return { label: 'Hari ini', tone: 'overdue' };
  }
  if (days <= 2) {
    return { label: `H-${days}`, tone: 'urgent' };
  }
  if (days <= 5) {
    return { label: `H-${days}`, tone: 'soon' };
  }
  return { label: `${days} hari lagi`, tone: 'normal' };
}

export function normalizeWhatsAppNumber(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

export function formatWhatsAppDisplay(wa: string): string {
  const clean = normalizeWhatsAppNumber(wa);
  if (!clean) return '-';
  if (clean.startsWith('62') && clean.length >= 10) {
    const rest = clean.slice(2);
    return `+62 ${rest.slice(0, 3)}-${rest.slice(3, 7)}-${rest.slice(7)}`;
  }
  return `+${clean}`;
}

export function generateNextId(prefix: string, existingIds: string[]): string {
  let maxNum = 0;
  for (const id of existingIds) {
    if (id.startsWith(prefix)) {
      const suffix = id.slice(prefix.length);
      const parsed = Number.parseInt(suffix, 10);
      if (!Number.isNaN(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
}
