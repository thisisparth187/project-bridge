import type { BadgeTone } from '../../utils/badgeTones';

/* Semantic tones only. Legacy pink/lavender names render neutral. */
const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--ground-2)] text-[var(--ink-2)] border-[var(--line)]',
  pink: 'bg-[var(--ground-2)] text-[var(--ink-2)] border-[var(--line)]',
  lavender: 'bg-[var(--ground-2)] text-[var(--ink-2)] border-[var(--line)]',
  success:
    'bg-[var(--positive-bg)] text-[var(--positive)] border-[var(--positive-line)]',
  warning:
    'bg-[var(--warning-bg)] text-[var(--warning)] border-[var(--warning-line)]',
  danger:
    'bg-[var(--negative-bg)] text-[var(--negative)] border-[var(--negative-line)]',
  info: 'bg-[var(--ground-2)] text-[var(--ink)] border-[var(--line-strong)]',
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
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[13px] font-medium leading-4 whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
