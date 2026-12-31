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
      className="inline-flex items-center gap-2.5 group rounded-full pr-1"
    >
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-soft via-primary-blush to-lavender-soft border border-line shadow-xs transition-transform duration-200 motion-safe:group-hover:scale-105">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="9" cy="12" r="5" stroke="#B83B7B" strokeWidth="2.2" />
          <circle cx="15" cy="12" r="5" stroke="#5A45A2" strokeWidth="2.2" />
        </svg>
      </span>
      {!compact && (
        <span className="font-display text-lg font-bold tracking-tight text-ink">
          {BRAND_CONFIG.name}
        </span>
      )}
    </Link>
  );
}
