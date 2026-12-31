import { ArrowUpRight, ChevronDown, ChevronUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { getApplicationStatusTone } from '../../utils/badgeTones';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import { ProjectProgressPanel } from '../../components/progress/ProjectProgressPanel';
import { useDemo } from '../../context/DemoContext';
import type { ApplicationStatus } from '../../types/domain';
import { canTransitionApplication } from '../../utils/applicationTransitions';
import { evaluateStudentProjectCompatibility } from '../../utils/skillMatching';

const TIMELINE_STEPS: ApplicationStatus[] = ['Submitted', 'Shortlisted', 'Selected'];

const STATUS_LABELS: Record<ApplicationStatus, string> = {
  Submitted: 'Submitted — waiting for the company to review',
  Shortlisted: 'Shortlisted — the company is considering you for selection',
  Selected: 'Selected — final decision',
  Rejected: 'Rejected — final decision; you may apply again',
  Withdrawn: 'Withdrawn by you — final; you may apply again',
};

function statusTone(status: ApplicationStatus) {
  return status === 'Withdrawn' ? ('neutral' as const) : getApplicationStatusTone(status);
}

function StatusTimeline({ status }: { status: ApplicationStatus }) {
  const terminal = status === 'Rejected' || status === 'Withdrawn';
  const reachedIndex = terminal ? 0 : TIMELINE_STEPS.indexOf(status);
  return (
    <div>
      <ol className="flex flex-wrap items-center gap-1.5" aria-label={`Application status: ${status}`}>
        {TIMELINE_STEPS.map((step, idx) => {
          const reached = terminal ? idx === 0 : idx <= reachedIndex;
          const isCurrent = !terminal && idx === reachedIndex;
          return (
            <li key={step} className="flex items-center gap-1.5">
              <span
                aria-current={isCurrent ? 'step' : undefined}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                  reached
                    ? 'bg-[#FCE4EF] border-[#F7D6E6] text-[#B83B7B]'
                    : 'bg-[#FAF8FA] border-[#EEE9EF] text-[#B5AFBC]'
                }`}
              >
                {step}
              </span>
              {idx < TIMELINE_STEPS.length - 1 && (
                <span aria-hidden="true" className="text-[#D8D2DC]">→</span>
              )}
            </li>
          );
        })}
        {terminal && (
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className="text-[#D8D2DC]">→</span>
            <span
              aria-current="step"
              className="rounded-full border bg-[#FAF8FA] border-[#EEE9EF] px-2.5 py-0.5 text-[11px] font-medium text-[#5B5561]"
            >
              {status}
            </span>
          </li>
        )}
      </ol>
      <p className="text-[11px] text-[#77717D] mt-1.5">{STATUS_LABELS[status]}</p>
    </div>
  );
}

export function StudentApplicationsPage() {
  const { state, activeStudent, withdrawApplication, updateMilestoneStatus, updateMilestone } =
    useDemo();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pendingWithdraw, setPendingWithdraw] = useState<{
    applicationId: string;
    projectTitle: string;
  } | null>(null);

  const myApps = useMemo(
    () => state.applications.filter((a) => a.studentId === activeStudent.id),
    [state.applications, activeStudent.id]
  );

  const projectMap = useMemo(
    () => new Map(state.projects.map((p) => [p.id, p])),
    [state.projects]
  );

  const companyMap = useMemo(
    () => new Map(state.companies.map((c) => [c.id, c])),
    [state.companies]
  );

  // Active team projects for milestone tracking
  const activeProjectIds = useMemo(() => {
    const ids = new Set<string>();
    for (const app of myApps) {
      if (app.status === 'Shortlisted' || app.status === 'Selected') {
        ids.add(app.projectId);
      }
    }
    for (const t of state.teams) {
      if (t.members.some((m) => m.studentId === activeStudent.id)) {
        ids.add(t.projectId);
      }
    }
    return Array.from(ids);
  }, [myApps, state.teams, activeStudent.id]);

  const confirmWithdraw = () => {
    if (!pendingWithdraw) return;
    withdrawApplication(pendingWithdraw.applicationId);
    setPendingWithdraw(null);
  };

  return (
    <WorkspaceLayout role="student">
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Badge tone="lavender">Applications & Milestones · Demo Mode</Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18151C] mt-2">
              My Applications
            </h1>
            <p className="text-sm text-[#77717D] mt-1">
              Track your industry challenge applications and update milestones on
              active cohorts. Everything here is synthetic demo data saved in this
              browser’s local storage.
            </p>
          </div>
          <Link
            to="/student/projects"
            className="rounded-full bg-primary hover:bg-primary-hover text-white px-5 py-2 text-xs font-medium pill-shadow self-start sm:self-auto"
          >
            Find More Projects
          </Link>
        </div>

        {myApps.length === 0 ? (
          <div className="card-surface rounded-2xl p-10 text-center space-y-3">
            <p className="font-display text-lg font-semibold text-[#18151C]">
              No applications yet
            </p>
            <p className="text-sm text-[#77717D] max-w-md mx-auto">
              Browse open industry challenges, check the demo compatibility estimate
              against your self-reported skills, and apply to the ones that fit.
              Your applications and their status timeline will show up here.
            </p>
            <Link
              to="/student/projects"
              className="inline-block rounded-full bg-[#18151C] text-white px-5 py-2 text-xs font-medium"
            >
              Explore Projects
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {myApps.map((app) => {
              const project = projectMap.get(app.projectId);
              if (!project) return null;
              const company = companyMap.get(project.companyId);
              const compat = evaluateStudentProjectCompatibility(activeStudent, project);
              const expanded = expandedId === app.id;
              const canWithdraw = canTransitionApplication(app.status, 'Withdrawn');

              return (
                <div key={app.id} className="card-surface rounded-2xl p-5 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={statusTone(app.status)}>{app.status}</Badge>
                        <Badge tone="pink">
                          {compat.compatibilityScore}% demo compatibility estimate
                        </Badge>
                        <span className="text-xs text-[#77717D]">Applied {app.appliedAt}</span>
                      </div>
                      <Link
                        to={`/student/projects/${project.id}`}
                        className="block font-display text-lg font-semibold text-[#18151C] hover:text-primary"
                      >
                        {project.title}
                      </Link>
                      <p className="text-xs text-[#77717D]">
                        {company?.name} · {project.domain} · Suggested role fit:{' '}
                        {compat.recommendedRole}
                      </p>
                      <StatusTimeline status={app.status} />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={`app-details-${app.id}`}
                        onClick={() => setExpandedId(expanded ? null : app.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#EEE9EF] bg-[#FAF8FA] hover:bg-[#FCE4EF] px-4 py-2 text-xs font-medium text-[#18151C] cursor-pointer"
                      >
                        {expanded ? 'Hide details' : 'View details'}
                        {expanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <Link
                        to={`/student/projects/${project.id}`}
                        className="inline-flex items-center gap-1 rounded-full border border-[#EEE9EF] bg-[#FAF8FA] hover:bg-[#FCE4EF] px-4 py-2 text-xs font-medium text-[#18151C]"
                      >
                        Project page
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                      {canWithdraw && (
                        <button
                          type="button"
                          onClick={() =>
                            setPendingWithdraw({
                              applicationId: app.id,
                              projectTitle: project.title,
                            })
                          }
                          aria-label={`Withdraw application for ${project.title}`}
                          className="inline-flex items-center gap-1 rounded-full border border-[#EEE9EF] hover:border-[#FECACA] hover:bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#77717D] hover:text-[#B91C1C] cursor-pointer"
                        >
                          Withdraw
                        </button>
                      )}
                    </div>
                  </div>

                  {expanded && (
                    <div
                      id={`app-details-${app.id}`}
                      className="rounded-xl border border-[#EEE9EF] bg-[#FAF8FA]/70 p-4 space-y-3 text-xs text-[#4C4752]"
                    >
                      <p className="leading-relaxed">{project.summary}</p>
                      <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5">
                        <p>
                          <strong className="text-[#18151C]">Company:</strong>{' '}
                          {company?.name ?? '—'}
                        </p>
                        <p>
                          <strong className="text-[#18151C]">Duration:</strong>{' '}
                          {project.durationLabel} ({project.durationWeeks} weeks)
                        </p>
                        <p>
                          <strong className="text-[#18151C]">Team size:</strong>{' '}
                          {project.teamSizeMin}–{project.teamSizeMax}
                        </p>
                        <p>
                          <strong className="text-[#18151C]">Applied:</strong> {app.appliedAt}
                        </p>
                      </div>
                      {app.note && (
                        <p>
                          <strong className="text-[#18151C]">Your note:</strong> {app.note}
                        </p>
                      )}
                      <div>
                        <p className="font-semibold text-[#18151C] mb-1">
                          Expected outcomes
                        </p>
                        <ul className="list-disc pl-4 space-y-0.5">
                          {project.expectedOutcomes.map((outcome) => (
                            <li key={outcome}>{outcome}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold text-[#18151C] mb-1">
                          Required skills vs your self-reported skills
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {compat.skillGaps.map((gap) => (
                            <span
                              key={gap.skillName}
                              className="rounded-full bg-white border border-[#EEE9EF] px-2.5 py-0.5"
                            >
                              {gap.skillName}: {gap.studentProficiency ?? '—'}/
                              {gap.requiredProficiency} · {gap.classification}
                            </span>
                          ))}
                        </div>
                        <p className="text-[11px] text-[#77717D] mt-1.5">
                          Demo estimate from self-reported proficiency — not a verified
                          assessment.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Active Project Milestone Progress */}
        {activeProjectIds.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#18151C]">
              Active Project Milestones
            </h2>
            {activeProjectIds.map((pid) => {
              const proj = projectMap.get(pid);
              const ms = state.milestones.filter((m) => m.projectId === pid);
              if (!proj || ms.length === 0) return null;
              return (
                <div key={pid} className="space-y-2">
                  <p className="text-sm font-semibold text-[#18151C]">{proj.title}</p>
                  <ProjectProgressPanel
                    milestones={ms}
                    editable
                    onUpdateStatus={updateMilestoneStatus}
                    onUpdateMilestone={updateMilestone}
                  />
                </div>
              );
            })}
          </section>
        )}
      </div>

      <Modal
        open={Boolean(pendingWithdraw)}
        onClose={() => setPendingWithdraw(null)}
        title="Withdraw this application?"
        subtitle={pendingWithdraw?.projectTitle}
      >
        {pendingWithdraw && (
          <div className="space-y-4">
            <p className="text-sm text-[#4C4752] leading-relaxed">
              The application will be marked Withdrawn and kept in your history. This
              cannot be undone, but you can apply to the project again later.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={confirmWithdraw}
                className="rounded-full bg-[#B91C1C] hover:bg-[#991B1B] text-white px-5 py-2 text-xs font-medium cursor-pointer"
              >
                Yes, withdraw
              </button>
              <button
                type="button"
                onClick={() => setPendingWithdraw(null)}
                className="rounded-full border border-[#EEE9EF] px-5 py-2 text-xs font-medium text-[#18151C] cursor-pointer"
              >
                Keep application
              </button>
            </div>
          </div>
        )}
      </Modal>
    </WorkspaceLayout>
  );
}
