import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useDemo } from '../../context/DemoContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useDemo();

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-[min(24rem,calc(100vw-2rem))] pointer-events-none"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'warning'
            ? AlertTriangle
            : toast.tone === 'info'
              ? Info
              : CheckCircle2;
        const iconColor =
          toast.tone === 'warning'
            ? 'text-warning'
            : toast.tone === 'info'
              ? 'text-lavender-ink'
              : 'text-success';

        return (
          <div
            key={toast.id}
            role={toast.tone === 'warning' ? 'alert' : 'status'}
            className="pointer-events-auto flex items-start gap-3 rounded-2xl bg-white border border-line px-4 py-3 shadow-lg"
          >
            <Icon aria-hidden="true" className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-ink">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-muted mt-0.5">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-muted hover:text-ink"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
