import { SKILL_RELATIONS } from '../data/demoSkills';
import type { DifficultyBreakdown, DifficultyTier, Project, Student } from '../types/domain';

/**
 * Deterministic project-level difficulty calculation.
 * Independent of the individual viewing student.
 * Formula (preserved exactly):
 * Difficulty = 0.30 * Scarcity + 0.30 * Complexity + 0.20 * Dependencies + 0.20 * Team Feasibility
 *
 * Scarcity and feasibility are measured against the synthetic demo student
 * pool passed in — they say how rare a skill is in that demo dataset, not
 * in any real cohort.
 */
export function calculateProjectDifficulty(
  project: Project,
  studentPool: Student[]
): DifficultyBreakdown {
  const poolSize = Math.max(studentPool.length, 1);

  const readyCountFor = (skillName: string, requiredProficiency: number) =>
    studentPool.filter((student) =>
      student.skills.some(
        (sk) =>
          sk.skillName.toLowerCase() === skillName.toLowerCase() &&
          sk.proficiency >= requiredProficiency * 0.85
      )
    ).length;

  // 1. Skill Scarcity: weighted average of how uncommon each required skill (near target) is in the pool
  let weightedScarcity = 0;
  let totalWeight = 0;
  let scarcest: { skillName: string; readyCount: number; scarcity: number } | null = null;

  for (const req of project.requiredSkills) {
    totalWeight += req.weight;
    const readyCount = readyCountFor(req.skillName, req.requiredProficiency);

    const readyRatio = readyCount / poolSize;
    const skillScarcity = Math.min(100, Math.round((1 - readyRatio) * 105));
    weightedScarcity += req.weight * skillScarcity;
    if (!scarcest || skillScarcity > scarcest.scarcity) {
      scarcest = { skillName: req.skillName, readyCount, scarcity: skillScarcity };
    }
  }

  const scarcityScore =
    totalWeight > 0 ? Math.round(weightedScarcity / totalWeight) : 50;

  // 2. Technical Complexity: combines intrinsic project complexity & weighted required proficiency
  const avgRequiredProf =
    totalWeight > 0
      ? project.requiredSkills.reduce((acc, r) => acc + r.requiredProficiency * r.weight, 0) /
        totalWeight
      : 70;
  const complexityScore = Math.round(
    0.6 * project.baseTechnicalComplexity + 0.4 * avgRequiredProf
  );

  // 3. Dependency Complexity: breadth of skills + prerequisite depth in SKILL_RELATIONS
  const mappedDependencies = project.requiredSkills.filter(
    (r) => Boolean(SKILL_RELATIONS[r.skillName])
  ).length;
  const skillCount = project.requiredSkills.length;
  const dependencyScore = Math.min(
    100,
    Math.round(35 + skillCount * 6.5 + mappedDependencies * 6)
  );

  // 4. Team Feasibility: how difficult it is to cover all must-have skills with a 3-5 student team
  let uncoveredMustHaves = 0;
  let singlePointSkills = 0;
  const mustHaves = project.requiredSkills.filter((r) => r.criticality === 'Must-have');

  for (const req of project.requiredSkills) {
    const specialists = readyCountFor(req.skillName, req.requiredProficiency);
    if (specialists === 0 && req.criticality === 'Must-have') {
      uncoveredMustHaves += 1;
    } else if (specialists <= 2) {
      singlePointSkills += 1;
    }
  }

  const teamFeasibilityScore = Math.min(
    100,
    Math.round(
      32 +
        singlePointSkills * 11 +
        uncoveredMustHaves * 18 +
        (mustHaves.length >= 4 ? 10 : 0)
    )
  );

  const score =
    Math.round(
      (0.3 * scarcityScore +
        0.3 * complexityScore +
        0.2 * dependencyScore +
        0.2 * teamFeasibilityScore) *
        10
    ) / 10;

  const tier: DifficultyTier =
    score >= 70 ? 'High' : score >= 40 ? 'Medium' : 'Low';

  const summary =
    tier === 'High'
      ? 'High difficulty: required skills are scarce relative to the demo student pool and the work spans several dependent technical layers. Treat this as a demo estimate, not a measured workload.'
      : tier === 'Medium'
        ? 'Moderate difficulty: core skills are represented in the demo student pool, though one or two specialised capabilities benefit from balanced team pairing. Treat this as a demo estimate, not a measured workload.'
        : 'Accessible difficulty: required skills are widely available in the demo student pool with manageable dependency depth. Treat this as a demo estimate, not a measured workload.';

  return {
    score,
    tier,
    summary,
    factors: [
      {
        label: 'Skill Scarcity',
        score: scarcityScore,
        weight: 30,
        explanation:
          `How rare near-target proficiency (≥85% of each required level) is in the ${poolSize}-student demo pool — scarcity is relative to this demo dataset only, not a real cohort.` +
          (scarcest
            ? ` scarcest here is ${scarcest.skillName}: only ${scarcest.readyCount} of ${poolSize} demo students are near target.`
            : ''),
      },
      {
        label: 'Technical Complexity',
        score: complexityScore,
        weight: 30,
        explanation: `Intrinsic domain/architecture depth set for the project (${project.baseTechnicalComplexity}/100, 60% of this factor) blended with the weight-averaged target proficiency (${Math.round(avgRequiredProf)}/100, 40%).`,
      },
      {
        label: 'Dependency Complexity',
        score: dependencyScore,
        weight: 20,
        explanation: `${skillCount} distinct required skills, ${mappedDependencies} of which have mapped prerequisite/related skills — more breadth and layering means more integration points that can block each other.`,
      },
      {
        label: 'Team Feasibility',
        score: teamFeasibilityScore,
        weight: 20,
        explanation: `How hard it is to staff a ${project.teamSizeMin}–${project.teamSizeMax} person team from the demo pool: ${singlePointSkills} bottleneck skill${singlePointSkills === 1 ? '' : 's'} held near target by ≤2 demo students, ${uncoveredMustHaves} must-have${uncoveredMustHaves === 1 ? '' : 's'} with nobody near target, across ${mustHaves.length} must-have requirements. Higher means harder to staff.`,
      },
    ],
  };
}
