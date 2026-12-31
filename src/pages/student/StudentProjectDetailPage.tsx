import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  GraduationCap,
  Info,
  Layers,
  Target,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import { ProjectProgressPanel } from '../../components/progress/ProjectProgressPanel';
import { TeamFormationPanel } from '../../components/teams/TeamFormationPanel';
import { useDemo } from '../../context/DemoContext';
import {
  getApplicationStatusTone,
  getDifficultyTone,
  getSkillClassificationTone,
} from '../../utils/badgeTones';
import {
  matchFacultyToProject,
  matchIndustryMentorsToProject,
  type DetailedMentorMatchResult,
} from '../../utils/mentorMatching';
import { calculateProjectDifficulty } from '../../utils/projectDifficulty';
import { evaluateStudentProjectCompatibility } from '../../utils/skillMatching';

/** Statuses that count as an active application and block applying again. */
const ACTIVE_STATUSES = ['Submitted', 'Shortlisted', 'Selected'];

function MentorCard({ mentor }: { mentor: DetailedMentorMatchResult }) {
  return (
    <div
      className={`space-y-2 rounded-xl border border-line p-4 ${
        mentor.isCurrentlyAvailable ? 'bg-surface-muted' : 'bg-surface opacity-80'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-ink">{mentor.name}</p>
            <Badge tone={mentor.kind === 'Faculty' ? 'lavender' : 'pink'}>{mentor.kind}</Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted">{mentor.subtitle}</p>
        </div>
        <Badge tone={mentor.isCurrentlyAvailable ? 'success' : 'neutral'}>
          {mentor.compatibilityScore}% Fit
        </Badge>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <Badge
          tone={
            mentor.availabilityState === 'available'
              ? 'success'
              : mentor.availabilityState === 'limited'
                ? 'warning'
                : 'danger'
          }
        >
          {mentor.isCurrentlyAvailable
            ? mentor.availability
            : `Not currently available · ${mentor.availability}`}
        </Badge>
        {mentor.sameCompanyBonus > 0 && (
          <Badge tone="pink">
            Includes +{mentor.sameCompanyBonus} same-company bonus (expertise {mentor.baseScore}
            %)
          </Badge>
        )}
      </div>

      {(mentor.matchedSkills.length > 0 || mentor.relatedSkills.length > 0) && (
        <div className="flex flex-wrap gap-1.5">
          {mentor.matchedSkills.map((skill) => (
            <Badge key={skill} tone="success">
              Direct: {skill}
            </Badge>
          ))}
          {mentor.relatedSkills.map((related) => (
            <Badge key={related.requiredSkill} tone="lavender">
              {related.requiredSkill} via {related.viaSkill}
            </Badge>
          ))}
        </div>
      )}

      <p className="text-xs leading-relaxed text-body">{mentor.explanation}</p>
    </div>
  );
}

export function StudentProjectDetailPage() {
  const { projectId } = useParams();
  const {
    state,
    activeStudent,
    setActiveStudentId,
    applyToProject,
    withdrawApplication,
    updateMilestoneStatus,
  } = useDemo();
  const [applicationNote, setApplicationNote] = useState('');
  const [applyFeedback, setApplyFeedback] = useState<string | null>(null);

  const project = useMemo(
    () => state.projects.find((p) => p.id === projectId),
    [state.projects, projectId]
  );

  const company = useMemo(
    () => state.companies.find((c) => c.id === project?.companyId),
    [state.companies, project]
  );

  const myApplications = useMemo(
    () =>
      state.applications.filter(
        (a) => a.projectId === project?.id && a.studentId === activeStudent.id
      ),
    [state.applications, project, activeStudent.id]
  );

  // Prefer the active application; otherwise show the most recent history
  // entry (Withdrawn/Rejected), which does not block applying again.
  const existingApplication = useMemo(
    () =>
      myApplications.find((a) => ACTIVE_STATUSES.includes(a.status)) ?? myApplications[0],
    [myApplications]
  );
  const hasActiveApplication = Boolean(
    existingApplication && ACTIVE_STATUSES.includes(existingApplication.status)
  );
  const canWithdraw = Boolean(
    existingApplication &&
      (existingApplication.status === 'Submitted' ||
        existingApplication.status === 'Shortlisted')
  );

  const compatibility = useMemo(
    () => (project ? evaluateStudentProjectCompatibility(activeStudent, project) : null),
    [activeStudent, project]
  );

  const difficulty = useMemo(
    () => (project ? calculateProjectDifficulty(project, state.students) : null),
    [project, state.students]
  );

  const facultyMatches = useMemo(
    () => (project ? matchFacultyToProject(state.faculty, project).slice(0, 2) : []),
    [state.faculty, project]
  );

  const industryMatches = useMemo(
    () =>
      project
        ? matchIndustryMentorsToProject(
            state.industryMentors,
            state.companies,
            project
          ).slice(0, 2)
        : [],
    [state.industryMentors, state.companies, project]
  );

  const projectMilestones = useMemo(
    () => state.milestones.filter((m) => m.projectId === project?.id),
    [state.milestones, project]
  );

  if (!project || !compatibility || !difficulty) {
    return (
      <WorkspaceLayout role="student">
        <div className="card-surface space-y-3 rounded-2xl p-10 text-center">
          <h1 className="font-display text-xl font-bold text-ink">Project Not Found</h1>
          <p className="text-sm text-muted">
            The requested project ID could not be resolved in the local demo dataset.
          </p>
          <Link
            to="/student/projects"
            className="btn-primary inline-flex px-5 py-2 text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Explore Projects
          </Link>
        </div>
      </WorkspaceLayout>
    );
  }

  const handleApply = () => {
    if (hasActiveApplication) {
      setApplyFeedback(
        'You already have an active application for this project, so a duplicate was not submitted.'
      );
      return;
    }
    const submitted = applyToProject(project.id, applicationNote);
    setApplyFeedback(
      submitted
        ? null
        : 'Your application was not submitted — see the notification for why. No duplicate was created.'
    );
    if (submitted) setApplicationNote('');
  };

  const contributionTotal = compatibility.skillGaps.reduce(
    (sum, gap) => sum + gap.contributionPoints,
    0
  );

  return (
    <WorkspaceLayout role="student">
      <div className="space-y-8">
        {/* Top Back Link + Student Switcher */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <Link
            to="/student/projects"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Explore Projects
          </Link>

          <div className="flex min-w-0 items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs">
            <span className="shrink-0 text-muted">Viewing compatibility as:</span>
            <select
              aria-label="Switch student profile to compare compatibility"
              value={activeStudent.id}
              onChange={(e) => setActiveStudentId(e.target.value)}
              className="min-w-0 cursor-pointer bg-transparent font-semibold text-ink focus:outline-none"
            >
              {state.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Project Overview + Apply Card */}
        <section className="card-surface space-y-6 rounded-2xl p-6 sm:p-7">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="lavender">{project.domain}</Badge>
                <Badge tone="neutral">{project.projectType}</Badge>
                <Badge tone={project.status === 'Active' ? 'pink' : 'success'}>
                  {project.status}
                </Badge>
              </div>

              <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                {project.title}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                  <Building2 className="h-4 w-4 text-primary" />
                  {company?.name ?? 'Partner Organization'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4" />
                  {project.durationLabel}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4" />
                  Team size: {project.teamSizeMin}–{project.teamSizeMax} students
                </span>
                <span>Target: {project.preferredLevel}</span>
              </div>
            </div>

            {/* Application Box */}
            <div className="w-full shrink-0 space-y-3 rounded-2xl border border-line bg-surface-muted p-4 lg:w-80">
              {hasActiveApplication && existingApplication ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted">Application Status</span>
                    <Badge tone={getApplicationStatusTone(existingApplication.status)}>
                      Applied · {existingApplication.status}
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-muted">
                    Submitted on {existingApplication.appliedAt}. You already have an active
                    application, so applying again is disabled to prevent duplicates. Track
                    progress in{' '}
                    <Link
                      to="/student/applications"
                      className="font-medium text-primary hover:underline"
                    >
                      My Applications
                    </Link>
                    .
                  </p>
                  <button
                    type="button"
                    disabled
                    className="btn-primary w-full px-4 py-2.5 text-sm"
                  >
                    Already Applied
                  </button>
                  {canWithdraw && (
                    <button
                      type="button"
                      onClick={() => withdrawApplication(existingApplication.id)}
                      className="btn-secondary w-full px-4 py-2 text-xs"
                    >
                      Withdraw Application
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {existingApplication && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-muted">
                          Previous Application
                        </span>
                        <Badge tone={getApplicationStatusTone(existingApplication.status)}>
                          {existingApplication.status}
                        </Badge>
                      </div>
                      <p className="text-xs leading-relaxed text-muted">
                        Your {existingApplication.status.toLowerCase()} application from{' '}
                        {existingApplication.appliedAt} stays in your history and does not block
                        applying again.
                      </p>
                    </div>
                  )}
                  <label
                    htmlFor="apply-note"
                    className="block text-xs font-medium text-ink"
                  >
                    Optional Interest Note
                  </label>
                  <textarea
                    id="apply-note"
                    rows={2}
                    value={applicationNote}
                    onChange={(e) => setApplicationNote(e.target.value)}
                    placeholder="Highlight relevant coursework or projects..."
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink"
                  />
                  <button
                    type="button"
                    onClick={handleApply}
                    disabled={project.status === 'Completed'}
                    className="btn-primary w-full px-4 py-2.5 text-sm"
                  >
                    {existingApplication ? 'Apply Again' : 'Apply to Project'}
                  </button>
                  {project.status === 'Completed' && (
                    <p className="text-xs text-muted">
                      This project is completed, so applications are closed.
                    </p>
                  )}
                  {applyFeedback && (
                    <p role="status" className="text-xs leading-relaxed text-warning">
                      {applyFeedback}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="grid gap-6 border-t border-line pt-4 md:grid-cols-12">
            <div className="space-y-2 md:col-span-7">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Problem Statement
              </h2>
              <p className="text-sm leading-relaxed text-body">{project.problemStatement}</p>
            </div>
            <div className="space-y-2 md:col-span-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Expected Outcomes
              </h2>
              <ul className="space-y-1.5 text-sm text-body">
                {project.expectedOutcomes.map((out) => (
                  <li key={out} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{out}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Project Intelligence: Two Distinct Metrics (Never Combined!) */}
        <section className="grid gap-6 lg:grid-cols-2">
          {/* Personal Skill Compatibility */}
          <div className="card-surface space-y-4 rounded-2xl p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 shrink-0 text-primary" />
                  <h2 className="font-display text-lg font-semibold text-ink">
                    Personal Skill Compatibility
                  </h2>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Belongs to <strong className="text-ink">{activeStudent.name}</strong> —
                  updates when the student profile changes. Demo estimate from self-reported
                  skills, not a validated prediction.
                </p>
              </div>
              <span className="shrink-0 font-display text-3xl font-bold text-primary">
                {compatibility.compatibilityScore}%
              </span>
            </div>

            <ProgressBar value={compatibility.compatibilityScore} tone="pink" />

            <div className="flex items-start gap-2 rounded-xl border border-line bg-surface-muted p-3.5 text-xs leading-relaxed text-body">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>{compatibility.formulaExplanation}</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <Badge tone="success">Direct: {compatibility.counts['Direct Match']}</Badge>
              <Badge tone="warning">Gap: {compatibility.counts['Proficiency Gap']}</Badge>
              <Badge tone="lavender">
                Partial: {compatibility.counts['Partially Available']}
              </Badge>
              <Badge tone="danger">Missing: {compatibility.counts.Missing}</Badge>
            </div>

            {compatibility.criticalMissingSkills.length > 0 ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-danger-soft p-3.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                <div className="text-xs">
                  <p className="font-semibold text-danger">Critical Missing Skills</p>
                  <p className="mt-0.5 leading-relaxed text-body">
                    {compatibility.criticalMissingSkills.join(', ')} — must-have or heavily
                    weighted skills with no direct or related evidence. Pair with complementary
                    teammates or build baseline proficiency before kickoff.
                  </p>
                </div>
              </div>
            ) : (
              <p className="flex items-center gap-1.5 text-xs text-body">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
                No critical missing skills — every must-have or heavily weighted skill has at
                least related evidence.
              </p>
            )}
          </div>

          {/* Project Difficulty (Student-Independent) */}
          <div className="card-surface space-y-4 rounded-2xl p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 shrink-0 text-lavender-ink" />
                  <h2 className="font-display text-lg font-semibold text-ink">
                    Project Difficulty
                  </h2>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Intrinsic to the project and the demo student pool — identical for every
                  student viewer, and separate from personal compatibility.
                </p>
              </div>
              <div className="shrink-0 text-right">
                <span className="font-display text-3xl font-bold text-ink">
                  {difficulty.score}
                </span>
                <span className="text-xs text-muted">/100</span>
                <div className="mt-1">
                  <Badge tone={getDifficultyTone(difficulty.tier)}>
                    {difficulty.tier} Difficulty
                  </Badge>
                </div>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-body">{difficulty.summary}</p>
            <p className="text-xs text-muted">
              Weighted blend: Skill Scarcity 30% · Technical Complexity 30% · Dependency
              Complexity 20% · Team Feasibility 20%.
            </p>

            <div className="space-y-3 pt-1">
              {difficulty.factors.map((factor) => (
                <div key={factor.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-ink">
                      {factor.label}{' '}
                      <span className="font-normal text-muted">({factor.weight}%)</span>
                    </span>
                    <span className="font-semibold text-ink">{factor.score}/100</span>
                  </div>
                  <ProgressBar value={factor.score} tone="lavender" heightClass="h-1.5" />
                  <p className="text-xs leading-relaxed text-muted">{factor.explanation}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Skill Gap Analysis + Role Recommendation */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="card-surface min-w-0 space-y-5 rounded-2xl p-6 lg:col-span-8">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">
                Compatibility Breakdown
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Requirement by requirement: each skill&apos;s weight, how much of it{' '}
                {activeStudent.name.split(' ')[0]} satisfies, and the points it contributes to
                the {compatibility.compatibilityScore}% score (rows sum to{' '}
                {Math.round(contributionTotal * 10) / 10} points before rounding). Partial
                credit is a flat 30% when a mapped related skill is at 50+.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs text-muted">
                    <th className="py-2.5 pr-4 font-medium">Skill (Weight)</th>
                    <th className="px-3 py-2.5 font-medium">Required / Yours</th>
                    <th className="px-3 py-2.5 font-medium">Classification</th>
                    <th className="px-3 py-2.5 font-medium">Contribution</th>
                    <th className="py-2.5 pl-3 font-medium">Why</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {compatibility.skillGaps.map((gap) => (
                    <tr key={gap.skillName} className="align-top">
                      <td className="py-3 pr-4">
                        <p className="font-medium text-ink">{gap.skillName}</p>
                        <p className="text-xs text-muted">
                          {gap.weight}% weight · {gap.criticality}
                          {gap.isCriticalMissing ? ' · critical missing' : ''}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-xs text-body">
                        {gap.requiredProficiency}/100 required
                        <span className="block text-muted">
                          {gap.studentProficiency !== null
                            ? `${gap.studentProficiency}/100 self-reported`
                            : gap.supportingSkillUsed
                              ? `via related ${gap.supportingSkillUsed}`
                              : 'not listed'}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <Badge tone={getSkillClassificationTone(gap.classification)}>
                          {gap.classification}
                        </Badge>
                        <span className="mt-1 block text-xs text-muted">
                          {Math.round(gap.satisfaction * 100)}% satisfaction
                        </span>
                      </td>
                      <td className="px-3 py-3 text-xs text-body">
                        <span className="font-semibold text-ink">
                          {gap.contributionPoints} pts
                        </span>{' '}
                        of {gap.maxContributionPoints} possible
                        <span className="block text-muted">
                          {gap.weight}% × {Math.round(gap.satisfaction * 100)}%
                          {compatibility.totalWeight !== 100
                            ? ` ÷ ${compatibility.totalWeight}% total weight`
                            : ''}
                        </span>
                      </td>
                      <td className="max-w-xs py-3 pl-3 text-xs leading-relaxed text-muted">
                        {gap.explanation}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Role Recommendation & Improvement Actions */}
          <div className="space-y-5 lg:col-span-4 min-w-0">
            <div className="card-surface space-y-3 rounded-2xl bg-gradient-to-br from-surface-pink to-surface p-6">
              <div className="flex items-center gap-2 text-primary">
                <Award className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Recommended Role
                </span>
              </div>
              <h3 className="font-display text-xl font-bold text-ink">
                {compatibility.recommendedRole}
              </h3>
              <p className="text-sm leading-relaxed text-body">
                {compatibility.roleRationale}
              </p>
            </div>

            <div className="card-surface space-y-3 rounded-2xl p-6">
              <h3 className="font-display text-base font-semibold text-ink">
                Recommended Improvements
              </h3>
              <ul className="space-y-2.5 text-xs text-body">
                {compatibility.improvementActions.map((act) => (
                  <li
                    key={act}
                    className="rounded-xl border border-line bg-surface-muted p-3 leading-relaxed"
                  >
                    {act}
                  </li>
                ))}
              </ul>
              <Link
                to="/student/profile"
                className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-primary hover:underline"
              >
                Update skills in profile →
              </Link>
            </div>
          </div>
        </section>

        {/* Team Formation */}
        <section>
          <TeamFormationPanel project={project} audience="student" />
        </section>

        {/* Mentors Matched */}
        <section className="card-surface space-y-4 rounded-2xl p-6">
          <div>
            <div className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-lavender-ink" />
              <h2 className="font-display text-lg font-semibold text-ink">
                Matched Faculty &amp; Industry Mentors
              </h2>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Ranked by expertise overlap with the required skills (direct matches count most,
              mapped related skills at reduced weight). Available mentors always rank above
              at-capacity ones, who are labelled not currently available. Industry mentors from
              the sponsoring company get a +10 same-company bonus, shown on their card.
            </p>
          </div>

          {facultyMatches.length === 0 && industryMatches.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line bg-surface-muted p-4 text-sm text-muted">
              No faculty or industry mentors are in the demo dataset for this project yet.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {[...facultyMatches, ...industryMatches].map((mentor) => (
                <MentorCard key={`${mentor.kind}-${mentor.id}`} mentor={mentor} />
              ))}
            </div>
          )}
        </section>

        {/* Milestones Preview */}
        {projectMilestones.length > 0 && (
          <section>
            <ProjectProgressPanel
              milestones={projectMilestones}
              editable={hasActiveApplication}
              onUpdateStatus={updateMilestoneStatus}
            />
          </section>
        )}
      </div>
    </WorkspaceLayout>
  );
}
