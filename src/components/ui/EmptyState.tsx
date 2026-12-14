import React from 'react';

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="liquid-glass rounded-2xl px-6 py-12 text-center flex flex-col items-center">
      <div className="h-12 w-12 rounded-xl bg-[var(--surface-well)] text-[var(--label-secondary)] flex items-center justify-center mb-3">
        {icon}
      </div>
      <h3 className="text-[15px] font-semibold text-[var(--label-primary)]">
        {title}
      </h3>
      {description && (
        <p className="mt-1 text-[13px] text-[var(--label-secondary)] max-w-sm leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
