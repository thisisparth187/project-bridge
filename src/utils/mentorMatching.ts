import { SKILL_RELATIONS } from '../data/demoSkills';
import type {
  Company,
  Faculty,
  IndustryMentor,
  MentorMatchResult,
  Project,
} from '../types/domain';

export type MentorAvailabilityState = 'available' | 'limited' | 'unavailable';

/**
 * Mentor match plus the explanation detail presentation needs: which skills
 * matched directly vs via a related skill, whether the mentor can actually
 * be approached now, and whether the same-company bonus was applied.
 */
export interface DetailedMentorMatchResult extends MentorMatchResult {
  /** Required skills covered only through a mapped related expertise. */
  relatedSkills: { requiredSkill: string; viaSkill: string }[];
  availabilityState: MentorAvailabilityState;
  /** False for at-capacity/unavailable mentors — shown for reference, ranked last. */
  isCurrentlyAvailable: boolean;
  /** Points added for being from the sponsoring company (0 when not applied). */
  sameCompanyBonus: number;
  /** Expertise-overlap score before any same-company bonus. */
  baseScore: number;
}

/** Same-company (sponsor) bonus points, preserved from the original formula. */
export const SAME_COMPANY_BONUS = 10;

export function mentorAvailabilityState(availability: string): MentorAvailabilityState {
  const text = availability.toLowerCase();
  if (
    text.includes('at capacity') ||
    text.includes('unavailable') ||
    text.includes('no availability') ||
    text.includes('not available') ||
    /^0\s*(hrs?|hours?)\b/.test(text.trim())
  ) {
    return 'unavailable';
  }
  if (text.includes('limited') || text.includes('1 slot') || text.includes('waitlist')) {
    return 'limited';
  }
  return 'available';
}

function computeExpertiseOverlap(
  expertise: { skillName: string; proficiency: number }[],
  project: Project
): {
  score: number;
  matchedSkills: string[];
  relatedSkills: { requiredSkill: string; viaSkill: string }[];
} {
  let weighted = 0;
  let totalWeight = 0;
  const matchedSkills: string[] = [];
  const relatedSkills: { requiredSkill: string; viaSkill: string }[] = [];
  const expMap = new Map(expertise.map((e) => [e.skillName.toLowerCase(), e.proficiency]));

  for (const req of project.requiredSkills) {
    totalWeight += req.weight;
    const direct = expMap.get(req.skillName.toLowerCase());
    if (direct !== undefined) {
      const sat = Math.min(1, direct / Math.max(req.requiredProficiency, 60));
      weighted += req.weight * sat;
      matchedSkills.push(req.skillName);
      continue;
    }

    const rel = SKILL_RELATIONS[req.skillName];
    const via = rel?.related.find((r) => (expMap.get(r.toLowerCase()) ?? 0) >= 60);
    if (rel && via) {
      weighted += req.weight * 0.4;
      relatedSkills.push({ requiredSkill: req.skillName, viaSkill: via });
    }
  }

  const score = totalWeight > 0 ? Math.round((weighted / totalWeight) * 100) : 0;
  return { score, matchedSkills, relatedSkills };
}

function describeOverlap(
  matchedSkills: string[],
  relatedSkills: { requiredSkill: string; viaSkill: string }[]
): string {
  const parts: string[] = [];
  if (matchedSkills.length > 0) {
    parts.push(`direct expertise in ${matchedSkills.join(', ')}`);
  }
  if (relatedSkills.length > 0) {
    parts.push(
      `related expertise covering ${relatedSkills
        .map((r) => `${r.requiredSkill} via ${r.viaSkill}`)
        .join(', ')} (counted at reduced weight)`
    );
  }
  return parts.join('; ');
}

function availabilityNote(state: MentorAvailabilityState, availability: string): string {
  if (state === 'unavailable') {
    return ` Not currently available (${availability}) — listed for reference below available mentors, so do not plan around them until capacity opens.`;
  }
  if (state === 'limited') {
    return ` Limited availability (${availability}) — approach early.`;
  }
  return ` Availability: ${availability}.`;
}

/**
 * Actionable mentors first: available/limited mentors always rank above
 * unavailable ones regardless of score; within a group, score decides,
 * then name/id for a stable deterministic order.
 */
function sortMentorMatches(matches: DetailedMentorMatchResult[]): DetailedMentorMatchResult[] {
  return [...matches].sort((a, b) => {
    if (a.isCurrentlyAvailable !== b.isCurrentlyAvailable) {
      return a.isCurrentlyAvailable ? -1 : 1;
    }
    if (b.compatibilityScore !== a.compatibilityScore) {
      return b.compatibilityScore - a.compatibilityScore;
    }
    return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
  });
}

export function matchFacultyToProject(
  facultyList: Faculty[],
  project: Project
): DetailedMentorMatchResult[] {
  return sortMentorMatches(
    facultyList.map((fac) => {
      const { score, matchedSkills, relatedSkills } = computeExpertiseOverlap(
        fac.expertise,
        project
      );
      const state = mentorAvailabilityState(fac.availability);
      const overlap = describeOverlap(matchedSkills, relatedSkills);
      return {
        id: fac.id,
        kind: 'Faculty' as const,
        name: fac.name,
        subtitle: `${fac.department} · ${fac.institution}`,
        availability: fac.availability,
        experienceYears: fac.experienceYears,
        compatibilityScore: score,
        matchedSkills,
        relatedSkills,
        availabilityState: state,
        isCurrentlyAvailable: state !== 'unavailable',
        sameCompanyBonus: 0,
        baseScore: score,
        explanation:
          (overlap
            ? `Expertise overlap: ${overlap} (${fac.experienceYears} yrs experience).`
            : `No direct or related expertise overlap with the required skills; adjacent research background in ${fac.researchInterests[0] ?? fac.department} (${fac.experienceYears} yrs experience).`) +
          availabilityNote(state, fac.availability),
      };
    })
  );
}

export function matchIndustryMentorsToProject(
  mentors: IndustryMentor[],
  companies: Company[],
  project: Project
): DetailedMentorMatchResult[] {
  const companyMap = new Map(companies.map((c) => [c.id, c.name]));

  return sortMentorMatches(
    mentors.map((m) => {
      const { score, matchedSkills, relatedSkills } = computeExpertiseOverlap(
        m.expertise,
        project
      );
      const companyName = companyMap.get(m.companyId) ?? 'Partner Company';
      const sameCompany = m.companyId === project.companyId;
      const sameCompanyBonus = sameCompany ? SAME_COMPANY_BONUS : 0;
      const finalScore = Math.min(100, score + sameCompanyBonus);
      const state = mentorAvailabilityState(m.availability);
      const overlap = describeOverlap(matchedSkills, relatedSkills);

      const bonusNote = sameCompany
        ? ` Includes a +${SAME_COMPANY_BONUS} same-company bonus because they work at the sponsoring company (${companyName}): expertise overlap ${score}% + ${SAME_COMPANY_BONUS} = ${finalScore}%${score + sameCompanyBonus > 100 ? ' (capped at 100)' : ''}.`
        : '';

      return {
        id: m.id,
        kind: 'Industry Mentor' as const,
        name: m.name,
        subtitle: `${m.title} · ${companyName}`,
        availability: m.availability,
        experienceYears: m.experienceYears,
        compatibilityScore: finalScore,
        matchedSkills,
        relatedSkills,
        availabilityState: state,
        isCurrentlyAvailable: state !== 'unavailable',
        sameCompanyBonus,
        baseScore: score,
        explanation:
          (sameCompany
            ? `Sponsor-company mentor${overlap ? ` with ${overlap}` : ' for domain delivery'} (${m.experienceYears} yrs experience).`
            : `Cross-industry practitioner${overlap ? ` covering ${overlap}` : ' with no direct or related overlap with the required skills'} (${m.experienceYears} yrs experience).`) +
          bonusNote +
          availabilityNote(state, m.availability),
      };
    })
  );
}
