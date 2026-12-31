import { Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import { TeamFormationPanel } from '../../components/teams/TeamFormationPanel';
import { useDemo } from '../../context/DemoContext';
import type { Student } from '../../types/domain';
import { computeTeamCoverage } from '../../utils/teamMatching';

export function StudentTeamsPage() {
  const { state, activeStudent } = useDemo();
  const [selectedProjectId, setSelectedProjectId] = useState(
    state.projects[0]?.id ?? ''
  );

  const selectedProject = useMemo(
    () =>
      state.projects.find((p) => p.id === selectedProjectId) ?? state.projects[0],
    [state.projects, selectedProjectId]
  );

  const studentMap = useMemo(
    () => new Map(state.students.map((s) => [s.id, s])),
    [state.students]
  );

  const projectMap = useMemo(
    () => new Map(state.projects.map((p) => [p.id, p])),
    [state.projects]
  );

  /** Teams the active student actually belongs to, across all projects. */
  const myTeams = useMemo(
    () =>
      state.teams.filter((team) =>
        team.members.some((m) => m.studentId === activeStudent.id)
      ),
    [state.teams, activeStudent.id]
  );

  return (
    <WorkspaceLayout role="student">
      <div className="space-y-8">
        <div>
          <Badge tone="pink">Collaborative Cohorts</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
            Teams
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Your existing teams first, then a deterministic recommendation tool for forming a
            new one. Coverage figures are demo estimates from self-reported skills in the
            local dataset.
          </p>
        </div>

        {/* My Teams */}
        <section aria-labelledby="my-teams-heading" className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="my-teams-heading" className="font-display text-lg font-semibold text-ink">
              My Teams
            </h2>
            <Badge tone="lavender">
              {myTeams.length} team{myTeams.length === 1 ? '' : 's'} for {activeStudent.name}
            </Badge>
          </div>

          {myTeams.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-surface-muted p-5 text-sm text-muted">
              <p className="font-medium text-ink">You are not on any team yet</p>
              <p className="mt-1">
                Pick a project below and generate a recommended team, or join an existing team
                for that project if it still has space.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {myTeams.map((team) => {
                const project = projectMap.get(team.projectId);
                const memberStudents = team.members
                  .map((m) => studentMap.get(m.studentId))
                  .filter((s): s is Student => Boolean(s));
                const coverage = project
                  ? computeTeamCoverage(project, memberStudents)
                  : null;
                const myAssignment = team.members.find(
                  (m) => m.studentId === activeStudent.id
                );
                return (
                  <article key={team.id} className="card-surface space-y-3 rounded-2xl p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-base font-semibold text-ink">
                          {team.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-muted">
                          {project ? (
                            <Link
                              to={`/student/projects/${project.id}`}
                              className="font-medium text-primary hover:underline"
                            >
                              {project.title}
                            </Link>
                          ) : (
                            'Project no longer in the demo dataset'
                          )}{' '}
                          · {team.members.length} members · Formed {team.createdAt}
                        </p>
                      </div>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lavender text-lavender-ink">
                        <Users className="h-4 w-4" />
                      </span>
                    </div>

                    {myAssignment && (
                      <p className="text-xs leading-relaxed text-body">
                        <span className="font-semibold text-ink">Your role:</span>{' '}
                        {myAssignment.suggestedRole}. {myAssignment.contributionSummary}
                      </p>
                    )}

                    <p className="text-xs text-muted">
                      Teammates:{' '}
                      {memberStudents
                        .filter((s) => s.id !== activeStudent.id)
                        .map((s) => s.name)
                        .join(', ') || 'just you so far'}
                    </p>

                    {coverage && project && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-ink">Team Skill Coverage</span>
                          <span className="font-semibold text-primary">
                            {coverage.overallCoveragePercent}%
                          </span>
                        </div>
                        <ProgressBar
                          value={coverage.overallCoveragePercent}
                          label={`Skill coverage for ${team.name}`}
                          heightClass="h-1.5"
                        />
                        <p className="text-xs text-muted">
                          {coverage.uncoveredSkillNames.length > 0
                            ? `Missing skills: ${coverage.uncoveredSkillNames.join(', ')}.`
                            : 'No missing skills at the coverage threshold.'}
                        </p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Recommended Teams */}
        <section aria-labelledby="recommended-teams-heading" className="space-y-4">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="min-w-0">
              <h2
                id="recommended-teams-heading"
                className="font-display text-lg font-semibold text-ink"
              >
                Recommended Teams
              </h2>
              <p className="mt-1 text-sm text-muted">
                Choose a project to generate a recommended team, review its coverage and
                missing skills, then create it or join an existing team.
              </p>
            </div>

            <div className="sm:w-80">
              <label
                htmlFor="team-project-select"
                className="mb-1 block text-xs font-medium text-muted"
              >
                Select Project for Team Formation
              </label>
              <select
                id="team-project-select"
                value={selectedProject?.id ?? ''}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink"
              >
                {state.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.teamSizeMin}–{p.teamSizeMax} members)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedProject ? (
            <TeamFormationPanel
              key={selectedProject.id}
              project={selectedProject}
              audience="student"
            />
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-surface-muted p-5 text-sm text-muted">
              No projects are available in the demo dataset, so no team can be recommended yet.
            </div>
          )}
        </section>
      </div>
    </WorkspaceLayout>
  );
}
