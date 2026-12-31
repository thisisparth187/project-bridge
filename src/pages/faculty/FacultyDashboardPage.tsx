import { ArrowRight, Check, TriangleAlert, X } from 'lucide-react';
import { LazyMotion, domAnimation, m, useReducedMotion } from 'motion/react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import {
  AvatarStack,
  FitRing,
  HowItWorks,
  ProjectFactTiles,
  SkillRows,
  widgetMotionProps,
} from '../../components/dashboard/DashboardWidgets';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import { useDemo } from '../../context/DemoContext';
import {
  getMentorshipStatusTone,
  getMilestoneStatusTone,
} from '../../utils/badgeTones';
import { matchFacultyToProject } from '../../utils/mentorMatching';
import { calculateProjectDifficulty } from '../../utils/projectDifficulty';

const HOW_IT_WORKS = [
  'A company posts a real problem',
  'Project Bridge extracts the skills it needs',
  'You are matched where your expertise fits',
  'You guide the team through milestones',
];

export function FacultyDashboardPage() {
  const { state, activeFaculty, respondToMentorshipRequest } = useDemo();
  const reduceMotion = useReducedMotion();
  const widgetMotion = (index: number) => widgetMotionProps(reduceMotion, index);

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

  const myRequests = useMemo(
    () => state.mentorshipRequests.filter((mr) => mr.facultyId === activeFaculty.id),
    [state.mentorshipRequests, activeFaculty.id]
  );

  const enrich = (request: (typeof myRequests)[number]) => {
    const project = projectMap.get(request.projectId);
    if (!project) return null;
    const match = matchFacultyToProject([activeFaculty], project)[0];
    const team = state.teams.find((t) => t.projectId === project.id);
    const selectedStudents = state.applications
      .filter((a) => a.projectId === project.id && a.status === 'Selected')
      .map((a) => studentMap.get(a.studentId))
      .filter(Boolean);
    const milestones = state.milestones
      .filter((ms) => ms.projectId === project.id)
      .sort((a, b) => a.order - b.order);
    return {
      request,
      project,
      company: companyMap.get(project.companyId),
      match,
      difficulty: calculateProjectDifficulty(project, state.students),
      team,
      selectedStudents,
      milestones,
      nextMilestone: milestones.find((ms) => ms.status !== 'Completed'),
      requiredSkills: project.requiredSkills.map((r) => r.skillName),
      missingExpertise: project.requiredSkills
        .map((r) => r.skillName)
        .filter((skill) => !match.matchedSkills.includes(skill)),
    };
  };

  const pendingQueue = useMemo(
    () =>
      myRequests
        .filter((mr) => mr.status === 'Pending')
        .map(enrich)
        .filter((item): item is NonNullable<typeof item> => item !== null)
        .sort((a, b) => b.match.compatibilityScore - a.match.compatibilityScore),
    // enrich reads state maps; recompute when requests/faculty change
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [myRequests, activeFaculty, state]
  );

  const activeMentorships = useMemo(
    () =>
      myRequests
        .filter((mr) => mr.status === 'Accepted')
        .map(enrich)
        .filter((item): item is NonNullable<typeof item> => item !== null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [myRequests, activeFaculty, state]
  );

  const topDecision = pendingQueue[0];

  const matchingProjects = useMemo(() => {
    const decidedProjectIds = new Set(
      myRequests.filter((mr) => mr.status !== 'Declined').map((mr) => mr.projectId)
    );
    return state.projects
      .filter((project) => !decidedProjectIds.has(project.id))
      .map((project) => ({
        project,
        company: companyMap.get(project.companyId),
        match: matchFacultyToProject([activeFaculty], project)[0],
        difficulty: calculateProjectDifficulty(project, state.students),
      }))
      .filter((item) => item.match.compatibilityScore >= 35)
      .sort((a, b) => b.match.compatibilityScore - a.match.compatibilityScore)
      .slice(0, 4);
  }, [state.projects, state.students, activeFaculty, companyMap, myRequests]);

  const topExpertise = useMemo(
    () =>
      [...activeFaculty.expertise]
        .sort((a, b) => b.proficiency - a.proficiency)
        .slice(0, 5),
    [activeFaculty.expertise]
  );

  const decisionButtons = (requestId: string, projectTitle: string) => (
    <div className="flex flex-wrap gap-3">
      <button
        type="button"
        onClick={() => respondToMentorshipRequest(requestId, 'Accepted')}
        aria-label={`Accept mentorship for ${projectTitle}`}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--brand)] px-5 text-[15px] font-semibold text-[var(--brand-ink)] transition-colors duration-150 hover:bg-[var(--brand-hover)]"
      >
        <Check className="h-5 w-5" aria-hidden="true" />
        Accept mentorship
      </button>
      <button
        type="button"
        onClick={() => respondToMentorshipRequest(requestId, 'Declined')}
        aria-label={`Decline mentorship for ${projectTitle}`}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--line-strong)] px-5 text-[15px] font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--negative-bg)] hover:text-[var(--negative)]"
      >
        <X className="h-5 w-5" aria-hidden="true" />
        Decline
      </button>
    </div>
  );

  return (
    <WorkspaceLayout role="faculty">
      <LazyMotion features={domAnimation}>
        <div className="space-y-6 sm:space-y-8">
          {/* What this is, in plain words */}
          <section>
            <p className="truncate text-sm font-medium text-[var(--ink-3)]">
              {activeFaculty.name} · {activeFaculty.department} · {activeFaculty.institution}
            </p>
            <h1 className="mt-1.5 max-w-2xl text-[26px] font-semibold leading-tight text-[var(--ink)] sm:text-4xl">
              Guide student teams on real industry problems.
            </h1>
            <p className="mt-2 line-clamp-2 max-w-2xl text-base leading-relaxed text-[var(--ink-2)] sm:line-clamp-none">
              Companies post real problems on Project Bridge. We extract the skills
              each problem needs and match faculty mentors where their expertise
              fits, with the score explained before you decide.
            </p>
            <p className="mt-3 hidden flex-wrap items-center gap-2 text-sm text-[var(--ink-2)] sm:flex">
              <Badge tone={activeFaculty.availability === 'At Capacity' ? 'danger' : 'success'}>
                {activeFaculty.availability}
              </Badge>
              <span>
                {activeFaculty.experienceYears} years experience ·{' '}
                {activeFaculty.expertise.length} expertise areas listed
              </span>
            </p>
          </section>

          {/* Decision queue first */}
          <section aria-labelledby="decision-heading">
            <div className="flex flex-wrap items-center gap-3">
              <h2 id="decision-heading" className="text-xl font-semibold text-[var(--ink)]">
                Needs your decision
              </h2>
              {pendingQueue.length > 0 && (
                <span className="rounded-full bg-[var(--highlight)] px-2.5 py-1 text-[13px] font-semibold text-[var(--highlight-ink)] tabular-nums">
                  {pendingQueue.length} waiting
                </span>
              )}
            </div>

            {topDecision ? (
              <>
                <m.article
                  data-attention="main"
                  {...widgetMotion(0)}
                  className="card-surface mt-3 rounded-xl p-4 sm:p-6"
                >
                  <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 max-w-2xl">
                      <p className="truncate text-sm font-medium text-[var(--ink-3)]">
                        {topDecision.company?.name} · {topDecision.project.domain} ·
                        Requested {topDecision.request.requestedAt}
                      </p>
                      <h3 className="mt-1 text-[22px] font-semibold leading-snug text-[var(--ink)] sm:text-2xl">
                        {topDecision.project.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-base leading-relaxed text-[var(--ink-2)]">
                        {topDecision.project.summary}
                      </p>
                      <p className="mt-2 line-clamp-2 rounded-lg bg-[var(--brand-soft)] p-3 text-sm leading-relaxed text-[var(--ink-2)] sm:line-clamp-none">
                        <span className="font-semibold text-[var(--ink)]">Why you: </span>
                        {topDecision.match.explanation} {topDecision.request.note}
                      </p>
                      <div className="mt-3.5">
                        <SkillRows
                          haveLabel="Your expertise covers:"
                          have={topDecision.match.matchedSkills}
                          missingLabel="Project also needs:"
                          missing={topDecision.missingExpertise}
                          maxPerRow={3}
                        />
                      </div>
                      <p className="mt-3 truncate text-sm text-[var(--ink-2)] sm:hidden">
                          {topDecision.team ? `${topDecision.team.name} (${topDecision.team.members.length} students)` : `Team of ${topDecision.project.teamSizeMin}–${topDecision.project.teamSizeMax}, not formed yet`} · {topDecision.project.durationLabel} · {topDecision.project.projectType}
                        </p>
                      <dl className="mt-4 hidden gap-2 text-sm sm:grid sm:grid-cols-2">
                        <div>
                          <dt className="font-medium text-[var(--ink-3)]">Team</dt>
                          <dd className="mt-0.5 text-[var(--ink)]">
                            {topDecision.team
                              ? `${topDecision.team.name} (${topDecision.team.members.length} students)`
                              : topDecision.selectedStudents.length > 0
                                ? `${topDecision.selectedStudents.length} selected student${topDecision.selectedStudents.length === 1 ? '' : 's'}`
                                : `Team of ${topDecision.project.teamSizeMin}–${topDecision.project.teamSizeMax}, not formed yet`}
                          </dd>
                        </div>
                        <div>
                          <dt className="font-medium text-[var(--ink-3)]">Commitment</dt>
                          <dd className="mt-0.5 text-[var(--ink)]">
                            {topDecision.project.durationLabel} · {topDecision.project.projectType}
                          </dd>
                        </div>
                      </dl>
                      {topDecision.team && (
                        <div className="mt-3 flex items-center gap-3">
                          <AvatarStack
                            people={topDecision.team.members.map((member) => ({
                              initials: studentMap.get(member.studentId)?.avatarInitials ?? '?',
                              name: studentMap.get(member.studentId)?.name ?? 'Student',
                            }))}
                          />
                          <p className="min-w-0 text-sm text-[var(--ink-2)]">
                            {topDecision.team.members
                              .map((member) => studentMap.get(member.studentId)?.name)
                              .filter(Boolean)
                              .join(', ')}
                          </p>
                        </div>
                      )}
                      <div className="mt-4">
                        {decisionButtons(topDecision.request.id, topDecision.project.title)}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-4 lg:flex-col lg:items-end">
                      <FitRing score={topDecision.match.compatibilityScore} label="expertise fit" />
                      <ProjectFactTiles
                        project={topDecision.project}
                        difficulty={topDecision.difficulty}
                      />
                    </div>
                  </div>
                </m.article>

                {pendingQueue.length > 1 && (
                  <div className="mt-4 grid gap-4 md:grid-cols-2 [&>*]:min-w-0">
                    {pendingQueue.slice(1).map((item) => (
                      <m.article
                        key={item.request.id}
                        {...widgetMotion(1)}
                        className={`card-surface flex min-w-0 flex-col rounded-xl p-5 ${pendingQueue.length === 2 ? 'md:col-span-2' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="min-w-0 truncate text-sm font-medium text-[var(--ink-3)]">
                            {item.company?.name} · {item.project.domain}
                          </p>
                          <Badge tone={getMentorshipStatusTone(item.request.status)}>
                            {item.request.status}
                          </Badge>
                        </div>
                        <h3 className="mt-2 text-lg font-semibold leading-snug text-[var(--ink)]">
                          {item.project.title}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-[15px] leading-relaxed text-[var(--ink-2)]">
                          {item.project.summary}
                        </p>
                        <p className="mt-2 text-sm leading-relaxed text-[var(--ink-2)]">
                          <span className="font-semibold tabular-nums text-[var(--brand-text)]">
                            {item.match.compatibilityScore}% expertise fit.
                          </span>{' '}
                          {item.match.explanation}
                        </p>
                        <div className="mt-3">
                          <SkillRows
                            haveLabel="Covers:"
                            have={item.match.matchedSkills}
                            missingLabel="Also needs:"
                            missing={item.missingExpertise}
                          />
                        </div>
                        <p className="mt-3 text-sm text-[var(--ink-3)]">
                          {item.project.durationLabel} · Team of {item.project.teamSizeMin}–
                          {item.project.teamSizeMax} · {item.difficulty.tier} difficulty ·
                          Requested {item.request.requestedAt}
                        </p>
                        <div className="mt-4 border-t border-[var(--line)] pt-4">
                          {decisionButtons(item.request.id, item.project.title)}
                        </div>
                      </m.article>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="card-surface mt-3 rounded-xl p-6">
                <p className="text-base leading-relaxed text-[var(--ink-2)]">
                  No mentorship requests are waiting on you. Projects that match your
                  expertise are below.
                </p>
                <Link
                  to="/faculty/projects"
                  className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--brand)] px-5 text-[15px] font-semibold text-[var(--brand-ink)] transition-colors duration-150 hover:bg-[var(--brand-hover)]"
                >
                  Discover projects
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}

            <HowItWorks steps={HOW_IT_WORKS} />
          </section>

          {/* Active mentorships + expertise widgets */}
          <section className="grid items-start gap-4 lg:grid-cols-3 [&>*]:min-w-0">
            <m.div {...widgetMotion(2)} className="card-surface min-w-0 rounded-xl p-5 lg:col-span-2">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-[var(--ink)]">Active mentorships</h2>
                <Link
                  to="/faculty/mentorships"
                  className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
                >
                  View all
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              {activeMentorships.length === 0 ? (
                <p className="mt-2 text-[15px] leading-relaxed text-[var(--ink-2)]">
                  You are not mentoring a project yet. Accept a request above or
                  discover a matching project below.
                </p>
              ) : (
                <ul className="mt-1 divide-y divide-[var(--line)]">
                  {activeMentorships.map((item) => {
                    const doneCount = item.milestones.filter(
                      (ms) => ms.status === 'Completed'
                    ).length;
                    return (
                      <li key={item.request.id} className="py-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[15px] font-semibold text-[var(--ink)]">
                              {item.project.title}
                            </p>
                            <p className="mt-0.5 text-sm text-[var(--ink-3)]">
                              {item.company?.name} · {item.project.durationLabel}
                              {item.team ? ` · ${item.team.name}` : ''}
                            </p>
                          </div>
                          <Badge tone="success">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Mentoring
                          </Badge>
                        </div>
                        {item.milestones.length > 0 && (
                          <div className="mt-3">
                            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                              <span className="font-medium text-[var(--ink)]">
                                {doneCount} of {item.milestones.length} milestones done
                              </span>
                              {item.nextMilestone && (
                                <span className="flex items-center gap-2 text-[var(--ink-3)]">
                                  Next: {item.nextMilestone.title}, due {item.nextMilestone.dueDate}
                                  <Badge tone={getMilestoneStatusTone(item.nextMilestone.status)}>
                                    {item.nextMilestone.status}
                                  </Badge>
                                </span>
                              )}
                            </div>
                            <ProgressBar
                              value={(doneCount / item.milestones.length) * 100}
                              label={`Milestone progress for ${item.project.title}`}
                            />
                          </div>
                        )}
                        {item.team && (
                          <div className="mt-3 flex items-center gap-3">
                            <AvatarStack
                              people={item.team.members.map((member) => ({
                                initials: studentMap.get(member.studentId)?.avatarInitials ?? '?',
                                name: studentMap.get(member.studentId)?.name ?? 'Student',
                              }))}
                            />
                            <p className="min-w-0 text-sm text-[var(--ink-2)]">
                              {item.team.members
                                .map(
                                  (member) =>
                                    `${studentMap.get(member.studentId)?.name ?? 'Student'} (${member.suggestedRole})`
                                )
                                .join(' · ')}
                            </p>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </m.div>

            <m.div {...widgetMotion(3)} className="card-surface min-w-0 rounded-xl p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-[var(--ink)]">Your expertise</h2>
                <Link
                  to="/faculty/expertise"
                  className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
                >
                  Edit
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <p className="mt-1 text-sm text-[var(--ink-3)]">
                Strongest areas powering your matches.
              </p>
              {topExpertise.length === 0 ? (
                <p className="mt-4 text-[15px] text-[var(--ink-2)]">
                  No expertise listed yet. Matches need it to rank projects for you.
                </p>
              ) : (
                <div className="mt-4 space-y-3.5">
                  {topExpertise.map((skill) => (
                    <div key={skill.skillName}>
                      <div className="mb-1.5 flex items-center justify-between text-sm">
                        <span className="font-medium text-[var(--ink)]">{skill.skillName}</span>
                        <span className="tabular-nums text-[var(--ink-3)]">
                          {skill.proficiency}/100
                        </span>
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
              {activeFaculty.researchInterests.length > 0 && (
                <p className="mt-4 text-sm leading-relaxed text-[var(--ink-2)]">
                  <span className="font-medium text-[var(--ink-3)]">Research: </span>
                  {activeFaculty.researchInterests.join(', ')}
                </p>
              )}
            </m.div>
          </section>

          {/* Matching projects, clickable */}
          <section aria-labelledby="matching-heading">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 id="matching-heading" className="text-xl font-semibold text-[var(--ink)]">
                  Projects matching your expertise
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-3)]">
                  Ranked by overlap between your expertise and each problem&apos;s required skills.
                </p>
              </div>
              <Link
                to="/faculty/projects"
                className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-md px-2 text-sm font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
              >
                Browse all
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {matchingProjects.length === 0 ? (
              <p className="card-surface mt-4 rounded-xl p-6 text-base text-[var(--ink-2)]">
                No other projects match your expertise right now. Add more expertise
                areas to widen your matches.
              </p>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-2 [&>*]:min-w-0">
                {matchingProjects.map(({ project, company, match, difficulty }) => {
                  const missing = project.requiredSkills
                    .map((r) => r.skillName)
                    .filter((skill) => !match.matchedSkills.includes(skill));
                  return (
                    <m.article
                      key={project.id}
                      {...widgetMotion(4)}
                      className="card-surface card-surface-interactive flex min-w-0 flex-col rounded-xl p-5 sm:p-6"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="min-w-0 truncate text-sm font-medium text-[var(--ink-3)]">
                          {company?.name} · {project.domain}
                        </p>
                        <span className="shrink-0 text-sm font-semibold tabular-nums text-[var(--brand-text)]">
                          {match.compatibilityScore}% fit
                        </span>
                      </div>
                      <h3 className="mt-2 text-lg font-semibold leading-snug text-[var(--ink)]">
                        <Link
                          to={`/faculty/projects?q=${encodeURIComponent(project.title)}`}
                          className="rounded-sm transition-colors duration-150 hover:underline hover:underline-offset-4"
                        >
                          {project.title}
                        </Link>
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-[15px] leading-relaxed text-[var(--ink-2)]">
                        {project.summary}
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--ink-2)]">
                        <span className="font-semibold text-[var(--ink)]">Why you: </span>
                        {match.explanation}
                      </p>
                      <div className="mt-3">
                        <SkillRows
                          haveLabel="Covers:"
                          have={match.matchedSkills}
                          missingLabel="Also needs:"
                          missing={missing}
                        />
                      </div>
                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
                        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--ink-3)]">
                          <span>{project.durationLabel}</span>
                          <span>
                            Team of {project.teamSizeMin}–{project.teamSizeMax}
                          </span>
                          <span>{difficulty.tier} difficulty</span>
                        </p>
                        <Link
                          to={`/faculty/projects?q=${encodeURIComponent(project.title)}`}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
                        >
                          View project
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </m.article>
                  );
                })}
              </div>
            )}

            {pendingQueue.length > 0 && (
              <p className="mt-4 flex items-start gap-2 text-sm text-[var(--ink-3)]">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" aria-hidden="true" />
                Accepting adds the project to Active mentorships. Declining lets the
                company match another faculty mentor.
              </p>
            )}
          </section>
        </div>
      </LazyMotion>
    </WorkspaceLayout>
  );
}
