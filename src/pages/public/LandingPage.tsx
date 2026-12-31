import {
  ArrowRight,
  Building2,
  Check,
  Database,
  FileSearch,
  GraduationCap,
  KeyRound,
  Search,
  Tags,
  Users,
} from 'lucide-react';
import { LazyMotion, domAnimation, m, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import {
  AvatarStack,
  FitRing,
  PipelineTiles,
  SkillRows,
} from '../../components/dashboard/DashboardWidgets';
import { Footer } from '../../components/layout/Footer';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { useDemo } from '../../context/DemoContext';
import { evaluateStudentProjectCompatibility } from '../../utils/skillMatching';

const ROLES = [
  {
    icon: Users,
    title: 'Students',
    line: 'See real company problems ranked by how your skills fit, with the gaps shown before you apply.',
    cta: 'Join as a student',
    to: '/login?role=student',
  },
  {
    icon: Building2,
    title: 'Companies',
    line: 'Post a real problem. The skills it needs are extracted, and matched teams and mentors come to you.',
    cta: 'Post a problem',
    to: '/login?role=company',
  },
  {
    icon: GraduationCap,
    title: 'Faculty',
    line: 'Get matched to projects where your expertise fits, with the reason shown before you accept.',
    cta: 'Mentor as faculty',
    to: '/login?role=faculty',
  },
];

const STEPS = [
  {
    title: 'A company posts a real problem',
    line: 'The brief says what needs building, for how long, and what a good result looks like.',
  },
  {
    title: 'The needed skills are extracted',
    line: 'Project Bridge reads the brief and lists the skills it needs, each with a target level.',
  },
  {
    title: 'Teams and mentors are matched',
    line: 'Student teams, a faculty mentor and an industry mentor are ranked by skill fit. Every score shows its working.',
  },
  {
    title: 'Milestones are tracked to delivery',
    line: 'The team works through agreed milestones, and everyone can see what is done and what is next.',
  },
];

const PROOF = [
  {
    icon: KeyRound,
    title: 'Real login',
    line: 'Accounts with hashed passwords and role-based sessions, not a demo switch.',
  },
  {
    icon: Database,
    title: 'Supabase database',
    line: 'Users are stored in PostgreSQL on Supabase through a FastAPI backend.',
  },
  {
    icon: FileSearch,
    title: 'Skill-extraction API',
    line: 'Reads a problem brief or a student profile and returns the skills it finds.',
  },
  {
    icon: Tags,
    title: 'Labelled demo data',
    line: 'Projects and profiles shown here are synthetic sample data, marked as such.',
  },
];

export function LandingPage() {
  const { state, activeStudent, pushToast } = useDemo();
  const navigate = useNavigate();
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const [heroQuery, setHeroQuery] = useState('');

  useEffect(() => {
    if (!location.hash) return;
    const el = document.getElementById(location.hash.replace('#', ''));
    if (el) el.scrollIntoView({ block: 'start' });
  }, [location.hash]);

  const ranked = useMemo(
    () =>
      state.projects
        .map((project) => ({
          project,
          compat: evaluateStudentProjectCompatibility(activeStudent, project),
        }))
        .sort((a, b) => b.compat.compatibilityScore - a.compat.compatibilityScore),
    [state.projects, activeStudent]
  );
  const top = ranked[0];
  const sample =
    ranked.find((r) => r.project.id === 'proj-plant-disease') ?? top;
  const myApplications = state.applications.filter(
    (a) => a.studentId === activeStudent.id
  );
  const pipeline = [
    {
      label: 'Submitted',
      count: myApplications.filter((a) => a.status === 'Submitted').length,
    },
    {
      label: 'Shortlisted',
      count: myApplications.filter((a) => a.status === 'Shortlisted').length,
    },
    {
      label: 'Selected',
      count: myApplications.filter((a) => a.status === 'Selected').length,
    },
  ];
  const companyName = (companyId: string) =>
    state.companies.find((c) => c.id === companyId)?.name ?? 'Company';
  const myTeam = state.teams.find((t) =>
    t.members.some((member) => member.studentId === activeStudent.id)
  );

  const skillsByClass = (
    compat: typeof top.compat,
    classification: string
  ) =>
    compat.skillGaps
      .filter((gap) => gap.classification === classification)
      .map((gap) => gap.skillName);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroQuery.trim();
    pushToast(
      'Login required first',
      'Select your role and sign in to view matching projects.'
    );
    navigate(`/login?requireLogin=1${q ? `&q=${encodeURIComponent(q)}` : ''}`);
  };

  const rise = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 16 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, margin: '-80px' },
        transition: { duration: 0.45, ease: 'easeOut' as const },
      };

  return (
    <LazyMotion features={domAnimation}>
      <div className="min-h-screen bg-[var(--ground)] text-[var(--ink)]">
        <PublicNavbar />
        <main>
          {/* Hero: headline, one action, the product itself */}
          <section className="border-b border-[var(--line)]">
            <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8 lg:pb-14 lg:pt-14">
              <m.div
                className="lg:col-span-5"
                initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
              >
                <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
                  Real company problems, matched to student teams by skills.
                </h1>
                <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-[var(--ink-2)]">
                  Project Bridge extracts the skills a problem needs, then
                  matches student teams with faculty and industry mentors.
                  Every score shows what matched and what is missing.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Link
                    to="/login"
                    data-attention="main"
                    className="inline-flex min-h-12 items-center gap-2 rounded-md bg-[var(--brand)] px-5 text-[15px] font-semibold text-white transition-opacity duration-150 hover:opacity-90"
                  >
                    Get started
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <a
                    href="#how-it-works"
                    className="inline-flex min-h-12 items-center rounded-md border border-[var(--line-strong)] px-5 text-[15px] font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
                  >
                    See how matching works
                  </a>
                </div>
                <form
                  onSubmit={handleHeroSearch}
                  role="search"
                  aria-label="Search open problems"
                  className="mt-6 max-w-md"
                >
                  <label
                    htmlFor="hero-project-search"
                    className="text-sm font-medium text-[var(--ink-2)]"
                  >
                    Search open problems by skill or domain
                  </label>
                  <div className="mt-2 flex items-center gap-2 rounded-md border border-[var(--line-strong)] bg-[var(--raised)] py-1.5 pl-3 pr-1.5 focus-within:border-[var(--brand)]">
                    <Search
                      className="h-4 w-4 shrink-0 text-[var(--ink-3)]"
                      aria-hidden="true"
                    />
                    <input
                      id="hero-project-search"
                      name="hero-project-search"
                      type="search"
                      value={heroQuery}
                      onChange={(e) => setHeroQuery(e.target.value)}
                      placeholder="Python, computer vision, energy…"
                      className="min-w-0 flex-1 bg-transparent py-1.5 text-[15px] text-[var(--ink)] outline-none placeholder:text-[var(--ink-3)]"
                    />
                    <button
                      type="submit"
                      className="min-h-10 shrink-0 cursor-pointer rounded-md bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] transition-opacity duration-150 hover:opacity-85"
                    >
                      Search
                    </button>
                  </div>
                </form>
              </m.div>

              {/* Product preview: the student workspace, real demo data */}
              <m.div
                className="lg:col-span-7"
                initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.1, ease: 'easeOut' }}
              >
                <div
                  data-mockup="app"
                  className="overflow-hidden rounded-xl border border-[var(--line-strong)] bg-[var(--raised)]"
                >
                  <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-2.5">
                    <p className="flex items-center gap-2 text-sm font-medium text-[var(--ink-2)]">
                      <span className="flex gap-1.5" aria-hidden="true">
                        <span className="h-2.5 w-2.5 rounded-full bg-[var(--line-strong)]" />
                        <span className="h-2.5 w-2.5 rounded-full bg-[var(--line-strong)]" />
                        <span className="h-2.5 w-2.5 rounded-full bg-[var(--highlight)]" />
                      </span>
                      Student workspace
                    </p>
                    <Badge tone="neutral">Demo data</Badge>
                  </div>
                  <div className="grid gap-4 p-4 sm:p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[var(--ink-3)]">
                          Your next step · {companyName(top.project.companyId)}
                        </p>
                        <p className="mt-1 text-xl font-semibold leading-snug">
                          {top.project.title}
                        </p>
                        <div className="mt-3">
                          <SkillRows
                            have={skillsByClass(top.compat, 'Direct Match')}
                            belowTarget={skillsByClass(
                              top.compat,
                              'Proficiency Gap'
                            )}
                            missing={skillsByClass(top.compat, 'Missing')}
                            maxPerRow={4}
                          />
                        </div>
                      </div>
                      <div className="flex shrink-0 items-start gap-3">
                        <FitRing
                          score={top.compat.compatibilityScore}
                          label="match"
                        />
                        <div className="grid gap-2">
                          <div className="rounded-lg bg-[var(--highlight)] px-3 py-2.5 text-[var(--highlight-ink)]">
                            <p className="whitespace-nowrap text-lg font-semibold leading-none tabular-nums">
                              {top.project.durationWeeks} wks
                            </p>
                            <p className="mt-1 text-[13px] font-medium">
                              duration
                            </p>
                          </div>
                          <div className="rounded-lg bg-[var(--ground-2)] px-3 py-2.5">
                            <p className="text-lg font-semibold leading-none tabular-nums">
                              {top.project.teamSizeMin}–
                              {top.project.teamSizeMax}
                            </p>
                            <p className="mt-1 text-[13px] font-medium text-[var(--ink-2)]">
                              team size
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="grid gap-4 border-t border-[var(--line)] pt-4 sm:grid-cols-2">
                      <div>
                        <p className="mb-2 text-sm font-semibold">
                          Your applications
                        </p>
                        <PipelineTiles stages={pipeline} />
                      </div>
                      <div>
                        <p className="mb-2 text-sm font-semibold">
                          Ranked for your skills
                        </p>
                        <ul className="space-y-1.5">
                          {ranked.slice(0, 3).map(({ project, compat }) => (
                            <li
                              key={project.id}
                              className="flex items-center justify-between gap-3 rounded-md bg-[var(--ground-2)] px-3 py-2 text-sm"
                            >
                              <span className="min-w-0 truncate font-medium">
                                {project.title}
                              </span>
                              <span className="shrink-0 font-semibold tabular-nums text-[var(--brand-text)]">
                                {Math.round(compat.compatibilityScore)}%
                              </span>
                            </li>
                          ))}
                        </ul>
                        {myTeam && (
                          <div className="mt-3 flex items-center gap-3">
                            <AvatarStack
                              people={myTeam.members.map((member) => {
                                const student = state.students.find(
                                  (s) => s.id === member.studentId
                                );
                                const name = student?.name ?? member.studentId;
                                return {
                                  name,
                                  initials: name
                                    .split(' ')
                                    .map((part) => part[0])
                                    .slice(0, 2)
                                    .join('')
                                    .toUpperCase(),
                                };
                              })}
                            />
                            <p className="text-sm text-[var(--ink-2)]">
                              {myTeam.name} · {myTeam.members.length} students
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </m.div>
            </div>
          </section>

          {/* Who it's for */}
          <section id="roles" aria-labelledby="roles-heading" className="scroll-mt-20">
            <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
              <m.div {...rise}>
                <h2
                  id="roles-heading"
                  className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl"
                >
                  One platform, three sides of the same project.
                </h2>
              </m.div>
              <div className="mt-8 grid gap-4 md:grid-cols-3">
                {ROLES.map((role) => (
                  <m.article
                    key={role.title}
                    {...rise}
                    className="card-surface flex flex-col rounded-xl p-5 sm:p-6"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-ink)]">
                      <role.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-xl font-semibold">{role.title}</h3>
                    <p className="mt-2 flex-1 text-[15px] leading-relaxed text-[var(--ink-2)]">
                      {role.line}
                    </p>
                    <Link
                      to={role.to}
                      className="mt-5 inline-flex min-h-11 items-center gap-1.5 self-start rounded-md bg-[var(--brand)] px-4 text-sm font-semibold text-white transition-opacity duration-150 hover:opacity-90"
                    >
                      {role.cta}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </m.article>
                ))}
              </div>
              <p className="mt-4 text-sm text-[var(--ink-3)]">
                Demo dataset: {state.projects.length} problems,{' '}
                {state.students.length} students, {state.faculty.length}{' '}
                faculty, {state.companies.length} companies. Synthetic sample
                data, not real customers.
              </p>
            </div>
          </section>

          {/* How it works */}
          <section
            id="how-it-works"
            aria-labelledby="how-heading"
            className="scroll-mt-20 border-y border-[var(--line)] bg-[var(--ground-2)]"
          >
            <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
              <m.h2
                {...rise}
                id="how-heading"
                className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl"
              >
                From a company problem to a delivered project.
              </m.h2>
              <ol className="mt-10 grid gap-x-8 gap-y-8 md:grid-cols-2 lg:grid-cols-4">
                {STEPS.map((step, index) => (
                  <m.li
                    key={step.title}
                    {...rise}
                    className="border-t-2 border-[var(--ink)] pt-4"
                  >
                    <p className="text-sm font-semibold tabular-nums text-[var(--brand-text)]">
                      {index + 1}
                    </p>
                    <h3 className="mt-2 text-lg font-semibold leading-snug">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-[var(--ink-2)]">
                      {step.line}
                    </p>
                  </m.li>
                ))}
              </ol>
            </div>
          </section>

          {/* Explainable matching */}
          <section
            id="matching"
            aria-labelledby="matching-heading"
            className="scroll-mt-20"
          >
            <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8 lg:py-20">
              <m.div {...rise} className="lg:col-span-5">
                <h2
                  id="matching-heading"
                  className="text-3xl font-semibold tracking-tight sm:text-4xl"
                >
                  No black-box scores.
                </h2>
                <p className="mt-4 text-lg leading-relaxed text-[var(--ink-2)]">
                  Every match is broken into the skills you have, the ones
                  below target, and the ones missing, so a student, a company
                  and a mentor all see the same reasoning.
                </p>
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--ink-2)]">
                  Skills are self-declared for now. Evidence weighting, where
                  linked proof and faculty endorsement count for more, is
                  planned next.
                </p>
                <Link
                  to="/login?role=student"
                  className="mt-6 inline-flex min-h-11 items-center gap-1.5 rounded-md border border-[var(--line-strong)] px-4 text-sm font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
                >
                  See your matches
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </m.div>
              <m.div
                {...rise}
                className="card-surface rounded-xl p-5 sm:p-6 lg:col-span-7"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--ink-3)]">
                      {activeStudent.name} · {companyName(sample.project.companyId)}
                    </p>
                    <p className="mt-1 text-xl font-semibold leading-snug">
                      {sample.project.title}
                    </p>
                  </div>
                  <FitRing
                    score={sample.compat.compatibilityScore}
                    label="match"
                  />
                </div>
                <div className="mt-4">
                  <SkillRows
                    have={skillsByClass(sample.compat, 'Direct Match')}
                    belowTarget={skillsByClass(
                      sample.compat,
                      'Proficiency Gap'
                    )}
                    missing={skillsByClass(sample.compat, 'Missing')}
                  />
                </div>
                <ul className="mt-5 space-y-3 border-t border-[var(--line)] pt-4">
                  {sample.compat.skillGaps.slice(0, 4).map((gap) => (
                    <li key={gap.skillName}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium">{gap.skillName}</span>
                        <span className="tabular-nums text-[var(--ink-2)]">
                          You {gap.studentProficiency ?? 0} · needs{' '}
                          {gap.requiredProficiency}
                        </span>
                      </div>
                      <div
                        className="relative mt-1.5 h-2 rounded-full bg-[var(--ground-2)]"
                        role="img"
                        aria-label={`${gap.skillName}: your proficiency ${gap.studentProficiency ?? 0} of 100, project needs ${gap.requiredProficiency}`}
                      >
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-[var(--brand)]"
                          style={{
                            width: `${Math.min(100, gap.studentProficiency ?? 0)}%`,
                          }}
                        />
                        <div
                          className="absolute inset-y-[-2px] w-0.5 bg-[var(--ink)]"
                          style={{
                            left: `${Math.min(100, gap.requiredProficiency)}%`,
                          }}
                          aria-hidden="true"
                        />
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[13px] text-[var(--ink-3)]">
                  Blue bar is the student. Black tick is the level the project
                  needs. Sample from the demo dataset.
                </p>
              </m.div>
            </div>
          </section>

          {/* Honest proof */}
          <section
            aria-labelledby="proof-heading"
            className="border-y border-[var(--line)] bg-[var(--ground-2)]"
          >
            <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
              <m.h2
                {...rise}
                id="proof-heading"
                className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl"
              >
                What is actually built.
              </m.h2>
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {PROOF.map((item) => (
                  <m.article
                    key={item.title}
                    {...rise}
                    className="card-surface rounded-xl p-5"
                  >
                    <item.icon
                      className="h-6 w-6 text-[var(--brand)]"
                      aria-hidden="true"
                    />
                    <h3 className="mt-3 text-lg font-semibold">{item.title}</h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--ink-2)]">
                      {item.line}
                    </p>
                  </m.article>
                ))}
              </div>
            </div>
          </section>

          {/* Final CTA */}
          <section aria-labelledby="cta-heading">
            <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
              <m.div
                {...rise}
                className="rounded-xl bg-[var(--accent)] px-6 py-12 text-[var(--accent-ink)] sm:px-10"
              >
                <h2
                  id="cta-heading"
                  className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl"
                >
                  Post a problem, or join a team solving one.
                </h2>
                <p className="mt-3 max-w-xl text-lg leading-relaxed opacity-80">
                  Pick your side. The matching explains itself either way.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    to="/login?role=company"
                    className="inline-flex min-h-12 items-center gap-2 rounded-md bg-[var(--brand)] px-5 text-[15px] font-semibold text-white transition-opacity duration-150 hover:opacity-90"
                  >
                    Post a problem
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/login?role=student"
                    className="inline-flex min-h-12 items-center gap-2 rounded-md border border-current px-5 text-[15px] font-medium transition-opacity duration-150 hover:opacity-80"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Join as a student
                  </Link>
                </div>
              </m.div>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    </LazyMotion>
  );
}
