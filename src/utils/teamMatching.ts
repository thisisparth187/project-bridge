import { evaluateStudentProjectCompatibility } from './skillMatching';
import type {
  Project,
  Student,
  SuggestedTeamMember,
  SuggestedTeamResult,
} from '../types/domain';

/** A required skill counts as covered when the best member reaches this satisfaction. */
export const TEAM_COVERAGE_THRESHOLD = 0.7;

export interface TeamSkillCoverageDetail {
  skillName: string;
  weight: number;
  criticality: 'Must-have' | 'Nice-to-have';
  /** Best member satisfaction for this skill, 0–1. */
  bestSatisfaction: number;
  /** Member providing that best coverage, if any. */
  bestMemberName: string | null;
  bestMemberId: string | null;
  status: 'covered' | 'partial' | 'uncovered';
}

export interface TeamCoverageResult {
  overallCoveragePercent: number;
  coveredSkillNames: string[];
  uncoveredSkillNames: string[];
  perSkill: TeamSkillCoverageDetail[];
  /** How the coverage percentage is computed, in plain language. */
  explanation: string;
}

export interface DetailedSuggestedTeamMember extends SuggestedTeamMember {
  /** Required skills this member is the team's strongest cover for. */
  ownedSkills: string[];
  /** Concrete responsibilities derived from owned/supporting skills. */
  responsibilities: string[];
}

export interface DetailedSuggestedTeamResult
  extends Omit<SuggestedTeamResult, 'members'> {
  members: DetailedSuggestedTeamMember[];
  teamSizeMin: number;
  teamSizeMax: number;
  /** Size the algorithm aimed for (clamped to the project's min/max). */
  targetSize: number;
  /** Unique students available to pick from. */
  poolSize: number;
  /** Whether the suggested size meets the project minimum, and why not if it doesn't. */
  sizeExplanation: string;
  coverage: TeamCoverageResult;
}

/**
 * Deterministic complementary team formation:
 * Uses greedy set-cover with diversity bonus so members bring complementary
 * skills rather than duplicating identical skillsets.
 *
 * Size rules: the suggestion never exceeds project.teamSizeMax, aims for at
 * least project.teamSizeMin when the pool allows, and says so plainly when
 * the pool is too small. Members are unique (duplicate pool entries by id
 * are ignored). Compatibility inputs are demo estimates from self-reported
 * skills.
 */
export function suggestTeamForProject(
  project: Project,
  studentPool: Student[],
  preferredSize?: number
): DetailedSuggestedTeamResult {
  const uniquePool: Student[] = [];
  const seenIds = new Set<string>();
  for (const student of studentPool) {
    if (seenIds.has(student.id)) continue;
    seenIds.add(student.id);
    uniquePool.push(student);
  }

  const sizeMin = Math.max(1, project.teamSizeMin);
  const sizeMax = Math.max(sizeMin, project.teamSizeMax);
  const desiredSize = Math.min(
    Math.max(preferredSize ?? Math.min(4, sizeMax), sizeMin),
    sizeMax
  );
  const targetSize = Math.min(desiredSize, uniquePool.length);

  const remainingNeed = new Map<string, number>();
  for (const req of project.requiredSkills) {
    remainingNeed.set(req.skillName, req.weight);
  }

  const chosen: { student: Student; role: string; rationale: string }[] = [];
  const usedIds = new Set<string>();

  for (let slot = 0; slot < targetSize; slot += 1) {
    let bestCandidate: {
      student: Student;
      gain: number;
      role: string;
      rationale: string;
    } | null = null;

    for (const student of uniquePool) {
      if (usedIds.has(student.id)) continue;
      const evalResult = evaluateStudentProjectCompatibility(student, project);

      let marginalGain = 0;

      for (const gap of evalResult.skillGaps) {
        const currentNeed = remainingNeed.get(gap.skillName) ?? 0;
        if (gap.satisfaction > 0) {
          // Reward covering previously uncovered skills significantly higher than redundant overlap
          const redundancyFactor = currentNeed > 0 ? 1.0 : 0.15;
          marginalGain += gap.weight * gap.satisfaction * redundancyFactor;
        }
      }

      // Slight tie-breaker for overall compatibility
      marginalGain += evalResult.compatibilityScore * 0.05;

      const isBetter =
        !bestCandidate ||
        marginalGain > bestCandidate.gain + 1e-9 ||
        (Math.abs(marginalGain - bestCandidate.gain) <= 1e-9 &&
          student.id.localeCompare(bestCandidate.student.id) < 0);

      if (isBetter) {
        bestCandidate = {
          student,
          gain: marginalGain,
          role: evalResult.recommendedRole,
          rationale: evalResult.roleRationale,
        };
      }
    }

    if (!bestCandidate) break;
    usedIds.add(bestCandidate.student.id);

    // Reduce remaining need for covered skills
    const evalBest = evaluateStudentProjectCompatibility(bestCandidate.student, project);
    for (const gap of evalBest.skillGaps) {
      if (gap.satisfaction >= 0.75) {
        remainingNeed.set(gap.skillName, 0);
      } else if (gap.satisfaction > 0) {
        const prev = remainingNeed.get(gap.skillName) ?? 0;
        remainingNeed.set(gap.skillName, Math.max(0, prev * (1 - gap.satisfaction)));
      }
    }

    chosen.push({
      student: bestCandidate.student,
      role: bestCandidate.role,
      rationale: bestCandidate.rationale,
    });
  }

  const coverage = computeTeamCoverage(
    project,
    chosen.map((m) => m.student)
  );

  // Responsibilities: each covered skill is owned by the member who covers
  // it best (ties keep the earlier-picked member, so this is deterministic).
  const members: DetailedSuggestedTeamMember[] = chosen.map((member) => {
    const evalResult = evaluateStudentProjectCompatibility(member.student, project);
    const ownedSkills = coverage.perSkill
      .filter(
        (detail) =>
          detail.status === 'covered' && detail.bestMemberId === member.student.id
      )
      .map((detail) => detail.skillName);
    const supportingSkills = evalResult.skillGaps
      .filter(
        (gap) =>
          gap.satisfaction > 0 &&
          gap.satisfaction < TEAM_COVERAGE_THRESHOLD &&
          !ownedSkills.includes(gap.skillName)
      )
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 2)
      .map((gap) => gap.skillName);

    const responsibilities: string[] = [];
    if (ownedSkills.length > 0) {
      responsibilities.push(
        `Owns ${ownedSkills.join(' and ')} work — strongest coverage on this team.`
      );
    }
    if (supportingSkills.length > 0) {
      responsibilities.push(
        `Supports ${supportingSkills.join(' and ')} while building toward target proficiency.`
      );
    }
    if (responsibilities.length === 0) {
      responsibilities.push(
        'Pairs with skill owners on delivery and documentation; no required skill where they are currently the strongest cover.'
      );
    }

    return {
      studentId: member.student.id,
      student: member.student,
      suggestedRole: member.role,
      contributionSummary: `${responsibilities.join(' ')} ${member.rationale}`,
      coveredSkills: ownedSkills,
      ownedSkills,
      responsibilities,
      matchContributionScore: Math.round(evalResult.compatibilityScore),
    };
  });

  const sizeExplanation =
    members.length >= sizeMin
      ? `Suggested ${members.length} member${members.length === 1 ? '' : 's'}, within this project's ${sizeMin}–${sizeMax} team size.`
      : `Only ${members.length} unique student${members.length === 1 ? '' : 's'} available in the demo pool, below this project's minimum team size of ${sizeMin} — the suggestion cannot reach the minimum until more students are added. It never exceeds the maximum of ${sizeMax}.`;

  return {
    projectId: project.id,
    suggestedName: `${project.title.split(' ').slice(0, 2).join(' ')} Squad`,
    members,
    overallCoveragePercent: coverage.overallCoveragePercent,
    coveredSkillNames: coverage.coveredSkillNames,
    uncoveredSkillNames: coverage.uncoveredSkillNames,
    rationale:
      `Selected ${members.length} complementary students by greedy coverage of the ${project.requiredSkills.length} required skills (new coverage counts fully, duplicate overlap at 15%), using demo compatibility estimates from self-reported skills. ` +
      sizeExplanation +
      (coverage.uncoveredSkillNames.length > 0
        ? ` Still uncovered (best member below ${Math.round(TEAM_COVERAGE_THRESHOLD * 100)}% satisfaction): ${coverage.uncoveredSkillNames.join(', ')}.`
        : ' Every required skill has a member at or above the coverage threshold.'),
    teamSizeMin: sizeMin,
    teamSizeMax: sizeMax,
    targetSize,
    poolSize: uniquePool.length,
    sizeExplanation,
    coverage,
  };
}

export function computeTeamCoverage(
  project: Project,
  members: Student[]
): TeamCoverageResult {
  const uniqueMembers: Student[] = [];
  const seen = new Set<string>();
  for (const member of members) {
    if (seen.has(member.id)) continue;
    seen.add(member.id);
    uniqueMembers.push(member);
  }

  const explanation =
    `Coverage is the weight-averaged best-member satisfaction across required skills: ` +
    `for each skill the strongest member counts (direct match 100%, proficiency gap proportionally, ` +
    `mapped related skill a flat 30%, missing 0%), weighted by the skill's project weight. ` +
    `A skill is listed as covered when its best member reaches ${Math.round(TEAM_COVERAGE_THRESHOLD * 100)}% satisfaction; ` +
    `below that it is a missing skill for the team even if someone has partial credit. ` +
    `Based on self-reported skills in the demo dataset.`;

  if (uniqueMembers.length === 0) {
    return {
      overallCoveragePercent: 0,
      coveredSkillNames: [],
      uncoveredSkillNames: project.requiredSkills.map((r) => r.skillName),
      perSkill: project.requiredSkills.map((req) => ({
        skillName: req.skillName,
        weight: req.weight,
        criticality: req.criticality,
        bestSatisfaction: 0,
        bestMemberName: null,
        bestMemberId: null,
        status: 'uncovered' as const,
      })),
      explanation,
    };
  }

  const memberResults = uniqueMembers.map((member) => ({
    member,
    result: evaluateStudentProjectCompatibility(member, project),
  }));

  let weightedCovered = 0;
  let totalWeight = 0;
  const coveredSkillNames: string[] = [];
  const uncoveredSkillNames: string[] = [];
  const perSkill: TeamSkillCoverageDetail[] = [];

  for (const req of project.requiredSkills) {
    totalWeight += req.weight;
    let bestSatisfaction = 0;
    let bestMemberName: string | null = null;
    let bestMemberId: string | null = null;

    for (const { member, result } of memberResults) {
      const gap = result.skillGaps.find((g) => g.skillName === req.skillName);
      if (gap && gap.satisfaction > bestSatisfaction) {
        bestSatisfaction = gap.satisfaction;
        bestMemberName = member.name;
        bestMemberId = member.id;
      }
    }

    weightedCovered += req.weight * bestSatisfaction;
    const status =
      bestSatisfaction >= TEAM_COVERAGE_THRESHOLD
        ? 'covered'
        : bestSatisfaction > 0
          ? 'partial'
          : 'uncovered';
    if (status === 'covered') {
      coveredSkillNames.push(req.skillName);
    } else {
      uncoveredSkillNames.push(req.skillName);
    }
    perSkill.push({
      skillName: req.skillName,
      weight: req.weight,
      criticality: req.criticality,
      bestSatisfaction,
      bestMemberName,
      bestMemberId,
      status,
    });
  }

  const overallCoveragePercent =
    totalWeight > 0 ? Math.round((weightedCovered / totalWeight) * 1000) / 10 : 0;

  return {
    overallCoveragePercent,
    coveredSkillNames,
    uncoveredSkillNames,
    perSkill,
    explanation,
  };
}
