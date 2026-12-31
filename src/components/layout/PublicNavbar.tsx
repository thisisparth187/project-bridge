import { Dialog } from '@base-ui/react/dialog';
import { ArrowRight, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../common/BrandLogo';
import { ThemeToggle } from '../common/ThemeToggle';

const NAV_LINKS = [
  { label: 'How it works', hash: '#how-it-works' },
  { label: 'Matching', hash: '#matching' },
  { label: "Who it's for", hash: '#roles' },
];

const ROLE_ENTRIES = [
  { label: 'Join as a student', to: '/login?role=student' },
  { label: 'Post a problem as a company', to: '/login?role=company' },
  { label: 'Mentor as faculty', to: '/login?role=faculty' },
];

export function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleAnchor = (hash: string) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate(`/${hash}`);
      return;
    }
    document
      .getElementById(hash.replace('#', ''))
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--ground)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <BrandLogo to="/" />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {NAV_LINKS.map((item) => (
            <button
              key={item.hash}
              type="button"
              onClick={() => handleAnchor(item.hash)}
              className="inline-flex min-h-11 cursor-pointer items-center rounded-md px-3 text-sm font-medium text-[var(--ink-2)] transition-colors duration-150 hover:bg-[var(--ground-2)] hover:text-[var(--ink)]"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            to="/login"
            className="hidden min-h-11 items-center rounded-md px-3 text-sm font-medium text-[var(--ink-2)] transition-colors duration-150 hover:bg-[var(--ground-2)] hover:text-[var(--ink)] sm:inline-flex"
          >
            Log in
          </Link>
          <Link
            to="/login"
            className="hidden min-h-11 items-center gap-1.5 whitespace-nowrap rounded-md bg-[var(--brand)] px-4 sm:inline-flex text-sm font-semibold text-white transition-opacity duration-150 hover:opacity-90"
          >
            Get started
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
            <Dialog.Trigger
              aria-label="Open navigation menu"
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-md text-[var(--ink-2)] transition-colors duration-150 hover:bg-[var(--ground-2)] hover:text-[var(--ink)] md:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/40 md:hidden" />
              <Dialog.Popup
                aria-label="Navigation menu"
                className="fixed inset-y-0 right-0 z-50 flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto border-l border-[var(--line)] bg-[var(--raised)] p-4 md:hidden"
              >
                <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
                  <Dialog.Title className="sr-only">Navigation menu</Dialog.Title>
                  <BrandLogo to="/" />
                  <Dialog.Close
                    aria-label="Close navigation menu"
                    className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-md text-[var(--ink-2)] transition-colors duration-150 hover:bg-[var(--ground-2)] hover:text-[var(--ink)]"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </Dialog.Close>
                </div>
                <nav className="mt-3 space-y-1" aria-label="Mobile navigation">
                  {NAV_LINKS.map((item) => (
                    <button
                      key={item.hash}
                      type="button"
                      onClick={() => handleAnchor(item.hash)}
                      className="flex min-h-11 w-full cursor-pointer items-center rounded-md px-3 text-left text-[15px] font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
                    >
                      {item.label}
                    </button>
                  ))}
                </nav>
                <div className="mt-4 space-y-1 border-t border-[var(--line)] pt-4">
                  {ROLE_ENTRIES.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-11 items-center justify-between rounded-md px-3 text-[15px] font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
                    >
                      {item.label}
                      <ArrowRight className="h-4 w-4 text-[var(--ink-3)]" aria-hidden="true" />
                    </Link>
                  ))}
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-11 items-center rounded-md px-3 text-[15px] font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
                  >
                    Log in
                  </Link>
                </div>
              </Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
}
