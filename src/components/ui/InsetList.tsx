import React from 'react';

export function InsetGroup({
  title,
  action,
  footer,
  children,
  className = '',
}: {
  title?: string;
  action?: React.ReactNode;
  footer?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      {(title || action) && (
        <div className="flex items-center justify-between px-1 mb-2.5">
          {title && (
            <h2 className="text-[13px] font-semibold text-[var(--label-secondary)] tracking-tight">
              {title}
            </h2>
          )}
          {action}
        </div>
      )}
      <div className="liquid-glass rounded-2xl overflow-hidden divide-y divide-[var(--border-hairline)]">
        {children}
      </div>
      {footer && (
        <p className="mt-2 px-1 text-xs text-[var(--label-tertiary)] leading-relaxed">
          {footer}
        </p>
      )}
    </section>
  );
}

export function InsetRow({
  label,
  sublabel,
  value,
  icon,
  onClick,
  className = '',
  alignTop = false,
}: {
  label: React.ReactNode;
  sublabel?: React.ReactNode;
  value?: React.ReactNode;
  icon?: React.ReactNode;
  onClick?: () => void;
  className?: string;
  alignTop?: boolean;
}) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full flex flex-col sm:flex-row ${alignTop ? 'sm:items-start' : 'sm:items-center'} justify-between gap-1.5 sm:gap-4 px-4 sm:px-5 py-3.5 text-left transition-colors ${
        onClick
          ? 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04] active:bg-black/[0.05] dark:active:bg-white/[0.07]'
          : ''
      } ${className}`}
    >
      <div className={`flex ${alignTop ? 'items-start' : 'items-center'} gap-3 min-w-0`}>
        {icon && <div className="shrink-0 text-[var(--label-secondary)]">{icon}</div>}
        <div className="min-w-0">
          <div className="text-[14px] font-medium text-[var(--label-primary)] leading-snug">
            {label}
          </div>
          {sublabel && (
            <div className="text-xs text-[var(--label-secondary)] mt-0.5 leading-snug">
              {sublabel}
            </div>
          )}
        </div>
      </div>
      {value !== undefined && (
        <div className="text-[14px] text-[var(--label-secondary)] flex items-center sm:justify-end gap-2 sm:text-right break-words sm:shrink-0">
          {value}
        </div>
      )}
    </Tag>
  );
}
