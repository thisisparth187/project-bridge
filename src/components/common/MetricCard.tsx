interface MetricCardProps {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  toneClass: string;
}

export function MetricCard({ label, value, icon: Icon, toneClass }: MetricCardProps) {
  return (
    <div className="card-surface rounded-xl p-4 sm:p-5 min-w-0 flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted leading-snug">
          {label}
        </p>
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${toneClass}`}
        >
          <Icon className="w-3.5 h-3.5" aria-hidden="true" />
        </span>
      </div>
      <div>
        <p className="font-serif-editorial text-3xl sm:text-4xl leading-none text-ink tabular-nums">
          {value}
        </p>
        <div className="mt-2.5 h-[2px] w-6 bg-primary-blush" aria-hidden="true" />
      </div>
    </div>
  );
}
