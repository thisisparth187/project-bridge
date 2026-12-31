import { ArrowRight, Check, Plus, TriangleAlert, X } from 'lucide-react';
import { LazyMotion, domAnimation, m, useReducedMotion } from 'motion/react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import {
  AvatarStack,
  FitRing,
  HowItWorks,
  PipelineTiles,
  ProjectFactTiles,
  SkillRows,
  widgetMotionProps,
} from '../../components/dashboard/DashboardWidgets';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import { useDemo } from '../../context/DemoContext';
import type { ApplicationStatus, SkillCompatibilityResult } from '../../types/domain';
import {
  getApplicationStatusTone,
  getDifficultyTone,
  getMentorshipStatusTone,
} from '../../utils/badgeTones';
import { matchIndustryMentorsToProject } from '../../utils/mentorMatching';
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
  'You post a real problem',
  'Project Bridge extracts the skills it needs',
  'Student teams are matched with faculty and industry mentors',
  'Milestones are tracked until delivery',
];

const PIPELINE_STAGES: ApplicationStatus[] = ['Submitted', 'Shortlisted', 'Selected'];

export function CompanyDashboardPage() {
  const { state, activeCompany } = useDemo();
  const reduceMotion = useReducedMotion();
  const widgetMotion = (index: number) => widgetMotionProps(reduceMotion, index);

  const studentMap = useMemo(
    () => new Map(state.students.map((s) => [s.id, s])),
    [state.students]
  );
  const facultyMap = useMemo(
    () => new Map(state.faculty.map((f) => [f.id, f])),
    [state.faculty]
  );

  const companyProjects = useMemo(
    () => state.projects.filter((p) => p.companyId === activeCompany.id),
    [state.projects, activeCompany.id]
  );
  const projectMap = useMemo(
    () => new Map(companyProjects.map((p) => [p.id, p])),
    [companyProjects]
  );
  const companyApps = useMemo(
    () => state.applications.filter((a) => projectMap.has(a.projectId)),
    [state.applications, projectMap]
  );

  /* Review queue: applicants still awaiting a decision, newest decision first.
     Submitted (not yet reviewed) before Shortlisted (awaiting final pick). */
  const reviewQueue = useMemo(() => {
    const rank = (status: ApplicationStatus) =>
      status === 'Submitted' ? 0 : status === 'Shortlisted' ? 1 : 2;
    return companyApps
      .filter((a) => a.status === 'Submitted' || a.status === 'Shortlisted')
      .map((application) => {
        const project = projectMap.get(application.projectId)!;
        const student = studentMap.get(application.studentId);
        const compat = student
          ? evaluateStudentProjectCompatibility(student, project)
          : null;
        return { application, project, student, compat };
      })
      .filter((item) => item.student && item.compat)
      .sort(
        (a, b) =>
          rank(a.application.status) - rank(b.application.status) ||
          (b.compat?.compatibilityScore ?? 0) - (a.compat?.compatibilityScore ?? 0)
      );
  }, [companyApps, projectMap, studentMap]);

  const topReview = reviewQueue[0];

  const projectRows = useMemo(
    () =>
      companyProjects.map((project) => {
        const apps = companyApps.filter((a) => a.projectId === project.id);
        const facultyRequests = state.mentorshipRequests.filter(
          (mr) => mr.projectId === project.id
        );
        const acceptedFaculty = facultyRequests.find((mr) => mr.status === 'Accepted');
        const pendingFaculty = facultyRequests.find((mr) => mr.status === 'Pending');
        const industryMentor = matchIndustryMentorsToProject(
          state.industryMentors,
          state.companies,
          project
        )[0];
        const milestones = state.milestones
          .filter((ms) => ms.projectId === project.id)
          .sort((a, b) => a.order - b.order);
        const nextMilestone = milestones.find((ms) => ms.status !== 'Completed');
        const team = state.teams.find((t) => t.projectId === project.id);
        return {
          project,
          apps,
          difficulty: calculateProjectDifficulty(project, state.students),
          facultyMentor: acceptedFaculty
            ? { name: facultyMap.get(acceptedFaculty.facultyId)?.name, status: 'Accepted' as const }
            : pendingFaculty
              ? { name: facultyMap.get(pendingFaculty.facultyId)?.name, status: 'Pending' as const }
              : null,
          industryMentor,
          milestones,
          nextMilestone,
          team,
        };
      }),
    [
      companyProjects,
      companyApps,
      state.mentorshipRequests,
      state.industryMentors,
      state.companies,
      state.milestones,
      state.teams,
      state.students,
      facultyMap,
    ]
  );

  /* Activity scoped to this company: only its own projects / its own actions. */
  const scopedActivity = useMemo(() => {
    const titles = new Set(companyProjects.map((p) => p.title));
    return state.activityFeed
      .filter((item) => titles.has(item.target) || item.actor === activeCompany.name)
      .slice(0, 5);
  }, [state.activityFeed, companyProjects, activeCompany.name]);

  const totals = PIPELINE_STAGES.map((stage) => ({
    label: stage,
    count: companyApps.filter((a) => a.status === stage).length,
  }));
  const projectsWithFaculty = projectRows.filter(
    (row) => row.facultyMentor?.status === 'Accepted'
  ).length;

  return (
    <WorkspaceLayout role="company">
      <LazyMotion features={domAnimation}>
        <div className="space-y-6 sm:space-y-8">
          {/* What this is, in plain words + primary CTA */}
          <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[var(--ink-3)]">
                {activeCompany.name} · {activeCompany.industry} · {activeCompany.location}
              </p>
              <h1 className="mt-1.5 max-w-2xl text-[26px] font-semibold leading-tight sm:text-4xl text-[var(--ink)] sm:text-4xl">
                Post a real problem. Get a matched team.
              </h1>
              <p className="mt-2 line-clamp-2 max-w-2xl text-base leading-relaxed text-[var(--ink-2)] sm:line-clamp-none">
                Project Bridge extracts the skills your problem needs, then matches
                student teams with faculty and industry mentors. Every applicant
                score shows what they have and what they are missing.
              </p>
            </div>
            <Link
              to="/company/projects/new"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-lg bg-[var(--brand)] px-5 text-[15px] font-semibold text-[var(--brand-ink)] transition-colors duration-150 hover:bg-[var(--brand-hover)] lg:self-auto"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
              Post a project
            </Link>
          </section>

          {/* Next step: review queue */}
          <section aria-labelledby="review-heading">
            <div className="flex flex-wrap items-center gap-3">
              <h2 id="review-heading" className="text-xl font-semibold text-[var(--ink)]">
                Needs your review
              </h2>
              {reviewQueue.length > 0 && (
                <span className="rounded-full bg-[var(--highlight)] px-2.5 py-1 text-[13px] font-semibold text-[var(--highlight-ink)] tabular-nums">
                  {reviewQueue.length} waiting
                </span>
              )}
            </div>

            {topReview && topReview.student && topReview.compat ? (
              <>
                <m.article
                  data-attention="main"
                  {...widgetMotion(0)}
                  className="card-surface mt-3 rounded-xl p-4 sm:p-6"
                >
                  <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 max-w-2xl">
                      <p className="text-sm font-medium text-[var(--ink-3)]">
                        {topReview.project.title} · Applied {topReview.application.appliedAt}
                      </p>
                      <h3 className="mt-1 text-[22px] font-semibold leading-snug text-[var(--ink)] sm:text-2xl">
                        {topReview.student.name}
                      </h3>
                      <p className="mt-1 text-[15px] text-[var(--ink-2)]">
                        {topReview.student.year} · {topReview.student.institution}
                      </p>
                      <p className="mt-2 line-clamp-2 text-base leading-relaxed text-[var(--ink-2)]">
                        {topReview.application.note}
                      </p>
                      <div className="mt-3.5">
                        <SkillRows
                          haveLabel="Has:"
                          have={skillsByClass(topReview.compat, 'Direct Match')}
                          belowTarget={skillsByClass(topReview.compat, 'Proficiency Gap')}
                          missing={skillsByClass(topReview.compat, 'Missing')}
                          maxPerRow={3}
                        />
                      </div>
                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <Link
                          to={`/company/projects/${topReview.project.id}/applicants`}
                          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--brand)] px-5 text-[15px] font-semibold text-[var(--brand-ink)] transition-colors duration-150 hover:bg-[var(--brand-hover)]"
                        >
                          Review applicant
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <Link
                          to="/company/applicants"
                          className="inline-flex min-h-11 items-center rounded-lg border border-[var(--line-strong)] px-5 text-[15px] font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
                        >
                          All applicants
                        </Link>
                        <Badge tone={getApplicationStatusTone(topReview.application.status)}>
                          {topReview.application.status}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-4 lg:flex-col lg:items-end">
                      <FitRing score={topReview.compat.compatibilityScore} label="fit" />
                      <ProjectFactTiles
                        project={topReview.project}
                        difficulty={calculateProjectDifficulty(
                          topReview.project,
                          state.students
                        )}
                      />
                    </div>
                  </div>
                </m.article>

                {reviewQueue.length > 1 && (
                  <ul className="card-surface mt-4 divide-y divide-[var(--line)] rounded-xl px-5">
                    {reviewQueue.slice(1, 4).map(({ application, project, student, compat }) => (
                      <li
                        key={application.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[13px] font-semibold text-[var(--accent-ink)]"
                            aria-hidden="true"
                          >
                            {student?.avatarInitials}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[15px] font-semibold text-[var(--ink)]">
                              {student?.name}
                              <span className="ml-2 font-semibold tabular-nums text-[var(--brand-text)]">
                                {compat?.compatibilityScore}% fit
                              </span>
                            </p>
                            <p className="truncate text-sm text-[var(--ink-3)]">
                              {project.title} · {application.status}
                            </p>
                          </div>
                        </div>
                        <Link
                          to={`/company/projects/${project.id}/applicants`}
                          className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm font-semibold text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
                        >
                          Review
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <div className="card-surface mt-3 rounded-xl p-6">
                <p className="text-base leading-relaxed text-[var(--ink-2)]">
                  {companyProjects.length === 0
                    ? 'No projects yet. Post your first problem and matched student teams will apply here.'
                    : 'No applicants are waiting on you. New applications to your projects will show up here for review.'}
                </p>
                <Link
                  to={companyProjects.length === 0 ? '/company/projects/new' : '/company/applicants'}
                  className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--brand)] px-5 text-[15px] font-semibold text-[var(--brand-ink)] transition-colors duration-150 hover:bg-[var(--brand-hover)]"
                >
                  {companyProjects.length === 0 ? 'Post your first project' : 'See all applicants'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}

            <HowItWorks steps={HOW_IT_WORKS} />
          </section>

          {/* Bento: pipeline totals, mentor coverage, scoped activity */}
          <section aria-label="Pipeline and activity" className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
            <m.div {...widgetMotion(1)} className="card-surface min-w-0 rounded-xl p-5 md:col-span-2">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-[var(--ink)]">Applicant pipeline</h2>
                <Link
                  to="/company/applicants"
                  className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
                >
                  View all
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <p className="mt-1 text-sm text-[var(--ink-3)]">
                Across {companyProjects.length}{' '}
                {companyProjects.length === 1 ? 'project' : 'projects'} ·{' '}
                {companyApps.length} {companyApps.length === 1 ? 'applicant' : 'applicants'} total
              </p>
              <div className="mt-4">
                <PipelineTiles stages={totals} />
              </div>
              <p className="mt-3 rounded-lg bg-[var(--brand-soft)] p-3 text-sm leading-relaxed text-[var(--ink-2)]">
                Submitted means waiting for your review. Shortlisted means you are
                comparing finalists. Selected joins the team and milestones start.
              </p>
            </m.div>

            <m.div {...widgetMotion(2)} className="card-surface min-w-0 rounded-xl p-5">
              <h2 className="text-lg font-semibold text-[var(--ink)]">Mentor coverage</h2>
              <p className="mt-3 text-4xl font-semibold leading-none text-[var(--ink)] tabular-nums">
                {projectsWithFaculty}
                <span className="text-xl text-[var(--ink-3)]"> / {companyProjects.length}</span>
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-2)]">
                projects have an accepted faculty mentor. Industry mentors are
                matched per project below.
              </p>
              {projectRows.some((row) => row.facultyMentor?.status === 'Pending') && (
                <p className="mt-3 flex items-start gap-2 text-sm text-[var(--ink-2)]">
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" aria-hidden="true" />
                  A faculty mentorship request is still pending a reply.
                </p>
              )}
            </m.div>

            <m.div {...widgetMotion(3)} className="card-surface min-w-0 rounded-xl p-5">
              <h2 className="text-lg font-semibold text-[var(--ink)]">Your activity</h2>
              <p className="mt-1 text-sm text-[var(--ink-3)]">
                Only {activeCompany.name} projects.
              </p>
              {scopedActivity.length === 0 ? (
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--ink-2)]">
                  Nothing yet. Applications and milestone updates on your projects
                  will show here.
                </p>
              ) : (
                <ul className="mt-1 divide-y divide-[var(--line)]">
                  {scopedActivity.map((item) => (
                    <li key={item.id} className="py-3">
                      <p className="text-sm leading-relaxed text-[var(--ink)]">
                        <span className="font-semibold">{item.actor}</span> {item.action}{' '}
                        <span className="font-medium">{item.target}</span>
                      </p>
                      <p className="mt-0.5 text-[13px] text-[var(--ink-3)]">{item.timestamp}</p>
                    </li>
                  ))}
                </ul>
              )}
            </m.div>
          </section>

          {/* My projects with pipeline widgets */}
          <section aria-labelledby="projects-heading">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 id="projects-heading" className="text-xl font-semibold text-[var(--ink)]">
                  Your projects
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-3)]">
                  Pipeline, mentors and next milestone for each problem you posted.
                </p>
              </div>
              <Link
                to="/company/projects"
                className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-md px-2 text-sm font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
              >
                Manage all
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {projectRows.length === 0 ? (
              <div className="card-surface mt-4 rounded-xl p-6">
                <p className="text-base text-[var(--ink-2)]">
                  You have not posted a project yet.
                </p>
                <Link
                  to="/company/projects/new"
                  className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--brand)] px-5 text-[15px] font-semibold text-[var(--brand-ink)] transition-colors duration-150 hover:bg-[var(--brand-hover)]"
                >
                  <Plus className="h-5 w-5" aria-hidden="true" />
                  Post a project
                </Link>
              </div>
            ) : (
              <div className="mt-4 grid gap-4 xl:grid-cols-2 [&>*]:min-w-0">
                {projectRows.map(
                  ({ project, apps, difficulty, facultyMentor, industryMentor, milestones, nextMilestone, team }) => {
                    const doneCount = milestones.filter((ms) => ms.status === 'Completed').length;
                    return (
                      <m.article
                        key={project.id}
                        {...widgetMotion(4)}
                        className="card-surface flex min-w-0 flex-col rounded-xl p-5 sm:p-6"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="min-w-0 truncate text-sm font-medium text-[var(--ink-3)]">
                            {project.domain} · {project.durationLabel} · Team of{' '}
                            {project.teamSizeMin}–{project.teamSizeMax}
                          </p>
                          <Badge tone={project.status === 'Active' ? 'success' : 'neutral'}>
                            {project.status}
                          </Badge>
                        </div>
                        <h3 className="mt-2 text-lg font-semibold leading-snug text-[var(--ink)]">
                          <Link
                            to={`/company/projects/${project.id}`}
                            className="rounded-sm transition-colors duration-150 hover:underline hover:underline-offset-4"
                          >
                            {project.title}
                          </Link>
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-[15px] leading-relaxed text-[var(--ink-2)]">
                          {project.summary}
                        </p>
                        <p className="mt-3 text-sm leading-relaxed text-[var(--ink-2)]">
                          <span className="font-medium text-[var(--ink-3)]">Skills needed: </span>
                          {project.requiredSkills.slice(0, 4).map((r) => r.skillName).join(', ')}
                          {project.requiredSkills.length > 4 &&
                            `, +${project.requiredSkills.length - 4} more`}
                        </p>

                        <div className="mt-4">
                          <PipelineTiles
                            stages={PIPELINE_STAGES.map((stage) => ({
                              label: stage,
                              count: apps.filter((a) => a.status === stage).length,
                            }))}
                          />
                        </div>

                        <dl className="mt-4 space-y-2 text-sm leading-relaxed">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <dt className="font-medium text-[var(--ink-3)]">Faculty mentor:</dt>
                            <dd className="flex flex-wrap items-center gap-2 text-[var(--ink)]">
                              {facultyMentor?.name ?? 'Not matched yet'}
                              {facultyMentor && (
                                <Badge tone={getMentorshipStatusTone(facultyMentor.status)}>
                                  {facultyMentor.status === 'Accepted' ? (
                                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  ) : (
                                    <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" />
                                  )}
                                  {facultyMentor.status}
                                </Badge>
                              )}
                            </dd>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <dt className="font-medium text-[var(--ink-3)]">Industry mentor:</dt>
                            <dd className="text-[var(--ink)]">
                              {industryMentor
                                ? `${industryMentor.name} · ${industryMentor.compatibilityScore}% fit`
                                : 'Not matched yet'}
                            </dd>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <dt className="font-medium text-[var(--ink-3)]">Difficulty:</dt>
                            <dd>
                              <Badge tone={getDifficultyTone(difficulty.tier)}>
                                {difficulty.tier} difficulty
                              </Badge>
                            </dd>
                          </div>
                          {milestones.length > 0 && (
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <dt className="font-medium text-[var(--ink-3)]">Milestones:</dt>
                              <dd className="text-[var(--ink)]">
                                {doneCount} of {milestones.length} done
                                {nextMilestone &&
                                  ` · Next: ${nextMilestone.title} (${nextMilestone.status}, due ${nextMilestone.dueDate})`}
                              </dd>
                            </div>
                          )}
                        </dl>

                        {team && (
                          <div className="mt-4 flex items-center gap-3">
                            <AvatarStack
                              people={team.members.map((member) => ({
                                initials: studentMap.get(member.studentId)?.avatarInitials ?? '?',
                                name: studentMap.get(member.studentId)?.name ?? 'Student',
                              }))}
                            />
                            <p className="min-w-0 text-sm text-[var(--ink-2)]">
                              <span className="font-semibold text-[var(--ink)]">{team.name}</span>
                              {' · '}
                              {team.members
                                .map((member) => studentMap.get(member.studentId)?.name)
                                .filter(Boolean)
                                .join(', ')}
                            </p>
                          </div>
                        )}

                        <div className="mt-5 flex flex-wrap gap-3 border-t border-[var(--line)] pt-4">
                          <Link
                            to={`/company/projects/${project.id}`}
                            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] transition-colors duration-150 hover:bg-[var(--accent-hover)]"
                          >
                            Manage project
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                          <Link
                            to={`/company/projects/${project.id}/applicants`}
                            className="inline-flex min-h-11 items-center rounded-lg border border-[var(--line-strong)] px-4 text-sm font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
                          >
                            Review applicants ({apps.length})
                          </Link>
                          {apps.some((a) => a.status === 'Rejected') && (
                            <span className="inline-flex items-center gap-1 text-sm text-[var(--ink-3)]">
                              <X className="h-4 w-4" aria-hidden="true" />
                              {apps.filter((a) => a.status === 'Rejected').length} rejected
                            </span>
                          )}
                        </div>
                      </m.article>
                    );
                  }
                )}
              </div>
            )}
          </section>
        </div>
      </LazyMotion>
    </WorkspaceLayout>
  );
}
