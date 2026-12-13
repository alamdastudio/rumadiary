import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  return (
    <div className="no-print fixed bottom-24 lg:bottom-6 right-4 sm:right-6 z-[70] flex flex-col gap-2 items-end pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.button
            key={toast.id}
            type="button"
            onClick={() => dismissToast(toast.id)}
            initial={{ opacity: 0, y: 16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 460, damping: 30 }}
            className="pointer-events-auto flex items-center gap-2.5 px-4 py-2.5 rounded-[14px] bg-[#16181D] dark:bg-[#232732] text-white text-[13px] font-medium shadow-[var(--shadow-elevated)] border border-white/14 cursor-pointer"
          >
            {toast.tone === 'success' && (
              <CheckCircle2
                className="w-4 h-4 text-emerald-400 shrink-0"
                strokeWidth={1.75}
              />
            )}
            {toast.tone === 'error' && (
              <AlertCircle
                className="w-4 h-4 text-rose-400 shrink-0"
                strokeWidth={1.75}
              />
            )}
            {(!toast.tone || toast.tone === 'default') && (
              <Info className="w-4 h-4 text-sky-300 shrink-0" strokeWidth={1.75} />
            )}
            <span>{toast.message}</span>
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}
