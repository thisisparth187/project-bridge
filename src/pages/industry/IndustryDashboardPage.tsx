import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  Clock,
  FolderKanban,
  GraduationCap,
  Inbox,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { MetricCard } from '../../components/common/MetricCard';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import type { DemoRole } from '../../types/domain';
import {
  INDUSTRY_ROLE,
  IndustryEmptyState,
  IndustryPageHeader,
  IndustryPersonaSelect,
  InvitationCard,
  InvitationConfirmDialog,
  ProjectMetaLine,
  milestoneProgress,
  useInvitationDecision,
  type InvitationDecision,
} from './IndustryShared';
import { useIndustryDemo, type IndustryInvitationRecord } from './industryDemo';

const FOUR_PARTY_FLOW = [
  {
    icon: Building2,
    party: 'Company',
    role: 'Posts a real industry problem and sponsors the project.',
  },
  {
    icon: Users,
    party: 'Student team',
    role: 'Builds the solution and reports progress at each milestone.',
  },
  {
    icon: GraduationCap,
    party: 'Faculty mentor',
    role: 'Guides the academic side — method, rigour and assessment.',
  },
  {
    icon: Briefcase,
    party: 'You — industry mentor',
    role: 'Bring production practice: feasibility, standards and delivery feedback.',
  },
];

export function IndustryDashboardPage() {
  const {
    state,
    mentor,
    mentorCompanyName,
    pendingInvitations,
    acceptedInvitations,
  } = useIndustryDemo();
  const { confirmDecision } = useInvitationDecision();
  const [pendingDecision, setPendingDecision] = useState<{
    invitation: IndustryInvitationRecord;
    decision: InvitationDecision;
  } | null>(null);

  const assignedProjects = acceptedInvitations
    .map((inv) => state.projects.find((p) => p.id === inv.projectId))
    .filter((p) => p !== undefined);

  const nextActions: { label: string; detail: string; to: string }[] = [];
  if (pendingInvitations.length > 0) {
    nextActions.push({
      label: `Review ${pendingInvitations.length} pending invitation${pendingInvitations.length === 1 ? '' : 's'}`,
      detail: 'Check the expertise fit and duration, then accept or decline.',
      to: '/industry/invitations',
    });
  }
  if (assignedProjects.length > 0) {
    nextActions.push({
      label: 'Check milestone progress on your assigned projects',
      detail: 'See which milestone each student team is on before your next review.',
      to: '/industry/projects',
    });
  }
  nextActions.push({
    label: 'Confirm your expertise and availability are current',
    detail: mentor
      ? `Currently listed as ${mentor.availability} with ${mentor.expertise.length} expertise areas.`
      : 'Your profile drives invitation matching.',
    to: '/industry/profile',
  });

  return (
    <WorkspaceLayout role={INDUSTRY_ROLE as DemoRole}>
      <div className="space-y-8">
        <IndustryPageHeader
          eyebrow="Industry Mentor Overview"
          title={mentor ? mentor.name : 'Industry Mentor'}
          description={
            mentor
              ? `${mentor.title}${mentorCompanyName ? ` · ${mentorCompanyName}` : ''} · ${mentor.experienceYears} years of experience · ${mentor.availability}`
              : 'Your industry mentorship workspace.'
          }
        >
          <IndustryPersonaSelect />
        </IndustryPageHeader>

        {/* How the four parties fit together */}
        <section aria-labelledby="industry-flow-heading" className="space-y-3">
          <h2
            id="industry-flow-heading"
            className="font-display text-lg font-semibold text-[#18151C]"
          >
            Where you fit in Project Bridge
          </h2>
          <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {FOUR_PARTY_FLOW.map((step, index) => {
              const Icon = step.icon;
              const isYou = index === FOUR_PARTY_FLOW.length - 1;
              return (
                <li
                  key={step.party}
                  className={`rounded-2xl border p-4 ${
                    isYou
                      ? 'border-[#F7D6E6] bg-[#FDF2F8]'
                      : 'card-surface'
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                      isYou
                        ? 'bg-[#FCE4EF] text-[#9C2F66]'
                        : 'bg-[#F5F2FC] text-[#5A45A2]'
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <h3 className="font-display mt-3 text-sm font-semibold text-[#18151C]">
                    {index + 1}. {step.party}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#5B5561]">
                    {step.role}
                  </p>
                </li>
              );
            })}
          </ol>
          <p className="text-xs text-[#5B5561]">
            Demo workspace with synthetic data — invitations and decisions are
            saved in this browser only, not sent to a real company.
          </p>
        </section>

        {/* Summary metrics */}
        <section
          aria-label="Mentorship summary"
          className="grid grid-cols-2 gap-4 lg:grid-cols-4"
        >
          <MetricCard
            label="Pending Invitations"
            value={String(pendingInvitations.length)}
            icon={Inbox}
            toneClass="bg-[#FFFBEB] text-[#B45309]"
          />
          <MetricCard
            label="Assigned Projects"
            value={String(assignedProjects.length)}
            icon={FolderKanban}
            toneClass="bg-[#FCE4EF] text-[#9C2F66]"
          />
          <MetricCard
            label="Expertise Areas"
            value={String(mentor?.expertise.length ?? 0)}
            icon={Award}
            toneClass="bg-[#EEE8FB] text-[#5A45A2]"
          />
          <MetricCard
            label="Availability"
            value={
              mentor
                ? mentor.availability
                    .replace(' hrs / week', 'h/wk')
                    .replace(' hr / week', 'h/wk')
                : '—'
            }
            icon={Clock}
            toneClass="bg-[#ECFDF5] text-[#047857]"
          />
        </section>

        {/* Next actions */}
        <section aria-labelledby="industry-next-actions" className="space-y-3">
          <h2
            id="industry-next-actions"
            className="font-display text-lg font-semibold text-[#18151C]"
          >
            Next actions
          </h2>
          <ul className="space-y-2.5">
            {nextActions.map((action) => (
              <li key={action.to + action.label}>
                <Link
                  to={action.to}
                  className="card-surface flex min-h-11 items-center justify-between gap-3 rounded-2xl px-4 py-3 transition-colors hover:border-[#F7D6E6]"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-[#18151C]">
                      {action.label}
                    </span>
                    <span className="mt-0.5 block text-xs text-[#5B5561]">
                      {action.detail}
                    </span>
                  </span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-[#B83B7B]"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Pending invitations preview */}
        <section aria-labelledby="industry-pending-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="industry-pending-heading"
              className="font-display text-lg font-semibold text-[#18151C]"
            >
              Pending invitations
            </h2>
            <Link
              to="/industry/invitations"
              className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-[#B83B7B] hover:underline"
            >
              View all invitations
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          {pendingInvitations.length === 0 ? (
            <IndustryEmptyState
              title="No pending invitations"
              description="When a company invites you to mentor a project, it will appear here with the expertise fit so you can decide."
              actionLabel="View past decisions"
              actionTo="/industry/invitations"
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {pendingInvitations.slice(0, 2).map((invitation) => (
                <InvitationCard
                  key={invitation.id}
                  invitation={invitation}
                  onDecide={(inv, decision) =>
                    setPendingDecision({ invitation: inv, decision })
                  }
                />
              ))}
            </div>
          )}
        </section>

        {/* Assigned projects preview */}
        <section aria-labelledby="industry-assigned-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="industry-assigned-heading"
              className="font-display text-lg font-semibold text-[#18151C]"
            >
              Assigned projects
            </h2>
            <Link
              to="/industry/projects"
              className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-[#B83B7B] hover:underline"
            >
              View assigned projects
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          {assignedProjects.length === 0 ? (
            <IndustryEmptyState
              title="No assigned projects yet"
              description="Accept an invitation and the project — with its student team and milestones — will show up here."
              actionLabel="Review invitations"
              actionTo="/industry/invitations"
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {assignedProjects.slice(0, 4).map((project) => {
                const company = state.companies.find(
                  (c) => c.id === project.companyId
                );
                const progress = milestoneProgress(
                  state.milestones.filter((m) => m.projectId === project.id)
                );
                return (
                  <article
                    key={project.id}
                    className="card-surface space-y-2 rounded-2xl p-5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="success">Mentoring</Badge>
                      <Badge tone="neutral">{project.status}</Badge>
                    </div>
                    <h3 className="font-display text-base font-semibold text-[#18151C]">
                      {project.title}
                    </h3>
                    <ProjectMetaLine project={project} company={company} />
                    <p className="text-xs text-[#5B5561]">
                      {progress.total > 0
                        ? `Milestones: ${progress.completed} of ${progress.total} completed${progress.next ? ` · next: ${progress.next.title} (due ${progress.next.dueDate})` : ''}`
                        : 'No milestones published yet.'}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <InvitationConfirmDialog
        pending={pendingDecision}
        onCancel={() => setPendingDecision(null)}
        onConfirm={() => {
          if (pendingDecision) {
            confirmDecision(pendingDecision.invitation, pendingDecision.decision);
          }
          setPendingDecision(null);
        }}
      />
    </WorkspaceLayout>
  );
}
