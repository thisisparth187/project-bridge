import { ChevronDown, LayoutDashboard, Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BRAND_CONFIG } from '../../config/brand';
import { useDemo } from '../../context/DemoContext';
import type { DemoRole } from '../../types/domain';

const NAV_LINKS = [
  { label: 'Intelligence', hash: '#intelligence' },
  { label: 'How It Works', hash: '#how-it-works' },
  { label: 'Workspaces', hash: '#for-users' },
  { label: 'Demo Stories', hash: '#testimonials' },
];

const LOGIN_ROLES: {
  role: DemoRole;
  label: string;
  sub: string;
}[] = [
  {
    role: 'student',
    label: 'As Student',
    sub: 'Self-reported skills & sample briefs',
  },
  {
    role: 'company',
    label: 'As Company',
    sub: 'Organization profile & challenge brief',
  },
  {
    role: 'faculty',
    label: 'As Faculty',
    sub: 'Department, research & academic CV',
  },
];

export function PublicNavbar() {
  const [loginOpen, setLoginOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loginHovered, setLoginHovered] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const location = useLocation();
  const navigate = useNavigate();
  const { state } = useDemo();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setLoginOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLoginOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleAnchor = (hash: string) => {
    setMobileOpen(false);
    setLoginOpen(false);
    if (location.pathname !== '/') {
      navigate(`/${hash}`);
      return;
    }
    const id = hash.replace('#', '');
    const el = document.getElementById(id);
    if (el) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const handleSelectRole = (role: DemoRole) => {
    setLoginOpen(false);
    setMobileOpen(false);
    navigate(`/login?role=${role}`);
  };

  const dashboardHref =
    state.currentRole === 'company'
      ? '/company/dashboard'
      : state.currentRole === 'faculty'
        ? '/faculty/dashboard'
        : '/student/dashboard';

  return (
    <header className="sticky top-0 z-40 w-full pt-3 sm:pt-4 px-3 sm:px-6 pointer-events-none">
      <div className="mx-auto max-w-3xl pointer-events-auto">
        {/* Floating pink & white capsule navbar with layered elevation shadow */}
        <div className="relative flex items-center justify-between gap-2 rounded-full bg-gradient-to-r from-primary via-primary to-primary-hover p-1.5 shadow-[0_22px_50px_-10px_rgba(217,79,150,0.45),0_10px_24px_-8px_rgba(24,21,28,0.18)] border border-primary-blush/60">
          {/* Left: Circular white brand mark */}
          <Link
            to="/"
            aria-label={`${BRAND_CONFIG.name} home`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_4px_12px_-2px_rgba(24,21,28,0.15)] transition-transform duration-200 motion-safe:hover:scale-105"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="9" cy="12" r="5" stroke="#D94F96" strokeWidth="2.3" />
              <circle cx="15" cy="12" r="5" stroke="#7E67C8" strokeWidth="2.3" />
            </svg>
          </Link>

          {/* Center: Clean horizontal nav links */}
          <nav
            className="hidden md:flex items-center gap-1 lg:gap-2 px-2"
            aria-label="Main navigation"
          >
            {NAV_LINKS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleAnchor(item.hash)}
                className="rounded-full px-3.5 py-2 text-sm font-medium text-white hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right: White pill Login button with role dropdown */}
          <div className="flex items-center gap-1.5" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              aria-label="Toggle navigation menu"
              className="md:hidden rounded-full p-2.5 text-white hover:bg-white/15 transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setLoginOpen((v) => !v)}
                onMouseEnter={() => setLoginHovered(true)}
                onMouseLeave={() => setLoginHovered(false)}
                aria-expanded={loginOpen}
                aria-haspopup="menu"
                aria-controls="demo-login-menu"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white hover:bg-primary-soft text-ink px-5 py-2.5 text-sm font-semibold shadow-[0_6px_16px_-4px_rgba(24,21,28,0.18)] transition-colors duration-200 min-w-[118px] cursor-pointer"
              >
                <span>{loginHovered && !loginOpen ? 'Select Role' : 'Demo Login'}</span>
                <ChevronDown
                  className={`w-4 h-4 text-primary transition-transform duration-200 ${
                    loginOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {loginOpen && (
                <div
                  id="demo-login-menu"
                  role="menu"
                  aria-label="Demo login role options"
                  className="absolute right-0 mt-3 w-72 rounded-2xl bg-white border border-line shadow-[0_24px_48px_-12px_rgba(24,21,28,0.18)] p-2 z-50"
                >
                  <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Choose a demo role
                  </p>
                  <div className="divide-y divide-[#F5F1F6]">
                    {LOGIN_ROLES.map((item, idx) => (
                      <button
                        key={item.role}
                        type="button"
                        role="menuitem"
                        onClick={() => handleSelectRole(item.role)}
                        className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-3 text-left hover:bg-surface-pink transition-colors cursor-pointer group"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink group-hover:text-primary transition-colors">
                            {item.label}
                          </p>
                          <p className="text-xs text-subtle mt-0.5 truncate">
                            {item.sub}
                          </p>
                        </div>
                        <span className="text-[11px] font-medium text-muted group-hover:text-primary">
                          0{idx + 1}
                        </span>
                      </button>
                    ))}
                  </div>

                  {state.currentRole && (
                    <div className="mt-2 pt-2 border-t border-line">
                      <Link
                        to={dashboardHref}
                        onClick={() => setLoginOpen(false)}
                        className="flex items-center justify-between rounded-xl bg-surface-pink hover:bg-primary-soft px-3 py-2 text-xs font-semibold text-primary transition-colors"
                      >
                        <span className="inline-flex items-center gap-2">
                          <LayoutDashboard className="w-3.5 h-3.5" />
                          Open {state.currentRole} workspace
                        </span>
                        <span aria-hidden="true">→</span>
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileOpen && (
          <div id="mobile-nav" className="md:hidden mt-2 rounded-2xl bg-white border border-primary-blush p-3 shadow-[0_20px_40px_-12px_rgba(24,21,28,0.18)] space-y-1">
            {NAV_LINKS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleAnchor(item.hash)}
                className="w-full text-left rounded-xl px-3.5 py-2.5 text-sm font-medium text-ink hover:bg-primary-soft hover:text-primary-hover transition-colors"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}
