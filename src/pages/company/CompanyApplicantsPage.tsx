import { ArrowLeft, Check, Eye, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { getApplicationStatusTone } from '../../utils/badgeTones';
import { Modal } from '../../components/common/Modal';
import { ProgressBar } from '../../components/common/ProgressBar';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import { useDemo } from '../../context/DemoContext';
import type { Application, ApplicationStatus, Student } from '../../types/domain';
import { canTransitionApplication } from '../../utils/applicationTransitions';
import { evaluateStudentProjectCompatibility } from '../../utils/skillMatching';

const STAGES: ApplicationStatus[] = [
  'Submitted',
  'Shortlisted',
  'Selected',
  'Rejected',
  'Withdrawn',
];

type StageFilter = ApplicationStatus | 'All';

function statusTone(status: ApplicationStatus) {
  // Withdrawn may not be covered by the shared tone helper yet.
  return status === 'Withdrawn' ? ('neutral' as const) : getApplicationStatusTone(status);
}

export function CompanyApplicantsPage() {
  const { projectId } = useParams();
  const { state, activeCompany, updateApplicantStatus } = useDemo();

  const companyProjects = useMemo(
    () => state.projects.filter((p) => p.companyId === activeCompany.id),
    [state.projects, activeCompany.id]
  );
  const companyProjectIds = useMemo(
    () => new Set(companyProjects.map((p) => p.id)),
    [companyProjects]
  );

  const [filterProjectId, setFilterProjectId] = useState<string>('all');
  const [stageFilter, setStageFilter] = useState<StageFilter>('All');
  const [inspecting, setInspecting] = useState<{
    student: Student;
    projectTitle: string;
    matchScore: number;
  } | null>(null);
  const [pendingDecision, setPendingDecision] = useState<{
    applicationId: string;
    studentName: string;
    projectTitle: string;
    status: 'Selected' | 'Rejected';
  } | null>(null);

  const studentMap = useMemo(
    () => new Map(state.students.map((s) => [s.id, s])),
    [state.students]
  );
  const projectMap = useMemo(
    () => new Map(state.projects.map((p) => [p.id, p])),
    [state.projects]
  );

  const focusedProject = projectId ? projectMap.get(projectId) : undefined;
  const projectNotFound = Boolean(projectId) && !focusedProject;
  const projectNotOwned =
    Boolean(focusedProject) && focusedProject!.companyId !== activeCompany.id;

  // Applicants are only ever drawn from projects the active company owns,
  // including when a projectId is present in the URL.
  const ownedApplications = useMemo(() => {
    if (projectId) {
      if (!focusedProject || focusedProject.companyId !== activeCompany.id) return [];
      return state.applications.filter((app) => app.projectId === projectId);
    }
    return state.applications.filter((app) => {
      if (!companyProjectIds.has(app.projectId)) return false;
      if (filterProjectId !== 'all') return app.projectId === filterProjectId;
      return true;
    });
  }, [
    state.applications,
    projectId,
    focusedProject,
    activeCompany.id,
    companyProjectIds,
    filterProjectId,
  ]);

  const stageCounts = useMemo(() => {
    const counts = new Map<StageFilter, number>([['All', ownedApplications.length]]);
    for (const stage of STAGES) {
      counts.set(stage, ownedApplications.filter((a) => a.status === stage).length);
    }
    return counts;
  }, [ownedApplications]);

  const visibleByStage = useMemo(() => {
    const stages = stageFilter === 'All' ? STAGES : [stageFilter];
    return stages
      .map((stage) => ({
        stage,
        applications: ownedApplications.filter((a) => a.status === stage),
      }))
      .filter((group) => group.applications.length > 0);
  }, [ownedApplications, stageFilter]);

  const confirmDecision = () => {
    if (!pendingDecision) return;
    updateApplicantStatus(pendingDecision.applicationId, pendingDecision.status);
    setPendingDecision(null);
  };

  const renderApplication = (app: Application) => {
    const student = studentMap.get(app.studentId);
    const project = projectMap.get(app.projectId);
    if (!student || !project) return null;

    const compat = evaluateStudentProjectCompatibility(student, project);
    const canShortlist = canTransitionApplication(app.status, 'Shortlisted');
    const canSelect = canTransitionApplication(app.status, 'Selected');
    const canReject = canTransitionApplication(app.status, 'Rejected');

    return (
      <div
        key={app.id}
        className="card-surface rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FCE4EF] text-xs font-bold text-[#B83B7B]">
              {student.avatarInitials}
            </span>
            <p className="font-display text-base font-semibold text-[#18151C]">
              {student.name}
            </p>
            <Badge tone={statusTone(app.status)}>{app.status}</Badge>
            <Badge tone="pink">{compat.compatibilityScore}% demo compatibility estimate</Badge>
          </div>

          <p className="text-xs text-[#77717D]">
            {student.institution} · Applied {app.appliedAt} for{' '}
            <span className="font-medium text-[#18151C]">{project.title}</span>
          </p>

          <div className="flex flex-wrap gap-1.5">
            {student.skills.slice(0, 5).map((sk) => (
              <span
                key={sk.skillName}
                className="rounded-full bg-[#FAF8FA] border border-[#EEE9EF] px-2.5 py-0.5 text-xs text-[#4C4752]"
              >
                {sk.skillName} · {sk.proficiency}
              </span>
            ))}
          </div>
          <p className="text-[11px] text-[#77717D]">
            Skills are self-reported by the student; the estimate is a local demo
            calculation, not a verified assessment.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              setInspecting({
                student,
                projectTitle: project.title,
                matchScore: compat.compatibilityScore,
              })
            }
            className="inline-flex items-center gap-1 rounded-full border border-[#EEE9EF] bg-[#FAF8FA] hover:bg-white px-3.5 py-1.5 text-xs font-medium text-[#18151C] cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            View Profile
          </button>

          {canShortlist && (
            <button
              type="button"
              onClick={() => updateApplicantStatus(app.id, 'Shortlisted')}
              className="rounded-full bg-[#FCE4EF] hover:bg-[#F7D6E6] text-[#B83B7B] px-3.5 py-1.5 text-xs font-medium cursor-pointer"
            >
              Shortlist
            </button>
          )}

          {canSelect && (
            <button
              type="button"
              onClick={() =>
                setPendingDecision({
                  applicationId: app.id,
                  studentName: student.name,
                  projectTitle: project.title,
                  status: 'Selected',
                })
              }
              className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#047857] px-3.5 py-1.5 text-xs font-medium cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              Select
            </button>
          )}

          {canReject && (
            <button
              type="button"
              onClick={() =>
                setPendingDecision({
                  applicationId: app.id,
                  studentName: student.name,
                  projectTitle: project.title,
                  status: 'Rejected',
                })
              }
              className="inline-flex items-center gap-1 rounded-full bg-[#FEF2F2] hover:bg-[#FECACA] text-[#B91C1C] px-3 py-1.5 text-xs font-medium cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Reject
            </button>
          )}

          {!canShortlist && !canSelect && !canReject && (
            <span className="text-xs text-[#77717D]">Final — no further actions</span>
          )}
        </div>
      </div>
    );
  };

  if (projectNotFound || projectNotOwned) {
    return (
      <WorkspaceLayout role="company">
        <div className="max-w-2xl mx-auto space-y-4">
          <Link
            to="/company/applicants"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#77717D] hover:text-[#18151C]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to All Applicants
          </Link>
          <div className="card-surface rounded-2xl p-10 text-center space-y-3">
            <p className="font-display text-lg font-semibold text-[#18151C]">
              {projectNotFound ? 'Project not found' : 'This project belongs to another company'}
            </p>
            <p className="text-sm text-[#77717D]">
              {projectNotFound
                ? 'No project with that link exists in the local demo dataset.'
                : `Applicants for other companies’ projects are not shown to ${activeCompany.name}. Switch the active company in Demo Mode to review them.`}
            </p>
            <Link
              to="/company/projects"
              className="inline-block rounded-full bg-[#18151C] text-white px-5 py-2 text-xs font-medium"
            >
              Go to My Projects
            </Link>
          </div>
        </div>
      </WorkspaceLayout>
    );
  }

  return (
    <WorkspaceLayout role="company">
      <div className="space-y-6">
        {focusedProject && (
          <Link
            to={`/company/projects/${focusedProject.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#77717D] hover:text-[#18151C]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to {focusedProject.title}
          </Link>
        )}

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Badge tone="lavender">Talent Review · Demo Mode</Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18151C] mt-2">
              {focusedProject ? `Applicants · ${focusedProject.title}` : 'All Applicants'}
            </h1>
            <p className="text-sm text-[#77717D] mt-1">
              Review self-reported skills and demo compatibility estimates, then move
              applicants through Submitted → Shortlisted → Selected. Decisions are
              saved only in this browser’s local storage.
            </p>
          </div>

          {!projectId && (
            <select
              aria-label="Filter applicants by project"
              value={filterProjectId}
              onChange={(e) => setFilterProjectId(e.target.value)}
              className="rounded-xl border border-[#EEE9EF] bg-white px-3.5 py-2 text-xs font-medium text-[#18151C]"
            >
              <option value="all">All {activeCompany.name} Projects</option>
              {companyProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by application stage">
          {(['All', ...STAGES] as StageFilter[]).map((stage) => (
            <button
              key={stage}
              type="button"
              aria-pressed={stageFilter === stage}
              onClick={() => setStageFilter(stage)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                stageFilter === stage
                  ? 'bg-[#FCE4EF] border-[#F7D6E6] text-[#B83B7B]'
                  : 'bg-white border-[#EEE9EF] text-[#77717D] hover:text-[#18151C]'
              }`}
            >
              {stage} ({stageCounts.get(stage) ?? 0})
            </button>
          ))}
        </div>

        {visibleByStage.length === 0 ? (
          <div className="card-surface rounded-2xl p-10 text-center space-y-2">
            <p className="font-display text-base font-semibold text-[#18151C]">
              No {stageFilter === 'All' ? '' : `${stageFilter.toLowerCase()} `}applications yet
            </p>
            <p className="text-sm text-[#77717D]">
              {stageFilter === 'All'
                ? 'When students apply to your projects in this demo, they will appear here grouped by stage.'
                : 'Try another stage, or clear the project filter.'}
            </p>
          </div>
        ) : (
          visibleByStage.map((group) => (
            <section key={group.stage} className="space-y-3" aria-label={`${group.stage} applicants`}>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#77717D]">
                {group.stage} · {group.applications.length}
              </h2>
              {group.applications.map(renderApplication)}
            </section>
          ))
        )}
      </div>

      <Modal
        open={Boolean(pendingDecision)}
        onClose={() => setPendingDecision(null)}
        title={
          pendingDecision?.status === 'Selected'
            ? 'Select this applicant?'
            : 'Reject this applicant?'
        }
        subtitle={
          pendingDecision
            ? `${pendingDecision.studentName} · ${pendingDecision.projectTitle}`
            : undefined
        }
      >
        {pendingDecision && (
          <div className="space-y-4">
            <p className="text-sm text-[#4C4752] leading-relaxed">
              {pendingDecision.status === 'Selected'
                ? 'Selection is final in this demo — a selected application cannot move to another stage.'
                : 'Rejection is final in this demo — a rejected application cannot move to another stage, though the student may apply again.'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={confirmDecision}
                className={`rounded-full px-5 py-2 text-xs font-medium text-white cursor-pointer ${
                  pendingDecision.status === 'Selected'
                    ? 'bg-[#047857] hover:bg-[#065F46]'
                    : 'bg-[#B91C1C] hover:bg-[#991B1B]'
                }`}
              >
                Yes, mark {pendingDecision.status}
              </button>
              <button
                type="button"
                onClick={() => setPendingDecision(null)}
                className="rounded-full border border-[#EEE9EF] px-5 py-2 text-xs font-medium text-[#18151C] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(inspecting)}
        onClose={() => setInspecting(null)}
        title={inspecting?.student.name ?? 'Student Profile'}
        subtitle={
          inspecting
            ? `${inspecting.student.institution} · ${inspecting.matchScore}% demo compatibility estimate for ${inspecting.projectTitle}`
            : undefined
        }
      >
        {inspecting && (
          <div className="space-y-4">
            <p className="text-sm text-[#4C4752] leading-relaxed">
              {inspecting.student.bio}
            </p>
            <div className="text-xs text-[#77717D]">
              <strong className="text-[#18151C]">Degree:</strong>{' '}
              {inspecting.student.degree} ({inspecting.student.year})
            </div>
            <div className="space-y-2.5 pt-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#77717D]">
                Self-reported Skills
              </p>
              <p className="text-[11px] text-[#77717D]">
                Proficiency levels are entered by the student and are not verified by
                Project Bridge.
              </p>
              {inspecting.student.skills.map((sk) => (
                <div key={sk.skillName} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-[#18151C]">{sk.skillName}</span>
                    <span className="text-[#77717D]">{sk.proficiency}/100</span>
                  </div>
                  <ProgressBar value={sk.proficiency} heightClass="h-1.5" />
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </WorkspaceLayout>
  );
}
