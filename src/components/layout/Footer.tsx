import { Link } from 'react-router-dom';
import { BrandLogo } from '../common/BrandLogo';

const COLUMNS: {
  heading: string;
  links: { label: string; to: string; external?: boolean }[];
}[] = [
  {
    heading: 'Platform',
    links: [
      { label: 'How it works', to: '/#how-it-works' },
      { label: 'Explainable matching', to: '/#matching' },
      { label: "Who it's for", to: '/#roles' },
    ],
  },
  {
    heading: 'Join',
    links: [
      { label: 'As a student', to: '/login?role=student' },
      { label: 'As a company', to: '/login?role=company' },
      { label: 'As faculty', to: '/login?role=faculty' },
      { label: 'Log in', to: '/login' },
    ],
  },
  {
    heading: 'Project',
    links: [
      {
        label: 'GitHub repository',
        to: 'https://github.com/thisisparth187/project-bridge',
        external: true,
      },
      {
        label: 'Demo video',
        to: 'https://youtu.be/VNd8_idRpco',
        external: true,
      },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-[var(--line)] bg-[var(--ground)]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <BrandLogo to="/" />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-[var(--ink-2)]">
              Real company problems, matched to student teams and mentors by
              skills, with every score explained.
            </p>
          </div>
          {COLUMNS.map((column) => (
            <nav key={column.heading} aria-label={column.heading}>
              <h3 className="text-sm font-semibold text-[var(--ink)]">
                {column.heading}
              </h3>
              <ul className="mt-3 space-y-1">
                {column.links.map((item) => (
                  <li key={item.label}>
                    {item.external ? (
                      <a
                        href={item.to}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-9 items-center text-sm text-[var(--ink-2)] transition-colors duration-150 hover:text-[var(--ink)]"
                      >
                        {item.label}
                      </a>
                    ) : (
                      <Link
                        to={item.to}
                        className="inline-flex min-h-9 items-center text-sm text-[var(--ink-2)] transition-colors duration-150 hover:text-[var(--ink)]"
                      >
                        {item.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-[var(--line)] pt-6 text-[13px] text-[var(--ink-3)] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Project Bridge. Built for PICT TechFiesta 2027, EE-05.</p>
          <p>Demo projects and profiles on this site are synthetic sample data.</p>
        </div>
      </div>
    </footer>
  );
}
