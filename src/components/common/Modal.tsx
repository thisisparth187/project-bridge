import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';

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

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="modal-title"
      className={`m-auto w-[calc(100%-2rem)] ${maxWidthClass} max-h-[88vh] rounded-2xl bg-white border border-[#E5E5E5] p-0 shadow-xl backdrop:bg-[#171717]/35 backdrop:backdrop-blur-xs`}
    >
      {open && (
        <div className="flex flex-col max-h-[88vh]">
          <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E5E5E5]">
            <div>
              <h2
                id="modal-title"
                className="font-display text-lg font-semibold text-[#171717]"
              >
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs text-[#525252] mt-0.5">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-full p-1.5 text-[#525252] hover:bg-[#FAFAFA] hover:text-[#171717] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="overflow-y-auto px-6 py-5">{children}</div>
        </div>
      )}
    </dialog>
  );
}
