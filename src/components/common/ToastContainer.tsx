import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  X
} from 'lucide-react';
import { useApp, ToastCategory, ToastVariant } from '../../context/AppContext';

const CATEGORY_LABELS: Record<ToastCategory, string> = {
  survei: 'Survei Mutu',
  'tugas-akhir': 'Tugas Akhir',
  presensi: 'Presensi',
  ekspor: 'Ekspor Data',
  sistem: 'Sistem'
};

const VARIANT_STYLES: Record<
  ToastVariant,
  {
    iconWrap: string;
    bar: string;
    categoryText: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  success: {
    iconWrap: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400',
    bar: 'bg-emerald-500',
    categoryText: 'text-emerald-700 dark:text-emerald-400',
    Icon: CheckCircle2
  },
  warning: {
    iconWrap: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400',
    bar: 'bg-amber-500',
    categoryText: 'text-amber-700 dark:text-amber-400',
    Icon: AlertTriangle
  },
  error: {
    iconWrap: 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400',
    bar: 'bg-rose-500',
    categoryText: 'text-rose-700 dark:text-rose-400',
    Icon: XCircle
  },
  info: {
    iconWrap: 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400',
    bar: 'bg-sky-500',
    categoryText: 'text-sky-700 dark:text-sky-400',
    Icon: Info
  }
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (!toasts || toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      aria-label="Notifikasi sistem"
      className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => {
          const style = VARIANT_STYLES[toast.variant] || VARIANT_STYLES.info;
          const IconComponent = style.Icon;
          const categoryLabel = CATEGORY_LABELS[toast.category] || 'Sistem';

          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.95 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              role="status"
              className="relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg rounded-xl p-3.5 pointer-events-auto flex items-start gap-3"
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${style.iconWrap}`}
              >
                <IconComponent className="w-4 h-4" />
              </div>

              <div className="flex-1 min-w-0">
                <div className={`text-[10px] font-bold uppercase tracking-wider ${style.categoryText}`}>
                  {categoryLabel}
                </div>
                <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug mt-0.5">
                  {toast.title}
                </p>
                {toast.message && (
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5 break-words">
                    {toast.message}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Tutup notifikasi"
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>

              {toast.durationMs > 0 && (
                <motion.div
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: toast.durationMs / 1000, ease: 'linear' }}
                  style={{ transformOrigin: 'left' }}
                  className={`absolute bottom-0 left-0 right-0 h-0.5 opacity-60 ${style.bar}`}
                />
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
