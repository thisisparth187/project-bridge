import { GraduationCap, Users } from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import type { DemoRole } from '../../types/domain';
import {
  INDUSTRY_ROLE,
  IndustryEmptyState,
  IndustryPageHeader,
  MilestoneVisibility,
  ProjectMetaLine,
  SkillNeeds,
} from './IndustryShared';
import { useIndustryDemo } from './industryDemo';

export function IndustryProjectsPage() {
  const { state, acceptedInvitations } = useIndustryDemo();

  const assigned = acceptedInvitations
    .map((invitation) => ({
      invitation,
      project: state.projects.find((p) => p.id === invitation.projectId),
    }))
    .filter((item) => item.project !== undefined);

  return (
    <WorkspaceLayout role={INDUSTRY_ROLE as DemoRole}>
      <div className="space-y-6">
        <IndustryPageHeader
          eyebrow="Assigned Projects"
          title="Projects you mentor"
          description="Projects whose invitations you accepted. Team and milestone details are read-only here — the student team and faculty mentor update progress, you review it."
        />

        {assigned.length === 0 ? (
          <IndustryEmptyState
            title="No assigned projects yet"
            description="You have not accepted any mentoring invitation. Pending invitations show the company, duration and expertise fit before you commit."
            actionLabel="Review invitations"
            actionTo="/industry/invitations"
          />
        ) : (
          <div className="space-y-5">
            {assigned.map(({ invitation, project }) => {
              if (!project) return null;
              const company = state.companies.find(
                (c) => c.id === project.companyId
              );
              const teams = state.teams.filter((t) => t.projectId === project.id);
              const milestones = state.milestones.filter(
                (m) => m.projectId === project.id
              );
              const facultyMentors = state.mentorshipRequests
                .filter(
                  (mr) => mr.projectId === project.id && mr.status === 'Accepted'
                )
                .map((mr) => state.faculty.find((f) => f.id === mr.facultyId))
                .filter((f) => f !== undefined);

              return (
                <article
                  key={invitation.id}
                  className="card-surface space-y-5 rounded-2xl p-5 sm:p-6"
                  aria-label={`Assigned project ${project.title}`}
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="success">You are mentoring</Badge>
                      <Badge tone="neutral">{project.status}</Badge>
                      <span className="text-[11px] text-[#5B5561]">
                        Invited {invitation.requestedAt}
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-semibold text-[#18151C] sm:text-xl">
                      {project.title}
                    </h2>
                    <ProjectMetaLine project={project} company={company} />
                    <p className="max-w-3xl text-sm leading-relaxed text-[#5B5561]">
                      {project.summary}
                    </p>
                    {facultyMentors.length > 0 && (
                      <p className="flex flex-wrap items-center gap-1.5 text-xs text-[#5B5561]">
                        <GraduationCap
                          className="h-3.5 w-3.5 text-[#5A45A2]"
                          aria-hidden="true"
                        />
                        Faculty co-mentor
                        {facultyMentors.length > 1 ? 's' : ''}:{' '}
                        <span className="font-medium text-[#18151C]">
                          {facultyMentors.map((f) => f.name).join(', ')}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="grid gap-5 lg:grid-cols-2">
                    <section
                      aria-label={`Student team for ${project.title}`}
                      className="space-y-3"
                    >
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#18151C] uppercase">
                        <Users className="h-3.5 w-3.5 text-[#B83B7B]" aria-hidden="true" />
                        Student team
                      </h3>
                      {teams.length === 0 ? (
                        <p className="text-xs leading-relaxed text-[#5B5561]">
                          No student team has been formed for this project yet.
                          Team members will appear here once the company and
                          faculty finalise the cohort.
                        </p>
                      ) : (
                        teams.map((team) => (
                          <div key={team.id} className="space-y-2">
                            <p className="text-sm font-medium text-[#18151C]">
                              {team.name}
                            </p>
                            <ul className="space-y-2">
                              {team.members.map((member) => {
                                const student = state.students.find(
                                  (s) => s.id === member.studentId
                                );
                                return (
                                  <li
                                    key={member.studentId}
                                    className="rounded-xl border border-[#EEE9EF] bg-[#FAF8FA] px-3 py-2"
                                  >
                                    <p className="text-xs font-medium text-[#18151C]">
                                      {student?.name ?? 'Student'} ·{' '}
                                      {member.suggestedRole}
                                    </p>
                                    <p className="mt-0.5 text-[11px] leading-relaxed text-[#5B5561]">
                                      {member.contributionSummary}
                                    </p>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        ))
                      )}
                      <SkillNeeds project={project} />
                    </section>

                    <section aria-label={`Milestones for ${project.title}`}>
                      <MilestoneVisibility milestones={milestones} />
                    </section>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </WorkspaceLayout>
  );
}
