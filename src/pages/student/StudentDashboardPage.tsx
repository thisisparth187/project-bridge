import { ArrowRight, Check, TriangleAlert, X } from 'lucide-react';
import { LazyMotion, domAnimation, m, useReducedMotion } from 'motion/react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import { ProjectCard } from '../../components/projects/ProjectCard';
import {
  FitRing,
  HowItWorks,
  widgetMotionProps,
} from '../../components/dashboard/DashboardWidgets';
import { useDemo } from '../../context/DemoContext';
import type { ApplicationStatus, SkillCompatibilityResult } from '../../types/domain';
import { getApplicationStatusTone } from '../../utils/badgeTones';
import { calculateProjectDifficulty } from '../../utils/projectDifficulty';
import { evaluateStudentProjectCompatibility } from '../../utils/skillMatching';

function skillsByClass(
  compat: SkillCompatibilityResult,
  classification: SkillCompatibilityResult['skillGaps'][number]['classification']
) {
  return compat.skillGaps
    .filter((g) => g.classification === classification)
    .map((g) => g.skillName);
}

const HOW_IT_WORKS = [
  'A company posts a real problem',
  'Project Bridge extracts the skills it needs',
  'Student teams are matched with faculty and industry mentors',
  'Milestones are tracked until delivery',
];

const PIPELINE_STAGES: ApplicationStatus[] = ['Submitted', 'Shortlisted', 'Selected'];

export function StudentDashboardPage() {
  const { state, activeStudent } = useDemo();
  const reduceMotion = useReducedMotion();

  const companyMap = useMemo(
    () => new Map(state.companies.map((c) => [c.id, c])),
    [state.companies]
  );
  const projectMap = useMemo(
    () => new Map(state.projects.map((p) => [p.id, p])),
    [state.projects]
  );
  const studentMap = useMemo(
    () => new Map(state.students.map((s) => [s.id, s])),
    [state.students]
  );

  const myApplications = useMemo(
    () => state.applications.filter((a) => a.studentId === activeStudent.id),
    [state.applications, activeStudent.id]
  );

  const myTeams = useMemo(
    () =>
      state.teams.filter((t) =>
        t.members.some((m) => m.studentId === activeStudent.id)
      ),
    [state.teams, activeStudent.id]
  );

  const checklist = useMemo(
    () => [
      { label: 'Write a short bio', done: activeStudent.bio.trim().length > 20 },
      { label: 'Add a portfolio or GitHub link', done: Boolean(activeStudent.portfolioUrl.trim() || activeStudent.githubUrl) },
      { label: 'List at least 5 skills', done: activeStudent.skills.length >= 5 },
      { label: 'Pick at least 2 interest areas', done: activeStudent.interests.length >= 2 },
      { label: 'Add a LinkedIn link', done: Boolean(activeStudent.linkedinUrl) },
    ],
    [activeStudent]
  );
  const checklistDone = checklist.filter((item) => item.done).length;

  const rankedProjects = useMemo(() => {
    return state.projects
      .map((project) => ({
        project,
        compat: evaluateStudentProjectCompatibility(activeStudent, project),
        difficulty: calculateProjectDifficulty(project, state.students),
      }))
      .sort((a, b) => b.compat.compatibilityScore - a.compat.compatibilityScore);
  }, [state.projects, state.students, activeStudent]);

  const appByProjectId = useMemo(
    () => new Map(myApplications.map((a) => [a.projectId, a])),
    [myApplications]
  );

  const topSkills = useMemo(
    () => [...activeStudent.skills].sort((a, b) => b.proficiency - a.proficiency).slice(0, 5),
    [activeStudent.skills]
  );

  const skillGapsToClose = useMemo(() => {
    const counts = new Map<string, { projects: number; weight: number }>();
    for (const { compat } of rankedProjects.slice(0, 5)) {
      for (const gap of compat.skillGaps) {
        if (gap.classification === 'Missing' || gap.classification === 'Proficiency Gap') {
          const entry = counts.get(gap.skillName) ?? { projects: 0, weight: 0 };
          entry.projects += 1;
          entry.weight += gap.weight;
          counts.set(gap.skillName, entry);
        }
      }
    }
    return [...counts.entries()]
      .map(([skillName, v]) => ({ skillName, ...v }))
      .sort((a, b) => b.projects - a.projects || b.weight - a.weight)
      .slice(0, 4);
  }, [rankedProjects]);

  const topMatch = rankedProjects[0];
  const topMatchApplication = topMatch
    ? appByProjectId.get(topMatch.project.id)
    : undefined;

  const widgetMotion = (index: number) => widgetMotionProps(reduceMotion, index);

  return (
    <WorkspaceLayout role="student">
      <LazyMotion features={domAnimation}>
        <div className="space-y-8">
          {/* What this is, in plain words */}
          <section>
            <p className="truncate text-sm font-medium text-[var(--ink-3)]">
              {activeStudent.name} · {activeStudent.year} · {activeStudent.institution}
            </p>
            <h1 className="mt-1.5 max-w-2xl text-[28px] font-semibold leading-tight text-[var(--ink)] sm:text-4xl">
              Real company problems, matched to your skills.
            </h1>
            <p className="mt-2 max-w-2xl text-base leading-relaxed text-[var(--ink-2)]">
              Companies post real problems here. We extract the skills each problem
              needs and match student teams with faculty and industry mentors.
              Every score shows what you have and what you are missing.
            </p>
          </section>

          {/* One next step: the top match, with ring + fact tiles */}
          <section aria-labelledby="next-step-heading">
            <h2 id="next-step-heading" className="text-xl font-semibold text-[var(--ink)]">
              Your next step
            </h2>
            {topMatch ? (
              <m.article
                data-attention="main"
                {...widgetMotion(0)}
                className="card-surface mt-3 rounded-xl p-5 sm:p-6"
              >
                <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 max-w-2xl">
                    <p className="text-sm font-medium text-[var(--ink-3)]">
                      {companyMap.get(topMatch.project.companyId)?.name} ·{' '}
                      {topMatch.project.domain}
                    </p>
                    <h3 className="mt-1 text-[22px] font-semibold leading-snug text-[var(--ink)] sm:text-2xl">
                      {topMatch.project.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-base leading-relaxed text-[var(--ink-2)]">
                      {topMatch.project.summary}
                    </p>

                    <div className="mt-3.5 space-y-2">
                      {skillsByClass(topMatch.compat, 'Direct Match').length > 0 && (
                        <p className="flex flex-wrap items-center gap-1.5 text-sm">
                          <span className="font-medium text-[var(--ink-2)]">You have:</span>
                          {skillsByClass(topMatch.compat, 'Direct Match').map((skill) => (
                            <Badge key={skill} tone="success">
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              {skill}
                            </Badge>
                          ))}
                        </p>
                      )}
                      {skillsByClass(topMatch.compat, 'Proficiency Gap').length > 0 && (
                        <p className="flex flex-wrap items-center gap-1.5 text-sm">
                          <span className="font-medium text-[var(--ink-2)]">Below target:</span>
                          {skillsByClass(topMatch.compat, 'Proficiency Gap').map((skill) => (
                            <Badge key={skill} tone="warning">
                              <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" />
                              {skill}
                            </Badge>
                          ))}
                        </p>
                      )}
                      {skillsByClass(topMatch.compat, 'Missing').length > 0 && (
                        <p className="flex flex-wrap items-center gap-1.5 text-sm">
                          <span className="font-medium text-[var(--ink-2)]">Missing:</span>
                          {skillsByClass(topMatch.compat, 'Missing').map((skill) => (
                            <Badge key={skill} tone="danger">
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              {skill}
                            </Badge>
                          ))}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <Link
                        to={`/student/projects/${topMatch.project.id}`}
                        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--brand)] px-5 text-[15px] font-semibold text-[var(--brand-ink)] transition-colors duration-150 hover:bg-[var(--brand-hover)]"
                      >
                        View this project
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <Link
                        to="/student/projects"
                        className="inline-flex min-h-11 items-center rounded-lg border border-[var(--line-strong)] px-5 text-[15px] font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
                      >
                        See all projects
                      </Link>
                      {topMatchApplication && (
                        <Badge tone={getApplicationStatusTone(topMatchApplication.status)}>
                          You applied: {topMatchApplication.status}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-4 lg:flex-col lg:items-end">
                    <FitRing score={topMatch.compat.compatibilityScore} label="match" />
                    <div className="grid grid-cols-2 gap-2 lg:w-44">
                      <div className="rounded-lg bg-[var(--highlight)] p-3 text-[var(--highlight-ink)]">
                        <p className="text-xl font-semibold leading-none tabular-nums">
                          {topMatch.project.durationWeeks} wks
                        </p>
                        <p className="mt-1 text-[13px] font-medium">duration</p>
                      </div>
                      <div className="rounded-lg bg-[var(--ground-2)] p-3">
                        <p className="text-xl font-semibold leading-none text-[var(--ink)] tabular-nums">
                          {topMatch.project.teamSizeMin}–{topMatch.project.teamSizeMax}
                        </p>
                        <p className="mt-1 text-[13px] font-medium text-[var(--ink-3)]">
                          team size
                        </p>
                      </div>
                      <div className="col-span-2 rounded-lg bg-[var(--ground-2)] p-3">
                        <p className="text-[15px] font-semibold text-[var(--ink)]">
                          {topMatch.difficulty.tier} difficulty
                        </p>
                        <p className="mt-0.5 text-[13px] text-[var(--ink-3)]">
                          {topMatch.project.projectType} · {topMatch.project.preferredLevel}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </m.article>
            ) : (
              <div className="card-surface mt-3 rounded-xl p-6">
                <p className="text-base text-[var(--ink-2)]">
                  No projects are open yet. Add your skills so we can match you when
                  companies post problems.
                </p>
                <Link
                  to="/student/profile"
                  className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-[var(--brand)] px-5 text-[15px] font-semibold text-[var(--brand-ink)] transition-colors duration-150 hover:bg-[var(--brand-hover)]"
                >
                  Add your skills
                </Link>
              </div>
            )}

            <HowItWorks steps={HOW_IT_WORKS} />
          </section>

          {/* Bento widgets: pipeline, checklist, team */}
          <section aria-label="Your progress" className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <m.div {...widgetMotion(1)} className="card-surface min-w-0 rounded-xl p-5 md:col-span-2">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-[var(--ink)]">Your applications</h2>
                <Link
                  to="/student/applications"
                  className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
                >
                  View all
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              {myApplications.length === 0 ? (
                <>
                  <p className="mt-2 text-[15px] leading-relaxed text-[var(--ink-2)]">
                    You have not applied yet. Start with your top match above.
                  </p>
                  <Link
                    to="/student/projects"
                    className="mt-3 inline-flex min-h-11 items-center rounded-lg border border-[var(--line-strong)] px-4 text-sm font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
                  >
                    Browse projects
                  </Link>
                </>
              ) : (
                <>
                  <ol className="mt-4 grid grid-cols-3 gap-2" aria-label="Application pipeline">
                    {PIPELINE_STAGES.map((stage) => {
                      const count = myApplications.filter((a) => a.status === stage).length;
                      const reached = count > 0;
                      return (
                        <li
                          key={stage}
                          className={`rounded-lg p-3 ${
                            reached
                              ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
                              : 'bg-[var(--ground-2)] text-[var(--ink-3)]'
                          }`}
                        >
                          <p className="text-2xl font-semibold leading-none tabular-nums">{count}</p>
                          <p className="mt-1 text-[13px] font-medium">{stage}</p>
                        </li>
                      );
                    })}
                  </ol>
                  <ul className="mt-2 divide-y divide-[var(--line)]">
                    {myApplications.slice(0, 2).map((application) => {
                      const project = projectMap.get(application.projectId);
                      if (!project) return null;
                      return (
                        <li key={application.id} className="flex items-start justify-between gap-3 py-3">
                          <div className="min-w-0">
                            <Link
                              to={`/student/projects/${project.id}`}
                              className="rounded-sm text-[15px] font-semibold text-[var(--ink)] transition-colors duration-150 hover:underline hover:underline-offset-4"
                            >
                              {project.title}
                            </Link>
                            <p className="mt-0.5 text-sm text-[var(--ink-3)]">
                              {companyMap.get(project.companyId)?.name} · Applied {application.appliedAt}
                            </p>
                          </div>
                          <Badge tone={getApplicationStatusTone(application.status)}>
                            {application.status}
                          </Badge>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="mt-3 rounded-lg bg-[var(--brand-soft)] p-3 text-sm leading-relaxed text-[var(--ink-2)]">
                    Shortlisted means the company is reviewing your fit. Selected
                    means you join the team and milestones start.
                  </p>
                </>
              )}
            </m.div>

            <m.div {...widgetMotion(2)} className="card-surface min-w-0 rounded-xl p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-[var(--ink)]">Profile checklist</h2>
                <span className="rounded-full bg-[var(--highlight)] px-2.5 py-1 text-[13px] font-semibold text-[var(--highlight-ink)] tabular-nums">
                  {checklistDone} of {checklist.length}
                </span>
              </div>
              <div className="mt-3">
                <ProgressBar
                  value={(checklistDone / checklist.length) * 100}
                  label="Profile checklist progress"
                />
              </div>
              <ul className="mt-3 space-y-1">
                {checklist.map((item) => (
                  <li key={item.label} className="flex min-h-8 items-center gap-2.5 text-sm">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        item.done
                          ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--brand-ink)]'
                          : 'border-[var(--line-strong)] text-transparent'
                      }`}
                      aria-hidden="true"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span className={item.done ? 'text-[var(--ink-3)] line-through' : 'font-medium text-[var(--ink)]'}>
                      {item.label}
                      <span className="sr-only">{item.done ? ' (done)' : ' (not done)'}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <Link
                to="/student/profile"
                className="mt-2 inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
              >
                Edit profile
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </m.div>

            <m.div {...widgetMotion(3)} className="card-surface min-w-0 rounded-xl p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-[var(--ink)]">Your team</h2>
                <Link
                  to="/student/teams"
                  className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
                >
                  Teams
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              {myTeams.length === 0 ? (
                <p className="mt-2 text-[15px] leading-relaxed text-[var(--ink-2)]">
                  Not on a team yet. We suggest teammates whose skills cover your gaps.
                </p>
              ) : (
                <ul className="mt-3 space-y-4">
                  {myTeams.slice(0, 2).map((team) => {
                    const project = projectMap.get(team.projectId);
                    return (
                      <li key={team.id}>
                        <div className="flex -space-x-2" aria-hidden="true">
                          {team.members.slice(0, 4).map((member, i) => (
                            <span
                              key={member.studentId}
                              className={`flex h-10 w-10 items-center justify-center rounded-full border-2 border-[var(--raised)] text-[13px] font-semibold ${
                                i === 0
                                  ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
                                  : i === 1
                                    ? 'bg-[var(--highlight)] text-[var(--highlight-ink)]'
                                    : 'bg-[var(--accent)] text-[var(--accent-ink)]'
                              }`}
                            >
                              {studentMap.get(member.studentId)?.avatarInitials ?? '?'}
                            </span>
                          ))}
                        </div>
                        <p className="mt-2.5 text-[15px] font-semibold text-[var(--ink)]">{team.name}</p>
                        {project && (
                          <p className="mt-0.5 text-sm text-[var(--ink-3)]">{project.title}</p>
                        )}
                        <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-2)]">
                          {team.members
                            .map((m) => `${studentMap.get(m.studentId)?.name ?? 'Student'} (${m.suggestedRole})`)
                            .join(' · ')}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </m.div>
          </section>

          {/* Ranked projects */}
          <section aria-labelledby="ranked-heading">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 id="ranked-heading" className="text-xl font-semibold text-[var(--ink)]">
                  More projects ranked for you
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-3)]">
                  Ranked by how well each problem&apos;s required skills match your profile.
                </p>
              </div>
              <Link
                to="/student/projects"
                className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-md px-2 text-sm font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
              >
                Explore all
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            {rankedProjects.length <= 1 ? (
              <p className="card-surface mt-4 rounded-xl p-6 text-base text-[var(--ink-2)]">
                No other projects are open right now.
              </p>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-2 [&>*]:min-w-0">
                {rankedProjects.slice(1, 5).map(({ project, compat, difficulty }) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    company={companyMap.get(project.companyId)}
                    compatibilityScore={compat.compatibilityScore}
                    difficulty={difficulty}
                    applicationStatus={appByProjectId.get(project.id)?.status}
                    matchedSkills={skillsByClass(compat, 'Direct Match')}
                    missingSkills={skillsByClass(compat, 'Missing')}
                    to={`/student/projects/${project.id}`}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Skill coverage + gaps */}
          <section className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
            <m.div {...widgetMotion(4)} className="card-surface rounded-xl p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-[var(--ink)]">Your skill coverage</h2>
                <Link
                  to="/student/profile"
                  className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
                >
                  Edit skills
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <p className="mt-1 text-sm text-[var(--ink-3)]">
                Skills you listed yourself, strongest first.
              </p>
              {topSkills.length === 0 ? (
                <p className="mt-4 text-[15px] text-[var(--ink-2)]">
                  No skills listed yet. Matches need your skills to rank projects for you.
                </p>
              ) : (
                <div className="mt-4 space-y-3.5">
                  {topSkills.map((skill) => (
                    <div key={skill.skillName}>
                      <div className="mb-1.5 flex items-center justify-between text-sm">
                        <span className="font-medium text-[var(--ink)]">{skill.skillName}</span>
                        <span className="tabular-nums text-[var(--ink-3)]">{skill.proficiency}/100</span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`${skill.skillName} proficiency`}
                        aria-valuenow={skill.proficiency}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--ground-2)]"
                      >
                        <m.div
                          className="h-full rounded-full bg-[var(--brand)]"
                          initial={{ width: reduceMotion ? `${skill.proficiency}%` : '0%' }}
                          animate={{ width: `${skill.proficiency}%` }}
                          transition={{ duration: reduceMotion ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </m.div>

            <m.div {...widgetMotion(5)} className="card-surface rounded-xl p-5">
              <h2 className="text-lg font-semibold text-[var(--ink)]">Skill gaps to close</h2>
              <p className="mt-1 text-sm text-[var(--ink-3)]">
                Skills that most often block your top matches.
              </p>
              {skillGapsToClose.length === 0 ? (
                <p className="mt-4 text-[15px] text-[var(--ink-2)]">
                  Your listed skills cover your top matches. Keep your profile current
                  as you learn new things.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-[var(--line)]">
                  {skillGapsToClose.map((gap) => (
                    <li key={gap.skillName} className="flex items-center justify-between gap-3 py-3.5">
                      <span className="flex items-center gap-2 text-[15px] font-medium text-[var(--ink)]">
                        <TriangleAlert className="h-4 w-4 shrink-0 text-[var(--warning)]" aria-hidden="true" />
                        {gap.skillName}
                      </span>
                      <span className="text-sm text-[var(--ink-3)]">
                        Blocks {gap.projects} of your top {Math.min(5, rankedProjects.length)} matches
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <Link
                to="/student/profile"
                className="mt-2 inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
              >
                Update your skills
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </m.div>
          </section>
        </div>
      </LazyMotion>
    </WorkspaceLayout>
  );
}
