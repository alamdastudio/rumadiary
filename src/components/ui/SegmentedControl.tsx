import React from 'react';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId?: string;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
  fullWidth = false,
  className = '',
}: SegmentedControlProps<T>) {
  const paddingClass =
    size === 'sm' ? 'px-3 min-h-[36px] text-xs' : 'px-3.5 min-h-[38px] text-[13px]';

  return (
    <div
      role="tablist"
      className={`inline-flex max-w-full overflow-x-auto no-scrollbar items-center rounded-[11px] bg-[var(--surface-well)] p-1 border border-[var(--border-subtle)] ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(option.value)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-[8px] font-medium transition-colors duration-150 select-none whitespace-nowrap ${paddingClass} ${
              fullWidth ? 'flex-1' : ''
            } ${
              isActive
                ? 'bg-[var(--surface-solid)] text-[var(--label-primary)] font-semibold shadow-sm border border-[var(--border-subtle)]'
                : 'text-[var(--label-secondary)] hover:text-[var(--label-primary)] border border-transparent'
            }`}
          >
            {option.icon}
            <span>{option.label}</span>
            {typeof option.count === 'number' && (
              <span
                className={`tabular-nums text-xs px-1.5 py-0.5 rounded-full ${
                  isActive
                    ? 'bg-[var(--surface-well)] text-[var(--label-primary)]'
                    : 'text-[var(--label-tertiary)]'
                }`}
              >
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
