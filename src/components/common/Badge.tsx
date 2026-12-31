import type { BadgeTone } from '../../utils/badgeTones';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-surface-muted text-body border-line',
  pink: 'bg-surface-pink text-primary border-primary-blush',
  lavender: 'bg-surface-lavender text-lavender-ink border-lavender-soft',
  success: 'bg-success-soft text-success border-emerald-200',
  warning: 'bg-warning-soft text-warning border-amber-200',
  danger: 'bg-danger-soft text-danger border-red-200',
  info: 'bg-info-soft text-info border-blue-200',
};

export function Badge({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 max-w-full rounded-md border px-2 py-0.5 text-[11px] font-semibold leading-4 ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
