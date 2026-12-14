import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

interface SheetModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  variant?: 'sheet' | 'modal';
  maxWidthClass?: string;
  zIndexClass?: string;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  /** Overrides the default body padding/background (e.g. edge-to-edge document previews) */
  bodyClassName?: string;
  children: React.ReactNode;
}

export function SheetModal({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-xl',
  zIndexClass = 'z-50',
  headerActions,
  footer,
  bodyClassName = 'px-4 sm:px-6 py-4 sm:py-5 bg-[var(--surface-solid)]',
  children,
}: SheetModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className={`fixed inset-0 ${zIndexClass} flex items-center justify-center print:static print:block`}
        >
          {/* Dimmed Blur Scrim (2 of 2 allowed translucent materials) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="no-print fixed inset-0 bg-black/45 dark:bg-black/68 backdrop-blur-sm"
          />

          {/* Centered Spatial Apple Modal */}
          <div className="fixed inset-0 z-10 flex items-center justify-center p-2 sm:p-5 pointer-events-none print:static print:block print:p-0">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className={`pointer-events-auto w-full ${maxWidthClass} max-h-[92dvh] liquid-glass-strong rounded-[18px] sm:rounded-[22px] flex flex-col overflow-hidden print:max-h-none print:max-w-none print:rounded-none print:shadow-none print:border-0 print:bg-white print:overflow-visible`}
            >
              <div className="no-print shrink-0 flex items-start justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 bg-[var(--surface-solid)] border-b border-[var(--border-hairline)]">
                <div className="min-w-0 flex-1">
                  <h2 className="text-[16px] sm:text-[17px] font-semibold tracking-tight text-[var(--label-primary)] leading-snug break-words">
                    {title}
                  </h2>
                  {subtitle && (
                    <p className="text-xs text-[var(--label-secondary)] leading-relaxed break-words mt-0.5">
                      {subtitle}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {headerActions}
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup dialog"
                    className="h-11 w-11 sm:h-9 sm:w-9 rounded-[10px] liquid-btn-glass flex items-center justify-center text-[var(--label-secondary)]"
                  >
                    <X className="w-4 h-4" aria-hidden="true" strokeWidth={1.85} />
                  </button>
                </div>
              </div>

              <div className={`flex-1 overflow-y-auto overscroll-contain ${bodyClassName} print:overflow-visible print:p-0 print:bg-white`}>
                {children}
              </div>

              {footer && (
                <div className="no-print shrink-0 px-4 sm:px-6 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom,0px))] sm:py-4 bg-[var(--surface-secondary)] border-t border-[var(--border-hairline)]">
                  {footer}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
