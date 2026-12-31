import { ArrowRight, CalendarDays, Check, Clock, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { ProgressBar } from '../../components/common/ProgressBar';
import type { Company, Milestone, Project } from '../../types/domain';
import { getMentorshipStatusTone, getMilestoneStatusTone } from '../../utils/badgeTones';
import { matchIndustryMentorsToProject } from '../../utils/mentorMatching';
import type { IndustryInvitationRecord } from './industryDemo';
import { useIndustryDemo } from './industryDemo';

export const INDUSTRY_ROLE = 'industry' as const;

export function IndustryPageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <Badge tone="lavender">{eyebrow}</Badge>
        <h1 className="font-display mt-2 text-2xl font-bold text-[#18151C] sm:text-3xl">
          {title}
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#5B5561]">
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}

/** Demo persona switcher — mirrors the faculty dashboard's demo select. */
export function IndustryPersonaSelect() {
  const { mentors, mentor, setActiveMentorId } = useIndustryDemo();
  if (!mentor || mentors.length < 2) return null;
  return (
    <div className="flex min-h-11 items-center gap-2 self-start rounded-2xl border border-[#EEE9EF] bg-white px-3 py-2 md:self-auto">
      <label
        htmlFor="demo-industry-mentor-select"
        className="text-xs font-medium whitespace-nowrap text-[#5B5561]"
      >
        Demo mentor:
      </label>
      <select
        id="demo-industry-mentor-select"
        value={mentor.id}
        onChange={(e) => setActiveMentorId(e.target.value)}
        className="min-h-10 max-w-[180px] cursor-pointer bg-transparent text-xs font-semibold text-[#18151C]"
      >
        {mentors.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </select>
    </div>
  );
}

export function IndustryEmptyState({
  title,
  description,
  actionLabel,
  actionTo,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
}) {
  return (
    <div className="card-surface rounded-2xl p-6 text-center sm:p-8">
      <h3 className="font-display text-base font-semibold text-[#18151C]">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[#5B5561]">
        {description}
      </p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#B83B7B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#9C2F66]"
        >
          {actionLabel}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

export function milestoneProgress(milestones: Milestone[]): {
  completed: number;
  total: number;
  percent: number;
  next?: Milestone;
} {
  const sorted = [...milestones].sort((a, b) => a.order - b.order);
  const completed = sorted.filter((m) => m.status === 'Completed').length;
  return {
    completed,
    total: sorted.length,
    percent: sorted.length > 0 ? Math.round((completed / sorted.length) * 100) : 0,
    next: sorted.find((m) => m.status !== 'Completed'),
  };
}

export function ProjectMetaLine({
  project,
  company,
}: {
  project: Project;
  company?: Company;
}) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5B5561]">
      <span className="font-medium text-[#18151C]">
        {company?.name ?? 'Partner company'}
      </span>
      <span>{project.domain}</span>
      <span className="inline-flex items-center gap-1">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        {project.durationLabel || `${project.durationWeeks} weeks`}
      </span>
      <span>{project.projectType}</span>
    </p>
  );
}

/** Read-only milestone visibility for an assigned project. */
export function MilestoneVisibility({ milestones }: { milestones: Milestone[] }) {
  const sorted = [...milestones].sort((a, b) => a.order - b.order);
  const progress = milestoneProgress(sorted);

  if (sorted.length === 0) {
    return (
      <p className="text-xs text-[#5B5561]">
        No milestones have been published for this project yet.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="font-medium text-[#18151C]">
          Milestone progress (read-only)
        </span>
        <span className="text-[#5B5561]">
          {progress.completed} of {progress.total} completed · {progress.percent}%
        </span>
      </div>
      <ProgressBar
        value={progress.percent}
        label={`Milestone progress ${progress.percent} percent`}
        tone="lavender"
      />
      <ol className="space-y-2">
        {sorted.map((milestone) => (
          <li
            key={milestone.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EEE9EF] bg-[#FAF8FA] px-3 py-2"
          >
            <span className="min-w-0">
              <span className="block truncate text-xs font-medium text-[#18151C]">
                {milestone.order}. {milestone.title}
              </span>
              <span className="mt-0.5 flex items-center gap-1 text-[11px] text-[#5B5561]">
                <CalendarDays className="h-3 w-3" aria-hidden="true" />
                Due {milestone.dueDate}
              </span>
            </span>
            <Badge tone={getMilestoneStatusTone(milestone.status)}>
              {milestone.status}
            </Badge>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Skill needs, highlighting where this mentor's expertise overlaps. */
export function SkillNeeds({ project }: { project: Project }) {
  const { mentor } = useIndustryDemo();
  const expertiseNames = new Set(
    (mentor?.expertise ?? []).map((e) => e.skillName.toLowerCase())
  );

  if (project.requiredSkills.length === 0) {
    return <p className="text-xs text-[#5B5561]">No skill requirements listed yet.</p>;
  }

  return (
    <div>
      <h4 className="text-xs font-semibold tracking-wide text-[#18151C] uppercase">
        Skill needs
      </h4>
      <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Project skill needs">
        {project.requiredSkills.map((req) => {
          const covered = expertiseNames.has(req.skillName.toLowerCase());
          return (
            <li
              key={req.skillName}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${
                covered
                  ? 'border-[#F7D6E6] bg-[#FCE4EF] text-[#9C2F66]'
                  : 'border-[#EEE9EF] bg-white text-[#5B5561]'
              }`}
              title={
                covered
                  ? 'Matches your listed expertise'
                  : `${req.criticality}, target proficiency ${req.requiredProficiency}`
              }
            >
              {covered && <Check className="h-3 w-3" aria-hidden="true" />}
              {req.skillName}
              {req.criticality === 'Must-have' && (
                <span className="text-[10px] font-semibold tracking-wide uppercase">
                  must-have
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] text-[#5B5561]">
        Highlighted skills match your listed expertise.
      </p>
    </div>
  );
}

export type InvitationDecision = 'Accepted' | 'Declined';

/**
 * One invitation. Pending invitations get Accept/Decline buttons that ask
 * the parent to open a confirmation; decided ones are shown distinctly.
 */
export function InvitationCard({
  invitation,
  onDecide,
}: {
  invitation: IndustryInvitationRecord;
  onDecide?: (invitation: IndustryInvitationRecord, decision: InvitationDecision) => void;
}) {
  const { state, mentor } = useIndustryDemo();
  const project = state.projects.find((p) => p.id === invitation.projectId);
  if (!project) return null;
  const company = state.companies.find((c) => c.id === project.companyId);
  const fit = mentor
    ? matchIndustryMentorsToProject([mentor], state.companies, project)[0]
    : undefined;
  const isPending = invitation.status === 'Pending';

  return (
    <article
      className={`card-surface flex flex-col gap-4 rounded-2xl p-5 ${
        isPending ? '' : 'opacity-90'
      }`}
      aria-label={`Invitation for ${project.title}, status ${invitation.status}`}
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={getMentorshipStatusTone(invitation.status)}>
            {invitation.status}
          </Badge>
          {fit && <Badge tone="lavender">{fit.compatibilityScore}% expertise fit</Badge>}
          <span className="text-[11px] text-[#5B5561]">
            Invited {invitation.requestedAt}
          </span>
        </div>
        <h3 className="font-display text-base font-semibold text-[#18151C]">
          {project.title}
        </h3>
        <ProjectMetaLine project={project} company={company} />
        <p className="text-sm leading-relaxed text-[#5B5561]">{invitation.note}</p>
      </div>

      {fit && (
        <div className="rounded-xl border border-[#E4DCF9] bg-[#F5F2FC] px-3.5 py-3">
          <h4 className="text-xs font-semibold text-[#45307E]">Why you</h4>
          <p className="mt-1 text-xs leading-relaxed text-[#45307E]">{fit.explanation}</p>
          {fit.matchedSkills.length > 0 && (
            <p className="mt-1.5 text-xs text-[#45307E]">
              Matched expertise:{' '}
              <span className="font-semibold">{fit.matchedSkills.join(', ')}</span>
            </p>
          )}
          {mentor && (
            <p className="mt-1 text-[11px] text-[#5A45A2]">
              Your listed availability: {mentor.availability}
            </p>
          )}
        </div>
      )}

      {isPending && onDecide ? (
        <div className="mt-auto flex flex-col gap-2 border-t border-[#EEE9EF] pt-4 sm:flex-row">
          <button
            type="button"
            onClick={() => onDecide(invitation, 'Accepted')}
            aria-label={`Accept invitation to mentor ${project.title}`}
            className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#B83B7B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#9C2F66]"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            Accept invitation
          </button>
          <button
            type="button"
            onClick={() => onDecide(invitation, 'Declined')}
            aria-label={`Decline invitation to mentor ${project.title}`}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#E3DCE5] bg-white px-4 py-2.5 text-sm font-medium text-[#5B5561] transition-colors hover:border-[#FCD2D2] hover:bg-[#FEF5F5] hover:text-[#B91C1C]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Decline
          </button>
        </div>
      ) : (
        <div className="mt-auto border-t border-[#EEE9EF] pt-3">
          {invitation.status === 'Accepted' ? (
            <Link
              to="/industry/projects"
              className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-[#B83B7B] hover:underline"
            >
              View in Assigned Projects
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <p className="text-xs text-[#5B5561]">
              You declined this invitation. It stays here as a record of the decision.
            </p>
          )}
        </div>
      )}
    </article>
  );
}

/** Confirmation step shared by the dashboard and invitations page. */
export function InvitationConfirmDialog({
  pending,
  onCancel,
  onConfirm,
}: {
  pending: { invitation: IndustryInvitationRecord; decision: InvitationDecision } | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { state } = useIndustryDemo();
  const project = pending
    ? state.projects.find((p) => p.id === pending.invitation.projectId)
    : undefined;
  const accepting = pending?.decision === 'Accepted';

  return (
    <Modal
      open={pending !== null}
      onClose={onCancel}
      title={accepting ? 'Accept this invitation?' : 'Decline this invitation?'}
      subtitle="Demo workspace — the decision is saved in this browser only."
    >
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-[#5B5561]">
          {accepting ? (
            <>
              You will become the industry mentor for{' '}
              <span className="font-semibold text-[#18151C]">
                {project?.title ?? 'this project'}
              </span>
              . It will move to your Assigned Projects, where you can follow the
              student team and milestone progress.
            </>
          ) : (
            <>
              The invitation for{' '}
              <span className="font-semibold text-[#18151C]">
                {project?.title ?? 'this project'}
              </span>{' '}
              will be marked declined. The project will not be added to your
              Assigned Projects.
            </>
          )}
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-[#E3DCE5] bg-white px-5 py-2.5 text-sm font-medium text-[#5B5561] transition-colors hover:bg-[#FAF8FA]"
          >
            Keep reviewing
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-colors ${
              accepting
                ? 'bg-[#B83B7B] hover:bg-[#9C2F66]'
                : 'bg-[#B91C1C] hover:bg-[#991B1B]'
            }`}
          >
            {accepting ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" /> Yes, accept
              </>
            ) : (
              <>
                <X className="h-4 w-4" aria-hidden="true" /> Yes, decline
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/** Hook wiring confirmation + response + toast for invitation decisions. */
export function useInvitationDecision() {
  const { respondToInvitation, pushToast, state } = useIndustryDemo();
  return {
    confirmDecision: (
      invitation: IndustryInvitationRecord,
      decision: InvitationDecision
    ) => {
      // The context action toasts itself; only toast for the local fallback.
      if (respondToInvitation(invitation.id, decision) === 'context') return;
      const project = state.projects.find((p) => p.id === invitation.projectId);
      pushToast(
        decision === 'Accepted' ? 'Invitation accepted' : 'Invitation declined',
        decision === 'Accepted'
          ? `${project?.title ?? 'Project'} added to your Assigned Projects (saved locally).`
          : `${project?.title ?? 'Project'} marked declined (saved locally).`,
        decision === 'Accepted' ? 'success' : 'info'
      );
    },
  };
}
