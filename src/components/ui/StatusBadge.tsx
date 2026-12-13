import {
  BILLING_SCHEME_META,
  PAYMENT_STATUS_META,
  PRODUCTION_STATUS_META,
} from '../../constants/defaults';
import type {
  BillingScheme,
  PaymentStatus,
  ProductionStatus,
  SubscriptionStatus,
} from '../../types';

export function ProductionStatusBadge({
  status,
  compact = false,
}: {
  status: ProductionStatus;
  compact?: boolean;
}) {
  const meta = PRODUCTION_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap text-xs ${meta.bg} ${meta.text} ${meta.border} ${
        compact ? 'px-2.5 py-0.5' : 'px-3 py-1'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${meta.dot}`} aria-hidden="true" />
      <span>{compact ? meta.shortLabel : status}</span>
    </span>
  );
}

export function PaymentStatusBadge({
  status,
  compact = false,
}: {
  status: PaymentStatus;
  compact?: boolean;
}) {
  const meta = PAYMENT_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap text-xs ${meta.bg} ${meta.text} ${meta.border} ${
        compact ? 'px-2.5 py-0.5' : 'px-3 py-1'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${meta.dot}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function BillingSchemeBadge({
  scheme,
  compact = false,
}: {
  scheme: BillingScheme;
  compact?: boolean;
}) {
  const meta = BILLING_SCHEME_META[scheme] || BILLING_SCHEME_META['Per-Proyek'];
  return (
    <span
      className={`inline-flex items-center rounded-full border font-semibold whitespace-nowrap text-xs ${meta.bg} ${meta.text} ${meta.border} ${
        compact ? 'px-2 py-0.5' : 'px-2.5 py-0.5'
      }`}
    >
      {meta.label}
    </span>
  );
}

export function SubscriptionStatusBadge({
  status,
}: {
  status: SubscriptionStatus;
}) {
  const styles =
    status === 'Aktif'
      ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/25'
      : status === 'Jeda'
        ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/25'
        : 'bg-zinc-100 dark:bg-white/[0.08] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-white/[0.1]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-semibold ${styles}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'Aktif'
            ? 'bg-emerald-500'
            : status === 'Jeda'
              ? 'bg-amber-500'
              : 'bg-zinc-400'
        }`}
        aria-hidden="true"
      />
      <span>{status}</span>
    </span>
  );
}
