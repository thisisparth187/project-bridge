import { Link } from 'react-router-dom';
import { BRAND_CONFIG } from '../../config/brand';

interface BrandLogoProps {
  to?: string;
  compact?: boolean;
}

export function BrandLogo({ to = '/', compact = false }: BrandLogoProps) {
  return (
    <Link
      to={to}
      aria-label={`${BRAND_CONFIG.name} home`}
      className="inline-flex min-h-11 items-center gap-2.5 rounded-md pr-1"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)]">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="9" cy="12" r="5" stroke="var(--accent-ink)" strokeWidth="2" />
          <circle cx="15" cy="12" r="5" stroke="var(--accent-ink)" strokeWidth="2" opacity="0.55" />
        </svg>
      </span>
      {!compact && (
        <span className="whitespace-nowrap text-[17px] font-semibold tracking-tight text-[var(--ink)]">
          {BRAND_CONFIG.name}
        </span>
      )}
    </Link>
  );
}
