interface MetricCardProps {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Legacy prop, kept for call-site compatibility; colour is semantic only now. */
  toneClass?: string;
}

export function MetricCard({ label, value, icon: Icon }: MetricCardProps) {
  return (
    <div className="card-surface flex flex-col justify-between gap-3 p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-[var(--ink-3)]">{label}</p>
        <Icon className="h-[18px] w-[18px] shrink-0 text-[var(--ink-3)]" />
      </div>
      <p className="text-[32px] font-semibold leading-none tracking-tight text-[var(--ink)] tabular-nums">
        {value}
      </p>
    </div>
  );
}
