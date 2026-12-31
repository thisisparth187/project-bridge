import { SKILL_RELATIONS } from '../data/demoSkills';
import type {
  Project,
  SkillClassification,
  SkillCompatibilityResult,
  SkillGapItem,
  Student,
} from '../types/domain';

/** Flat demo credit for a mapped related skill (not scaled by its proficiency). */
export const PARTIAL_CREDIT_RATE = 0.3;
const PARTIAL_SATISFACTION = PARTIAL_CREDIT_RATE;
const MIN_SUPPORTING_PROFICIENCY = 50;

/**
 * A skill-gap row plus its arithmetic contribution to the compatibility
 * score, so presentation layers never have to re-derive (or mis-state) it.
 * `contributionPoints` is this skill's share of the final 0–100 score:
 * 100 × weight × satisfaction / totalWeight. `maxContributionPoints` is
 * what the skill would contribute at full satisfaction.
 */
export interface SkillContributionItem extends SkillGapItem {
  contributionPoints: number;
  maxContributionPoints: number;
  /** True when this skill is Missing and flagged critical (must-have or weight ≥ 15%). */
  isCriticalMissing: boolean;
}

export interface DetailedSkillCompatibilityResult
  extends Omit<SkillCompatibilityResult, 'skillGaps'> {
  skillGaps: SkillContributionItem[];
  /** Sum of requirement weights (normally 100; contributions normalise by this). */
  totalWeight: number;
  /** Plain-language statement of the formula and its demo/self-reported basis. */
  formulaExplanation: string;
}

/** Contribution of one gap row to the 0–100 score, from its existing fields. */
export function skillContributionPoints(
  gap: Pick<SkillGapItem, 'weight' | 'satisfaction'>,
  totalWeight: number
): number {
  if (totalWeight <= 0) return 0;
  return Math.round(((100 * gap.weight * gap.satisfaction) / totalWeight) * 10) / 10;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Deterministic weighted skill-gap & compatibility analysis.
 * Illustrative prototype formula (preserved exactly):
 * Compatibility = 100 * sum(weight * satisfaction) / sum(weights)
 * where satisfaction is 1 for a direct match, proficiency/required for a
 * proficiency gap, a flat 0.30 for a mapped related skill at ≥50, else 0.
 * This is a demo estimate from self-reported skills, not a validated
 * prediction of project success.
 */
export function evaluateStudentProjectCompatibility(
  student: Student,
  project: Project
): DetailedSkillCompatibilityResult {
  const studentSkillMap = new Map<string, number>();
  for (const s of student.skills) {
    studentSkillMap.set(s.skillName.toLowerCase(), s.proficiency);
  }

  const counts: Record<SkillClassification, number> = {
    'Direct Match': 0,
    'Proficiency Gap': 0,
    'Partially Available': 0,
    Missing: 0,
  };

  let weightedSum = 0;
  let totalWeight = 0;
  const criticalMissingSkills: string[] = [];

  const baseGaps: SkillGapItem[] = project.requiredSkills.map((req) => {
    const exactProf = studentSkillMap.get(req.skillName.toLowerCase()) ?? null;
    totalWeight += req.weight;

    if (exactProf !== null && exactProf >= req.requiredProficiency) {
      counts['Direct Match'] += 1;
      weightedSum += req.weight * 1.0;
      return {
        skillName: req.skillName,
        requiredProficiency: req.requiredProficiency,
        studentProficiency: exactProf,
        weight: req.weight,
        criticality: req.criticality,
        classification: 'Direct Match',
        satisfaction: 1.0,
        explanation: `Direct match: self-reported ${exactProf}/100 meets the ${req.requiredProficiency}/100 target, so this skill earns its full ${req.weight}% weight (satisfaction 100%).`,
      };
    }

    if (exactProf !== null && exactProf > 0) {
      const ratio = exactProf / req.requiredProficiency;
      counts['Proficiency Gap'] += 1;
      weightedSum += req.weight * ratio;
      return {
        skillName: req.skillName,
        requiredProficiency: req.requiredProficiency,
        studentProficiency: exactProf,
        weight: req.weight,
        criticality: req.criticality,
        classification: 'Proficiency Gap',
        satisfaction: ratio,
        explanation: `Proficiency gap: self-reported ${exactProf}/100 is ${req.requiredProficiency - exactProf} points below the ${req.requiredProficiency}/100 target, so it earns ${Math.round(ratio * 100)}% of its ${req.weight}% weight (${exactProf} ÷ ${req.requiredProficiency}).`,
      };
    }

    // Check explicit relationship mapping for conservative partial credit
    const relation = SKILL_RELATIONS[req.skillName];
    if (relation) {
      const supporting = relation.related.find((relName) => {
        const p = studentSkillMap.get(relName.toLowerCase());
        return p !== undefined && p >= MIN_SUPPORTING_PROFICIENCY;
      });
      if (supporting) {
        const supProf = studentSkillMap.get(supporting.toLowerCase()) ?? 0;
        counts['Partially Available'] += 1;
        weightedSum += req.weight * PARTIAL_SATISFACTION;
        return {
          skillName: req.skillName,
          requiredProficiency: req.requiredProficiency,
          studentProficiency: null,
          weight: req.weight,
          criticality: req.criticality,
          classification: 'Partially Available',
          satisfaction: PARTIAL_SATISFACTION,
          supportingSkillUsed: supporting,
          explanation: `Partial credit: no direct ${req.skillName} listed, but related skill ${supporting} (${supProf}/100, at or above the ${MIN_SUPPORTING_PROFICIENCY}/100 threshold) is mapped as foundational evidence. ${relation.rationale} The demo gives a flat ${Math.round(PARTIAL_CREDIT_RATE * 100)}% of this skill's ${req.weight}% weight for that — the credit does not scale with the related skill's proficiency.`,
        };
      }
    }

    counts.Missing += 1;
    const isCritical = req.criticality === 'Must-have' || req.weight >= 15;
    if (isCritical) {
      criticalMissingSkills.push(req.skillName);
    }

    return {
      skillName: req.skillName,
      requiredProficiency: req.requiredProficiency,
      studentProficiency: null,
      weight: req.weight,
      criticality: req.criticality,
      classification: 'Missing',
      satisfaction: 0,
      explanation: isCritical
        ? `Missing and critical: no direct or mapped supporting evidence for ${req.skillName} in the profile, and it is ${req.criticality === 'Must-have' ? 'a must-have' : `weighted at ${req.weight}% (≥15%)`}, so it earns 0 of its ${req.weight}% weight and is flagged for team pairing or upskilling.`
        : `Missing: no direct or mapped supporting evidence for ${req.skillName} in the profile, so it earns 0 of its ${req.weight}% weight.`,
    };
  });

  const skillGaps: SkillContributionItem[] = baseGaps.map((gap) => ({
    ...gap,
    contributionPoints: skillContributionPoints(gap, totalWeight),
    maxContributionPoints:
      totalWeight > 0 ? round1((100 * gap.weight) / totalWeight) : 0,
    isCriticalMissing: criticalMissingSkills.includes(gap.skillName),
  }));

  const compatibilityScore =
    totalWeight > 0 ? Math.round((100 * (weightedSum / totalWeight)) * 10) / 10 : 0;

  const { recommendedRole, roleRationale } = deriveRecommendedRole(student, project, baseGaps);
  const improvementActions = deriveImprovementActions(baseGaps);

  return {
    compatibilityScore,
    skillGaps,
    counts,
    criticalMissingSkills,
    recommendedRole,
    roleRationale,
    improvementActions,
    totalWeight,
    formulaExplanation:
      `Demo estimate from self-reported skills: 100 × Σ(weight × satisfaction) ÷ Σ(weights)` +
      (totalWeight !== 100
        ? ` (weights here sum to ${totalWeight}%, so contributions are normalised by that)`
        : '') +
      `. Satisfaction is 100% for a direct match, proficiency ÷ target for a gap, a flat ${Math.round(PARTIAL_CREDIT_RATE * 100)}% when a mapped related skill is at ${MIN_SUPPORTING_PROFICIENCY}+, and 0 when missing. Each row below shows the points it actually contributed.`,
  };
}

function deriveRecommendedRole(
  student: Student,
  project: Project,
  gaps: SkillGapItem[]
): { recommendedRole: string; roleRationale: string } {
  const directOrGap = gaps.filter(
    (g) => g.classification === 'Direct Match' || g.classification === 'Proficiency Gap'
  );
  const topNames = [...directOrGap]
    .sort((a, b) => (b.studentProficiency ?? 0) - (a.studentProficiency ?? 0))
    .slice(0, 2)
    .map((g) => g.skillName);
  const topLabel = topNames.length > 0 ? topNames.join(' and ') : 'their listed skills';

  const hasSkill = (name: string) =>
    student.skills.some(
      (s) => s.skillName.toLowerCase() === name.toLowerCase() && s.proficiency >= 70
    );

  if (hasSkill('Computer Vision') || hasSkill('OpenCV')) {
    return {
      recommendedRole: 'Computer Vision Contributor',
      roleRationale: `Recommended because self-reported Computer Vision/OpenCV proficiency is 70+, with ${topLabel} the strongest project-relevant skills — that maps onto the image-pipeline deliverables of this project.`,
    };
  }
  if (hasSkill('Deep Learning') && hasSkill('Python')) {
    return {
      recommendedRole: 'Applied Deep Learning Engineer',
      roleRationale: `Recommended because both Deep Learning and Python are self-reported at 70+, positioning ${student.name.split(' ')[0]} to lead model training work on this project.`,
    };
  }
  if (hasSkill('Python') && (hasSkill('SQL') || hasSkill('Data Analysis'))) {
    return {
      recommendedRole: 'Python / Data Processing Contributor',
      roleRationale: `Recommended because Python plus SQL/Data Analysis are self-reported at 70+ (strongest here: ${topLabel}), which fits dataset curation, preprocessing, and evaluation pipelines.`,
    };
  }
  if (hasSkill('React') || hasSkill('Accessibility UX') || hasSkill('FastAPI')) {
    return {
      recommendedRole: 'Full-Stack & Product Integration Lead',
      roleRationale: `Recommended because application-engineering skills (React, Accessibility UX, or FastAPI at 70+; strongest here: ${topLabel}) fit dashboarding, API integration, and user workflows.`,
    };
  }
  if (hasSkill('IoT Telemetry') || hasSkill('Embedded C')) {
    return {
      recommendedRole: 'Edge & Telemetry Systems Contributor',
      roleRationale: `Recommended because IoT Telemetry/Embedded C proficiency is 70+, aligning with sensor data capture and edge integration for ${project.domain}.`,
    };
  }

  return {
    recommendedRole:
      topNames.length > 0
        ? `${topNames[0]} & Research Support`
        : 'Exploratory Technical Contributor',
    roleRationale:
      topNames.length > 0
        ? `No single specialism reaches the 70+ threshold used for the named roles, so the recommendation follows the strongest project-relevant skills (${topLabel}): support those tasks while pairing with domain specialists.`
        : 'No project-relevant skill reaches the thresholds used for a named role, so the recommendation is to pair with a complementary team covering the core domain skills.',
  };
}

function deriveImprovementActions(gaps: SkillGapItem[]): string[] {
  const actions: string[] = [];

  const missing = gaps
    .filter((g) => g.classification === 'Missing')
    .sort((a, b) => b.weight - a.weight);

  for (const m of missing.slice(0, 2)) {
    actions.push(
      `Build foundational ${m.skillName} experience (target ${m.requiredProficiency}/100, ${m.weight}% project weight).`
    );
  }

  const partial = gaps.filter((g) => g.classification === 'Partially Available');
  for (const p of partial.slice(0, 1)) {
    actions.push(
      `Bridge ${p.supportingSkillUsed} into applied ${p.skillName} workflows to move from flat ${Math.round(PARTIAL_CREDIT_RATE * 100)}% partial credit to full weight (${p.weight}%).`
    );
  }

  const profGap = gaps
    .filter((g) => g.classification === 'Proficiency Gap')
    .sort((a, b) => b.weight - a.weight);
  for (const pg of profGap.slice(0, 1)) {
    actions.push(
      `Raise ${pg.skillName} from ${pg.studentProficiency} to ${pg.requiredProficiency}+ through an applied mini-project.`
    );
  }

  if (actions.length === 0) {
    actions.push('All required project skills meet or exceed benchmark thresholds.');
  }

  return actions;
}
