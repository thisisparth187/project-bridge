import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { PublicNavbar } from '../../components/layout/PublicNavbar';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-hero-pastel flex flex-col">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="card-surface rounded-2xl p-8 sm:p-10 max-w-md w-full text-center space-y-4 bg-white">
          <Badge tone="pink">404 · Page Not Found</Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            We couldn't find that route.
          </h1>
          <p className="text-sm text-muted">
            The page may have moved or the URL doesn't match a demo workspace route.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/"
              className="btn-primary px-5 py-2.5 text-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </Link>
            <Link
              to="/login"
              className="btn-secondary px-5 py-2.5 text-xs"
            >
              Choose Demo Role
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
