interface ProgressBarProps {
  value: number; // 0 to 100
  label?: string;
  tone?: 'pink' | 'lavender' | 'emerald' | 'amber';
  heightClass?: string;
}

const BAR_COLORS: Record<NonNullable<ProgressBarProps['tone']>, string> = {
  pink: 'bg-primary',
  lavender: 'bg-lavender-ink',
  emerald: 'bg-success',
  amber: 'bg-warning',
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
      aria-valuetext={`${Math.round(clamped)} percent`}
      className={`w-full overflow-hidden rounded-full bg-line ${heightClass}`}
    >
      <div
        className={`h-full rounded-full motion-safe:transition-all duration-500 ease-out ${BAR_COLORS[tone]}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
