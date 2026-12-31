import { useState } from 'react';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import type { DemoRole } from '../../types/domain';
import {
  INDUSTRY_ROLE,
  IndustryEmptyState,
  IndustryPageHeader,
  InvitationCard,
  InvitationConfirmDialog,
  useInvitationDecision,
  type InvitationDecision,
} from './IndustryShared';
import { useIndustryDemo, type IndustryInvitationRecord } from './industryDemo';

export function IndustryInvitationsPage() {
  const { pendingInvitations, acceptedInvitations, declinedInvitations } =
    useIndustryDemo();
  const { confirmDecision } = useInvitationDecision();
  const [pendingDecision, setPendingDecision] = useState<{
    invitation: IndustryInvitationRecord;
    decision: InvitationDecision;
  } | null>(null);

  const pastDecisions = [...acceptedInvitations, ...declinedInvitations].sort(
    (a, b) => b.requestedAt.localeCompare(a.requestedAt)
  );

  return (
    <WorkspaceLayout role={INDUSTRY_ROLE as DemoRole}>
      <div className="space-y-8">
        <IndustryPageHeader
          eyebrow="Invitations"
          title="Mentoring invitations"
          description="Companies invite you based on your listed expertise. Review the fit and duration, then accept or decline — you will be asked to confirm, and the decision is saved in this browser (demo data)."
        />

        <section aria-labelledby="invitations-pending-heading" className="space-y-4">
          <h2
            id="invitations-pending-heading"
            className="font-display text-lg font-semibold text-[#18151C]"
          >
            Pending ({pendingInvitations.length})
          </h2>
          {pendingInvitations.length === 0 ? (
            <IndustryEmptyState
              title="Nothing waiting on you"
              description="There are no pending invitations right now. New invitations from companies will appear here with a why-you expertise breakdown."
              actionLabel="Back to overview"
              actionTo="/industry/dashboard"
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {pendingInvitations.map((invitation) => (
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

        <section aria-labelledby="invitations-past-heading" className="space-y-4">
          <h2
            id="invitations-past-heading"
            className="font-display text-lg font-semibold text-[#18151C]"
          >
            Past decisions ({pastDecisions.length})
          </h2>
          {pastDecisions.length === 0 ? (
            <IndustryEmptyState
              title="No past decisions yet"
              description="Invitations you accept or decline will be listed here, separate from anything still pending."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {pastDecisions.map((invitation) => (
                <InvitationCard key={invitation.id} invitation={invitation} />
              ))}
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
