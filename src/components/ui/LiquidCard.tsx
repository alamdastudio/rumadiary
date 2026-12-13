import React from 'react';

interface LiquidCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'strong' | 'hero';
  interactive?: boolean;
  children: React.ReactNode;
}

/**
 * Clean dimensional Apple surface container.
 * Uses solid crisp surfaces with precision hairline borders instead of
 * stacked blur/glow effects so foreground typography stays sharp.
 */
export function LiquidCard({
  variant = 'default',
  interactive = false,
  className = '',
  children,
  ...rest
}: LiquidCardProps) {
  const variantClass =
    variant === 'hero'
      ? 'bg-[#12151B] text-white border border-white/12 shadow-[var(--shadow-elevated)]'
      : variant === 'strong'
        ? 'liquid-glass-strong'
        : 'liquid-glass';

  const interactiveClass = interactive
    ? 'transition-transform duration-150 ease-out hover:-translate-y-0.5'
    : '';

  return (
    <div
      className={`${variantClass} ${interactiveClass} overflow-hidden ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
