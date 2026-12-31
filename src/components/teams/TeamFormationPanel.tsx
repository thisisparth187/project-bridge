import { AlertTriangle, CheckCircle2, Plus, UserMinus, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useDemo } from '../../context/DemoContext';
import type { Project, Student, Team } from '../../types/domain';
import { evaluateStudentProjectCompatibility } from '../../utils/skillMatching';
import {
  computeTeamCoverage,
  suggestTeamForProject,
  type DetailedSuggestedTeamResult,
  type TeamCoverageResult,
} from '../../utils/teamMatching';
import { Badge } from '../common/Badge';
import { ProgressBar } from '../common/ProgressBar';

interface TeamFormationPanelProps {
  project: Project;
  /**
   * 'student' shows join / "you're on this team" actions for the active
   * student. Defaults to 'company' (no join action) so company pages that
   * render this panel unchanged stay truthful.
   */
  audience?: 'student' | 'company';
}

interface DraftMember {
  studentId: string;
  suggestedRole: string;
  contributionSummary: string;
  responsibilities: string[];
  ownedSkills: string[];
}

function CoverageSection({
  coverage,
  headingId,
}: {
  coverage: TeamCoverageResult;
  headingId: string;
}) {
  const missing = coverage.perSkill.filter((s) => s.status !== 'covered');
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h4 id={headingId} className="text-sm font-semibold text-ink">
          Team Skill Coverage
        </h4>
        <p className="font-display text-xl font-bold text-primary">
          {coverage.overallCoveragePercent}%
        </p>
      </div>
      <ProgressBar value={coverage.overallCoveragePercent} label="Team skill coverage" />
      <p className="text-xs leading-relaxed text-muted">{coverage.explanation}</p>

      <ul className="grid gap-1.5 text-xs sm:grid-cols-2">
        {coverage.perSkill.map((skill) => (
          <li
            key={skill.skillName}
            className="flex items-start justify-between gap-2 rounded-lg border border-line bg-surface px-2.5 py-2"
          >
            <span className="min-w-0">
              <span className="font-medium text-ink">{skill.skillName}</span>{' '}
              <span className="text-muted">
                ({skill.weight}% · {skill.criticality})
              </span>
              <span className="block text-muted">
                {skill.bestMemberName
                  ? `Best cover: ${skill.bestMemberName} at ${Math.round(skill.bestSatisfaction * 100)}% satisfaction`
                  : 'No member covers this yet'}
              </span>
            </span>
            <Badge
              tone={
                skill.status === 'covered'
                  ? 'success'
                  : skill.status === 'partial'
                    ? 'warning'
                    : 'danger'
              }
            >
              {skill.status === 'covered'
                ? 'Covered'
                : skill.status === 'partial'
                  ? 'Partial only'
                  : 'Missing'}
            </Badge>
          </li>
        ))}
      </ul>

      <div>
        <h5 className="text-xs font-semibold uppercase tracking-wider text-muted">
          Missing Skills
        </h5>
        {missing.length === 0 ? (
          <p className="mt-1 flex items-center gap-1.5 text-xs text-body">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
            None — every required skill has a member at or above the coverage threshold.
          </p>
        ) : (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {missing.map((skill) => (
              <Badge key={skill.skillName} tone="warning">
                {skill.skillName}
                {skill.status === 'partial'
                  ? ` (best ${Math.round(skill.bestSatisfaction * 100)}%, below threshold)`
                  : ' (no cover)'}
              </Badge>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function TeamFormationPanel({ project, audience = 'company' }: TeamFormationPanelProps) {
  const {
    state,
    activeStudent,
    pushToast,
    createTeamFromSuggestion,
    addMemberToTeam,
    removeMemberFromTeam,
  } = useDemo();
  const [suggestion, setSuggestion] = useState<DetailedSuggestedTeamResult | null>(null);
  const [customTeamName, setCustomTeamName] = useState('');
  const [draftMembers, setDraftMembers] = useState<DraftMember[]>([]);
  const [selectedAddStudentId, setSelectedAddStudentId] = useState('');

  const existingTeams = useMemo(
    () => state.teams.filter((t) => t.projectId === project.id),
    [state.teams, project.id]
  );

  const studentMap = useMemo(
    () => new Map(state.students.map((s) => [s.id, s])),
    [state.students]
  );

  /** Students already in a team for this project cannot join another one. */
  const teamedStudentIds = useMemo(
    () =>
      new Set(existingTeams.flatMap((team) => team.members.map((m) => m.studentId))),
    [existingTeams]
  );

  const availablePool = useMemo(
    () => state.students.filter((s) => !teamedStudentIds.has(s.id)),
    [state.students, teamedStudentIds]
  );

  const handleSuggest = () => {
    const result = suggestTeamForProject(project, availablePool, project.teamSizeMax);
    setSuggestion(result);
    setCustomTeamName(result.suggestedName);
    setDraftMembers(
      result.members.map((m) => ({
        studentId: m.studentId,
        suggestedRole: m.suggestedRole,
        contributionSummary: m.contributionSummary,
        responsibilities: m.responsibilities,
        ownedSkills: m.ownedSkills,
      }))
    );
    setSelectedAddStudentId('');
  };

  const draftStudentObjects = useMemo(
    () =>
      draftMembers
        .map((m) => studentMap.get(m.studentId))
        .filter((s): s is Student => Boolean(s)),
    [draftMembers, studentMap]
  );

  const draftCoverage = useMemo(
    () => computeTeamCoverage(project, draftStudentObjects),
    [project, draftStudentObjects]
  );

  const draftConflicts = useMemo(
    () => draftMembers.filter((m) => teamedStudentIds.has(m.studentId)),
    [draftMembers, teamedStudentIds]
  );

  const availableToAddInDraft = useMemo(
    () =>
      availablePool.filter((s) => !draftMembers.some((dm) => dm.studentId === s.id)),
    [availablePool, draftMembers]
  );

  const draftAtMax = draftMembers.length >= project.teamSizeMax;
  const draftBelowMin = draftMembers.length < project.teamSizeMin;
  const duplicateTeamName = existingTeams.some(
    (team) => team.name.trim().toLowerCase() === customTeamName.trim().toLowerCase()
  );

  const handleAddDraftMember = () => {
    if (!selectedAddStudentId) return;
    const stu = studentMap.get(selectedAddStudentId);
    if (!stu) return;
    if (draftMembers.some((m) => m.studentId === stu.id)) {
      pushToast('Already in draft', `${stu.name} is already in this recommended team.`, 'warning');
      return;
    }
    if (teamedStudentIds.has(stu.id)) {
      pushToast(
        'Already teamed',
        `${stu.name} is already in another team for this project.`,
        'warning'
      );
      return;
    }
    if (draftAtMax) {
      pushToast(
        'Team is full',
        `This project allows at most ${project.teamSizeMax} members per team.`,
        'warning'
      );
      return;
    }
    const compat = evaluateStudentProjectCompatibility(stu, project);
    setDraftMembers((prev) => [
      ...prev,
      {
        studentId: stu.id,
        suggestedRole: compat.recommendedRole,
        contributionSummary: compat.roleRationale,
        responsibilities: [
          `Supports the team as ${compat.recommendedRole}; coverage above recalculates with them included.`,
        ],
        ownedSkills: [],
      },
    ]);
    setSelectedAddStudentId('');
  };

  const handleSaveTeam = () => {
    if (draftMembers.length === 0) return;
    if (draftBelowMin) {
      pushToast(
        'Team too small',
        `This project needs at least ${project.teamSizeMin} members per team; the draft has ${draftMembers.length}.`,
        'warning'
      );
      return;
    }
    if (draftAtMax && draftMembers.length > project.teamSizeMax) {
      pushToast(
        'Team too large',
        `This project allows at most ${project.teamSizeMax} members per team.`,
        'warning'
      );
      return;
    }
    if (draftConflicts.length > 0) {
      const names = draftConflicts
        .map((m) => studentMap.get(m.studentId)?.name ?? m.studentId)
        .join(', ');
      pushToast(
        'Already teamed',
        `${names} already belong to another team for this project. Remove them from the draft first.`,
        'warning'
      );
      return;
    }
    if (duplicateTeamName) {
      pushToast(
        'Name already used',
        `A team called “${customTeamName.trim()}” already exists for this project. Pick a different name.`,
        'warning'
      );
      return;
    }
    createTeamFromSuggestion(
      project.id,
      customTeamName,
      draftMembers.map(({ studentId, suggestedRole, contributionSummary }) => ({
        studentId,
        suggestedRole,
        contributionSummary,
      }))
    );
    setSuggestion(null);
    setDraftMembers([]);
  };

  const recommendedAdditionsFor = (team: Team) => {
    const memberStudents = team.members
      .map((m) => studentMap.get(m.studentId))
      .filter((s): s is Student => Boolean(s));
    const baseCoverage = computeTeamCoverage(project, memberStudents).overallCoveragePercent;
    return availablePool
      .filter((s) => !team.members.some((m) => m.studentId === s.id))
      .map((candidate) => ({
        candidate,
        coverageGain:
          Math.round(
            (computeTeamCoverage(project, [...memberStudents, candidate])
              .overallCoveragePercent -
              baseCoverage) *
              10
          ) / 10,
      }))
      .sort(
        (a, b) =>
          b.coverageGain - a.coverageGain ||
          a.candidate.name.localeCompare(b.candidate.name)
      )
      .slice(0, 3);
  };

  const handleJoinTeam = (team: Team) => {
    if (team.members.some((m) => m.studentId === activeStudent.id)) {
      pushToast('Already a member', `You are already in ${team.name}.`, 'warning');
      return;
    }
    if (teamedStudentIds.has(activeStudent.id)) {
      pushToast(
        'Already teamed',
        'You are already in another team for this project, so you cannot join this one too.',
        'warning'
      );
      return;
    }
    if (team.members.length >= project.teamSizeMax) {
      pushToast(
        'Team is full',
        `This project allows at most ${project.teamSizeMax} members per team.`,
        'warning'
      );
      return;
    }
    const compat = evaluateStudentProjectCompatibility(activeStudent, project);
    addMemberToTeam(team.id, {
      studentId: activeStudent.id,
      suggestedRole: compat.recommendedRole,
      contributionSummary: compat.roleRationale,
    });
  };

  return (
    <div className="space-y-5">
      {/* Header + Suggest CTA */}
      <div className="card-surface flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-lg font-semibold text-ink">
              Smart Team Formation
            </h3>
            <Badge tone="lavender">Deterministic Demo Matching</Badge>
          </div>
          <p className="mt-1 text-sm text-muted">
            Recommends a complementary team of {project.teamSizeMin}–{project.teamSizeMax}{' '}
            students for this project from self-reported skills in the demo dataset.
            Students already in a team for this project are excluded, so a recommendation
            never double-books anyone.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSuggest}
          className="btn-primary shrink-0 px-5 py-2.5 text-sm"
        >
          <Users className="h-4 w-4" />
          {suggestion ? 'Regenerate Recommendation' : 'Recommend a Team'}
        </button>
      </div>

      {/* Recommended Team (draft) */}
      {suggestion ? (
        <section
          aria-labelledby="recommended-team-heading"
          className="card-surface space-y-5 rounded-2xl border-primary-blush bg-surface-pink p-5"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1">
              <h3
                id="recommended-team-heading"
                className="font-display text-base font-semibold text-ink"
              >
                Recommended Team
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{suggestion.rationale}</p>
              <label
                htmlFor="suggested-team-name"
                className="mt-3 block text-xs font-medium text-muted"
              >
                Team name
              </label>
              <input
                id="suggested-team-name"
                type="text"
                value={customTeamName}
                onChange={(e) => setCustomTeamName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm font-medium text-ink sm:max-w-xs"
              />
              {duplicateTeamName && (
                <p className="mt-1 text-xs text-danger">
                  A team with this name already exists for this project — choose another name
                  before creating.
                </p>
              )}
            </div>
            <Badge tone={draftBelowMin ? 'warning' : 'pink'}>
              {draftMembers.length} of {project.teamSizeMin}–{project.teamSizeMax} members
            </Badge>
          </div>

          {draftBelowMin && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-warning-soft p-3.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <p className="text-xs leading-relaxed text-body">
                {suggestion.sizeExplanation} Add available members below before creating the
                team — creation stays disabled below the {project.teamSizeMin}-member minimum.
              </p>
            </div>
          )}

          {draftConflicts.length > 0 && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-danger-soft p-3.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
              <p className="text-xs leading-relaxed text-body">
                {draftConflicts
                  .map((m) => studentMap.get(m.studentId)?.name ?? m.studentId)
                  .join(', ')}{' '}
                joined another team for this project after this recommendation was generated.
                Remove them from the draft before creating.
              </p>
            </div>
          )}

          <CoverageSection coverage={draftCoverage} headingId="draft-coverage-heading" />

          <div>
            <h4 className="text-sm font-semibold text-ink">
              Recommended Members &amp; Team Responsibilities
            </h4>
            {draftMembers.length === 0 ? (
              <p className="mt-2 rounded-xl border border-dashed border-line bg-surface p-4 text-sm text-muted">
                No members in this draft. Add available students below, or regenerate the
                recommendation.
              </p>
            ) : (
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {draftMembers.map((member) => {
                  const stu = studentMap.get(member.studentId);
                  if (!stu) return null;
                  return (
                    <div
                      key={member.studentId}
                      className="flex items-start justify-between gap-3 rounded-xl border border-line bg-surface p-3.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary">
                            {stu.avatarInitials}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink">{stu.name}</p>
                            <p className="truncate text-xs font-medium text-primary">
                              {member.suggestedRole}
                            </p>
                          </div>
                        </div>
                        <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted">
                          {member.responsibilities.map((responsibility) => (
                            <li key={responsibility}>{responsibility}</li>
                          ))}
                        </ul>
                        {member.ownedSkills.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {member.ownedSkills.map((skill) => (
                              <Badge key={skill} tone="success">
                                Owns: {skill}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftMembers((prev) =>
                            prev.filter((m) => m.studentId !== member.studentId)
                          )
                        }
                        aria-label={`Remove ${stu.name} from draft team`}
                        className="shrink-0 rounded-lg p-1.5 text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                      >
                        <UserMinus className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between gap-3 border-t border-line pt-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <select
                aria-label="Select candidate to add to team"
                value={selectedAddStudentId}
                onChange={(e) => setSelectedAddStudentId(e.target.value)}
                disabled={draftAtMax || availableToAddInDraft.length === 0}
                className="min-w-0 max-w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink"
              >
                <option value="">
                  {draftAtMax
                    ? `Team full (${project.teamSizeMax} max)`
                    : availableToAddInDraft.length === 0
                      ? 'No available students to add'
                      : 'Add available candidate…'}
                </option>
                {availableToAddInDraft.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.skills.slice(0, 2).map((k) => k.skillName).join(', ')})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddDraftMember}
                disabled={!selectedAddStudentId || draftAtMax}
                className="btn-secondary px-3 py-2 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSuggestion(null);
                  setDraftMembers([]);
                }}
                className="rounded-full px-4 py-2 text-xs font-medium text-muted hover:text-ink"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={handleSaveTeam}
                disabled={
                  draftMembers.length === 0 ||
                  draftBelowMin ||
                  draftMembers.length > project.teamSizeMax ||
                  draftConflicts.length > 0 ||
                  duplicateTeamName
                }
                className="btn-primary px-5 py-2 text-xs"
              >
                Create Team ({draftMembers.length} members)
              </button>
            </div>
          </div>
        </section>
      ) : (
        <div className="rounded-2xl border border-dashed border-line bg-surface-muted p-5 text-sm text-muted">
          <p className="font-medium text-ink">No recommended team yet</p>
          <p className="mt-1">
            Generate one to see recommended members, team skill coverage, missing skills, and
            each member&apos;s responsibilities before you create anything.
          </p>
        </div>
      )}

      {/* Existing teams for this project */}
      <section aria-labelledby="existing-teams-heading" className="space-y-3">
        <h3 id="existing-teams-heading" className="text-sm font-semibold text-ink">
          Existing Teams for this Project ({existingTeams.length})
        </h3>
        {existingTeams.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-surface-muted p-5 text-sm text-muted">
            No teams have been formed for this project yet. Create one from the recommendation
            above.
          </div>
        ) : (
          existingTeams.map((team) => {
            const memberStudents = team.members
              .map((m) => studentMap.get(m.studentId))
              .filter((s): s is Student => Boolean(s));
            const coverage = computeTeamCoverage(project, memberStudents);
            const isMyTeam =
              audience === 'student' &&
              team.members.some((m) => m.studentId === activeStudent.id);
            const teamFull = team.members.length >= project.teamSizeMax;
            const atMinimum = team.members.length <= project.teamSizeMin;
            const additions = teamFull ? [] : recommendedAdditionsFor(team);

            return (
              <div key={team.id} className="card-surface space-y-4 rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lavender text-lavender-ink">
                      <Users className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-display text-base font-semibold text-ink">
                        {team.name}
                      </p>
                      <p className="text-xs text-muted">
                        {team.members.length} of {project.teamSizeMin}–{project.teamSizeMax}{' '}
                        members · Formed {team.createdAt}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {isMyTeam && <Badge tone="success">You&apos;re on this team</Badge>}
                    {teamFull && <Badge tone="neutral">Team full</Badge>}
                    {audience === 'student' && !isMyTeam && (
                      <button
                        type="button"
                        onClick={() => handleJoinTeam(team)}
                        disabled={teamFull || teamedStudentIds.has(activeStudent.id)}
                        title={
                          teamFull
                            ? `This project allows at most ${project.teamSizeMax} members per team`
                            : teamedStudentIds.has(activeStudent.id)
                              ? 'You are already in another team for this project'
                              : undefined
                        }
                        className="btn-secondary px-4 py-1.5 text-xs"
                      >
                        Join this team
                      </button>
                    )}
                  </div>
                </div>

                <CoverageSection coverage={coverage} headingId={`coverage-${team.id}`} />

                <div>
                  <h4 className="text-sm font-semibold text-ink">Team Responsibilities</h4>
                  <div className="mt-2 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {team.members.map((m) => {
                      const stu = studentMap.get(m.studentId);
                      if (!stu) return null;
                      const owned = coverage.perSkill
                        .filter(
                          (skill) =>
                            skill.status === 'covered' && skill.bestMemberId === stu.id
                        )
                        .map((skill) => skill.skillName);
                      return (
                        <div
                          key={m.studentId}
                          className="flex items-start justify-between gap-2 rounded-xl border border-line bg-surface-muted p-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink">{stu.name}</p>
                            <p className="truncate text-xs font-medium text-lavender-ink">
                              {m.suggestedRole}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-muted">
                              {m.contributionSummary}
                            </p>
                            {owned.length > 0 && (
                              <p className="mt-1 text-xs text-body">
                                Strongest cover for: {owned.join(', ')}
                              </p>
                            )}
                          </div>
                          {!atMinimum && (
                            <button
                              type="button"
                              onClick={() => removeMemberFromTeam(team.id, m.studentId)}
                              aria-label={`Remove ${stu.name} from ${team.name}`}
                              className="shrink-0 rounded-lg p-1 text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                            >
                              <UserMinus className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {atMinimum && (
                    <p className="mt-2 text-xs text-muted">
                      This team is at the {project.teamSizeMin}-member minimum for the project,
                      so members cannot be removed until someone else joins.
                    </p>
                  )}
                </div>

                {!teamFull && (
                  <div className="border-t border-line pt-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Recommended Members to Add
                    </h4>
                    {additions.length === 0 ? (
                      <p className="mt-1.5 text-xs text-muted">
                        No available students left to add — everyone else in the demo pool is
                        already in a team for this project.
                      </p>
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {additions.map(({ candidate, coverageGain }) => {
                          const compat = evaluateStudentProjectCompatibility(
                            candidate,
                            project
                          );
                          return (
                            <button
                              key={candidate.id}
                              type="button"
                              onClick={() =>
                                addMemberToTeam(team.id, {
                                  studentId: candidate.id,
                                  suggestedRole: compat.recommendedRole,
                                  contributionSummary: compat.roleRationale,
                                })
                              }
                              className="btn-secondary px-3 py-1.5 text-xs"
                            >
                              <Plus className="h-3 w-3" />
                              {candidate.name}
                              <span className="text-muted">
                                {coverageGain > 0
                                  ? `+${coverageGain}% coverage`
                                  : 'no coverage gain'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <p className="mt-1.5 text-xs text-muted">
                      Ranked by how much team skill coverage would rise if they joined, from
                      self-reported demo skills.
                    </p>
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
