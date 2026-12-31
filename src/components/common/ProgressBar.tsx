interface ProgressBarProps {
  value: number; // 0 to 100
  label?: string;
  tone?: 'pink' | 'lavender' | 'emerald' | 'amber';
  heightClass?: string;
}

/* Solid fills only. Legacy pink/lavender tones render as ink. */
const BAR_COLORS: Record<NonNullable<ProgressBarProps['tone']>, string> = {
  pink: 'bg-[var(--brand)]',
  lavender: 'bg-[var(--ink-2)]',
  emerald: 'bg-[var(--positive)]',
  amber: 'bg-[var(--warning)]',
};

export function ProgressBar({
  value,
  label,
  tone = 'pink',
  heightClass = 'h-2',
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label ?? 'Progress'}
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`w-full overflow-hidden rounded-full bg-[var(--ground-2)] ${heightClass}`}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none ${BAR_COLORS[tone]}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
