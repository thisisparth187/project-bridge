import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-xl',
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const subtitleId = useId();

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      previouslyFocused.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      el.showModal();
      // Native <dialog> traps focus and handles Escape; move focus inside.
      requestAnimationFrame(() => closeRef.current?.focus());
    } else if (!open && el.open) {
      el.close();
    }
    if (!open) previouslyFocused.current?.focus?.();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby={titleId}
      aria-describedby={subtitle ? subtitleId : undefined}
      className={`m-auto w-[calc(100%-2rem)] ${maxWidthClass} max-h-[88vh] rounded-2xl bg-white border border-line p-0 shadow-xl backdrop:bg-ink/45 backdrop:backdrop-blur-xs`}
    >
      {open && (
        <div className="flex flex-col max-h-[88vh]">
          <div className="flex items-start justify-between gap-4 px-4 py-4 sm:px-6 border-b border-line">
            <div>
              <h2
                id={titleId}
                className="font-display text-lg font-semibold text-ink"
              >
                {title}
              </h2>
              {subtitle && (
                <p id={subtitleId} className="text-xs text-muted mt-0.5">{subtitle}</p>
              )}
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label={`Close ${title} dialog`}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-muted hover:text-ink transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="overflow-y-auto px-4 py-5 sm:px-6">{children}</div>
        </div>
      )}
    </dialog>
  );
}
