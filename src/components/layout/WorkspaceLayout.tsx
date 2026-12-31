import {
  Bell,
  Briefcase,
  CheckSquare,
  Compass,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  RotateCcw,
  Award,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { Dialog } from '@base-ui/react/dialog';
import { Popover } from '@base-ui/react/popover';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useDemo } from '../../context/DemoContext';
import type { DemoRole } from '../../types/domain';
import { BrandLogo } from '../common/BrandLogo';
import { ThemeToggle } from '../common/ThemeToggle';

interface NavItem {
  label: string;
  shortLabel: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STUDENT_NAV: NavItem[] = [
  { label: 'Overview', shortLabel: 'Home', to: '/student/dashboard', icon: LayoutDashboard },
  { label: 'Explore Projects', shortLabel: 'Projects', to: '/student/projects', icon: Compass },
  { label: 'My Applications', shortLabel: 'Applied', to: '/student/applications', icon: CheckSquare },
  { label: 'My Teams', shortLabel: 'Teams', to: '/student/teams', icon: Users },
  { label: 'My Skills & Profile', shortLabel: 'Profile', to: '/student/profile', icon: UserCircle },
];

const COMPANY_NAV: NavItem[] = [
  { label: 'Overview', shortLabel: 'Home', to: '/company/dashboard', icon: LayoutDashboard },
  { label: 'My Projects', shortLabel: 'Projects', to: '/company/projects', icon: FolderKanban },
  { label: 'Post a Project', shortLabel: 'Post', to: '/company/projects/new', icon: PlusCircle },
  { label: 'Applicants', shortLabel: 'Applicants', to: '/company/applicants', icon: Users },
  { label: 'Company Profile', shortLabel: 'Profile', to: '/company/profile', icon: Briefcase },
];

const FACULTY_NAV: NavItem[] = [
  { label: 'Overview', shortLabel: 'Home', to: '/faculty/dashboard', icon: LayoutDashboard },
  { label: 'Discover Projects', shortLabel: 'Projects', to: '/faculty/projects', icon: Compass },
  { label: 'My Mentorships', shortLabel: 'Mentoring', to: '/faculty/mentorships', icon: GraduationCap },
  { label: 'My Expertise', shortLabel: 'Expertise', to: '/faculty/expertise', icon: Award },
  { label: 'Profile', shortLabel: 'Profile', to: '/faculty/profile', icon: UserCircle },
];

const ROLE_LABEL: Record<DemoRole, string> = {
  student: 'Student',
  company: 'Company',
  faculty: 'Faculty',
};

export function WorkspaceLayout({
  role,
  children,
}: {
  role: DemoRole;
  children: React.ReactNode;
}) {
  const {
    state,
    activeStudent,
    activeCompany,
    activeFaculty,
    setRole,
    resetDemoData,
  } = useDemo();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const navItems =
    role === 'student'
      ? STUDENT_NAV
      : role === 'company'
        ? COMPANY_NAV
        : FACULTY_NAV;

  const currentPersonaName =
    role === 'student'
      ? activeStudent.name
      : role === 'company'
        ? activeCompany.name
        : activeFaculty.name;

  const currentPersonaSub =
    role === 'student'
      ? `${activeStudent.year} · ${activeStudent.institution}`
      : role === 'company'
        ? activeCompany.industry
        : activeFaculty.department;

  const currentInitials =
    role === 'student'
      ? activeStudent.avatarInitials
      : role === 'company'
        ? activeCompany.logoInitials
        : activeFaculty.name
            .split(' ')
            .slice(0, 2)
            .map((p) => p[0])
            .join('');

  const handleRoleSwitch = (nextRole: DemoRole) => {
    setRole(nextRole);
    setMobileMenuOpen(false);
    navigate(`/${nextRole}/dashboard`);
  };

  const handleExitDemo = () => {
    setRole(null);
    navigate('/');
  };


  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-11 items-center gap-3 rounded-lg px-3 text-[15px] transition-colors duration-150 ${
      isActive
        ? 'bg-[var(--accent)] font-semibold text-[var(--accent-ink)]'
        : 'font-medium text-[var(--ink-2)] hover:bg-[var(--ground-2)] hover:text-[var(--ink)]'
    }`;

  const demoControls = (
    <div className="space-y-3">
      <p className="text-sm text-[var(--ink-3)]">
        Demo data. Switch role to preview another workspace.
      </p>
      <div
        className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--line)] bg-[var(--ground)] p-1"
        role="group"
        aria-label="Switch demo role"
      >
        {(['student', 'company', 'faculty'] as DemoRole[]).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => handleRoleSwitch(r)}
            aria-pressed={role === r}
            className={`min-h-11 rounded-md px-2 text-sm font-medium transition-colors duration-150 ${
              role === r
                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'text-[var(--ink-2)] hover:bg-[var(--ground-2)] hover:text-[var(--ink)]'
            }`}
          >
            {ROLE_LABEL[r]}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={resetDemoData}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-[var(--ink-2)] transition-colors duration-150 hover:bg-[var(--ground-2)] hover:text-[var(--ink)]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset data
        </button>
        <button
          type="button"
          onClick={handleExitDemo}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-[var(--ink-2)] transition-colors duration-150 hover:bg-[var(--ground-2)] hover:text-[var(--ink)]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Public site
        </button>
      </div>
    </div>
  );

  return (
    <Dialog.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
    <div className="flex min-h-screen flex-col bg-[var(--ground)] text-[var(--ink)] lg:flex-row">
      <a
        href="#workspace-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--accent-ink)]"
      >
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 z-30 hidden w-60 flex-col border-r border-[var(--line)] bg-[var(--raised)] lg:flex">
        <div className="flex h-16 items-center border-b border-[var(--line)] px-5">
          <BrandLogo to="/" />
        </div>

        <nav
          className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
          aria-label="Workspace navigation"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to.endsWith('dashboard') || item.to.endsWith('projects')}
                className={navLinkClass}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-[var(--line)] p-4">
          <Link
            to={`/${role}/profile`}
            className="flex min-h-11 items-center gap-3 rounded-lg px-2 py-1 transition-colors duration-150 hover:bg-[var(--ground-2)]"
          >
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[13px] font-semibold text-[var(--accent-ink)]"
              aria-hidden="true"
            >
              {currentInitials}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-[var(--ink)]">
                {currentPersonaName}
              </span>
              <span className="block truncate text-[13px] text-[var(--ink-3)]">
                {ROLE_LABEL[role]} · {currentPersonaSub}
              </span>
            </span>
          </Link>
          <details className="mt-2">
            <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-md px-2 text-sm font-medium text-[var(--ink-3)] transition-colors duration-150 hover:bg-[var(--ground-2)] hover:text-[var(--ink)] [&::-webkit-details-marker]:hidden">
              Demo controls
            </summary>
            <div className="px-2 pb-1 pt-2">{demoControls}</div>
          </details>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-60">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--raised)] px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <Dialog.Trigger
              aria-label="Open workspace menu"
              className="flex h-11 w-11 items-center justify-center rounded-md text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)] lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Dialog.Trigger>
            <div className="lg:hidden">
              <BrandLogo to="/" compact />
            </div>
            <p className="hidden text-sm font-medium text-[var(--ink-3)] lg:block">
              {ROLE_LABEL[role]} workspace
            </p>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <Popover.Root open={notificationsOpen} onOpenChange={setNotificationsOpen}>
              <Popover.Trigger
                aria-label="Notifications"
                className="relative flex h-11 w-11 items-center justify-center rounded-md text-[var(--ink-2)] transition-colors duration-150 hover:bg-[var(--ground-2)] hover:text-[var(--ink)]"
              >
                <Bell className="h-5 w-5" aria-hidden="true" />
                <span
                  className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[var(--brand)]"
                  aria-hidden="true"
                />
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Positioner sideOffset={8} align="end" className="z-40">
                  <Popover.Popup
                    aria-label="Recent activity"
                    className="w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-[var(--line)] bg-[var(--raised)] p-4 shadow-[var(--shadow-float)]"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <Popover.Title className="text-[15px] font-semibold text-[var(--ink)]">
                        Recent activity
                      </Popover.Title>
                      <Popover.Close className="flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-[var(--ink-2)] transition-colors duration-150 hover:bg-[var(--ground-2)] hover:text-[var(--ink)]">
                        Close
                      </Popover.Close>
                    </div>
                    {state.activityFeed.length === 0 ? (
                      <p className="py-3 text-sm text-[var(--ink-3)]">
                        Nothing yet. Activity on your projects will show here.
                      </p>
                    ) : (
                      <ul className="max-h-72 divide-y divide-[var(--line)] overflow-y-auto">
                        {state.activityFeed.slice(0, 5).map((item) => (
                          <li key={item.id} className="py-3">
                            <p className="text-sm leading-relaxed text-[var(--ink)]">
                              <span className="font-semibold">{item.actor}</span>{' '}
                              {item.action}{' '}
                              <span className="font-medium">{item.target}</span>
                            </p>
                            <p className="mt-0.5 text-[13px] text-[var(--ink-3)]">
                              {item.timestamp}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Popover.Popup>
                </Popover.Positioner>
              </Popover.Portal>
            </Popover.Root>

            <Link
              to={`/${role}/profile`}
              aria-label={`Profile: ${currentPersonaName}`}
              className="flex min-h-11 items-center gap-2.5 rounded-md py-1 pl-1 pr-2 transition-colors duration-150 hover:bg-[var(--ground-2)]"
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[13px] font-semibold text-[var(--accent-ink)]"
                aria-hidden="true"
              >
                {currentInitials}
              </span>
              <span className="hidden max-w-40 text-left md:block">
                <span className="block truncate text-sm font-semibold text-[var(--ink)]">
                  {currentPersonaName}
                </span>
                <span className="block truncate text-[13px] text-[var(--ink-3)]">
                  {currentPersonaSub}
                </span>
              </span>
            </Link>
          </div>
        </header>

        <main
          id="workspace-main"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:py-8 lg:pb-10"
        >
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Workspace navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-[var(--raised)] pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to.endsWith('dashboard') || item.to.endsWith('projects')}
                  className={({ isActive }) =>
                    `flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[13px] transition-colors duration-150 ${
                      isActive
                        ? 'font-semibold text-[var(--ink)]'
                        : 'font-medium text-[var(--ink-3)]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`flex h-7 w-12 items-center justify-center rounded-full ${
                          isActive ? 'bg-[var(--accent)] text-[var(--accent-ink)]' : ''
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span>{item.shortLabel}</span>
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Mobile drawer: full labels + demo controls (Base UI Dialog) */}
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/40 lg:hidden" />
        <Dialog.Popup
          aria-label="Workspace menu"
          className="fixed inset-y-0 left-0 z-50 flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-[var(--line)] bg-[var(--raised)] p-4 lg:hidden"
        >
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
            <Dialog.Title className="sr-only">Workspace menu</Dialog.Title>
            <BrandLogo to="/" />
            <Dialog.Close
              aria-label="Close navigation menu"
              className="flex h-11 w-11 items-center justify-center rounded-md text-[var(--ink-2)] transition-colors duration-150 hover:bg-[var(--ground-2)] hover:text-[var(--ink)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </Dialog.Close>
          </div>

          <nav className="flex-1 space-y-1 py-4" aria-label="Workspace navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to.endsWith('dashboard') || item.to.endsWith('projects')}
                  onClick={() => setMobileMenuOpen(false)}
                  className={navLinkClass}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="border-t border-[var(--line)] pt-4">{demoControls}</div>
        </Dialog.Popup>
      </Dialog.Portal>
    </div>
    </Dialog.Root>
  );
}
