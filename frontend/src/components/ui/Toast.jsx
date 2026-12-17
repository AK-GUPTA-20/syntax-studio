import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { toastVariants } from '../../motion/variants';

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: {
    container: 'bg-surface border-emerald-200 dark:border-[#6FCF97]/35 text-ink',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-[#6FCF97]/15 dark:text-[#6FCF97] dark:border-[#6FCF97]/30',
    icon: CheckCircle2,
    role: 'status',
  },
  error: {
    container: 'bg-surface border-red-200 dark:border-[#EF6E6E]/35 text-ink',
    badge: 'bg-red-50 text-red-700 border-red-200 dark:bg-[#EF6E6E]/15 dark:text-[#EF6E6E] dark:border-[#EF6E6E]/35',
    icon: AlertCircle,
    role: 'alert',
  },
  warning: {
    container: 'bg-surface border-amber-200 dark:border-[#E8A33D]/35 text-ink',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-[#E8A33D]/15 dark:text-[#E8A33D] dark:border-[#E8A33D]/35',
    icon: AlertTriangle,
    role: 'status',
  },
  info: {
    container: 'bg-surface border-teal-200 dark:border-[#5FC8C8]/35 text-ink',
    badge: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-[#5FC8C8]/15 dark:text-[#5FC8C8] dark:border-[#5FC8C8]/30',
    icon: Info,
    role: 'status',
  },
};

let toastSeq = 0;

export function ToastProvider({ children, maxToasts = 4 }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());
  const shouldReduceMotion = useReducedMotion();

  const dismiss = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const push = useCallback(
    (input, options = {}) => {
      const normalized =
        typeof input === 'string' ? { title: input, ...options } : { ...input };
      const id = normalized.id || `toast-${++toastSeq}`;
      const variant = normalized.variant || 'info';
      const duration = normalized.duration ?? (variant === 'error' ? 6000 : 4200);

      setToasts((prev) => {
        const next = [...prev.filter((t) => t.id !== id), { id, variant, ...normalized }];
        return next.slice(-maxToasts);
      });

      const existing = timersRef.current.get(id);
      if (existing) clearTimeout(existing);

      if (duration > 0) {
        const timer = setTimeout(() => dismiss(id), duration);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismiss, maxToasts]
  );

  const toastApi = useMemo(() => {
    const fn = (opts) => push(opts);
    fn.success = (title, opts) => push(title, { ...opts, variant: 'success' });
    fn.error = (title, opts) => push(title, { ...opts, variant: 'error' });
    fn.warning = (title, opts) => push(title, { ...opts, variant: 'warning' });
    fn.info = (title, opts) => push(title, { ...opts, variant: 'info' });
    fn.dismiss = dismiss;
    return fn;
  }, [push, dismiss]);

  return (
    <ToastContext.Provider value={toastApi}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="fixed bottom-4 right-4 z-[140] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      >
        <AnimatePresence initial={false}>
          {toasts.map((item) => {
            const style = TOAST_STYLES[item.variant] || TOAST_STYLES.info;
            const Icon = style.icon;
            return (
              <motion.div
                key={item.id}
                role={style.role}
                variants={shouldReduceMotion ? undefined : toastVariants}
                initial={shouldReduceMotion ? { opacity: 1 } : 'initial'}
                animate={shouldReduceMotion ? { opacity: 1 } : 'animate'}
                exit={shouldReduceMotion ? { opacity: 0 } : 'exit'}
                className={`pointer-events-auto rounded-xl border shadow-elevated p-3.5 flex items-start gap-3 ${style.container}`}
              >
                <span
                  className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${style.badge}`}
                  aria-hidden="true"
                >
                  <Icon className="w-4 h-4" />
                </span>
                <div className="flex-1 min-w-0 pt-0.5">
                  {item.title && (
                    <p className="text-sm font-semibold text-ink leading-snug">{item.title}</p>
                  )}
                  {item.description && (
                    <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss notification"
                  className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center rounded-md text-ink-subtle hover:text-ink hover:bg-canvas-subtle transition-colors"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

/**
 * Hook returning `toast` function with `.success()`, `.error()`, `.warning()`, `.info()`, `.dismiss()`.
 * Falls back gracefully to a no-op if called outside ToastProvider (e.g. isolated unit tests).
 */
export function useToast() {
  const ctx = useContext(ToastContext);
  if (ctx) return ctx;

  const noop = () => {};
  noop.success = () => {};
  noop.error = () => {};
  noop.warning = () => {};
  noop.info = () => {};
  noop.dismiss = () => {};
  return noop;
}

export default ToastProvider;
