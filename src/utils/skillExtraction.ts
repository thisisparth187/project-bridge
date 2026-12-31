import { SKILL_EXTRACTION_RULES } from '../data/demoSkills';
import type { ProjectSkillRequirement } from '../types/domain';

export interface ExtractedSkillSuggestion extends ProjectSkillRequirement {
  matchedKeywords: string[];
}

/** Plain-language note presentation can show next to extracted suggestions. */
export const SKILL_EXTRACTION_EXPLANATION =
  'Rule-based demo extraction: a skill is suggested only when one of its keywords appears as a whole word or phrase in the text (so "ml" does not match inside other words). Weights are the rule defaults rescaled to sum to exactly 100 — review and edit them before publishing.';

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Whole-word/phrase keyword test. Boundaries are "not a letter or digit"
 * lookarounds rather than \b, so keywords containing symbols (e.g. "c++")
 * still behave, and substrings inside longer words never match
 * ("ui" does not match "build", "ml" does not match "html").
 * Hyphens/underscores are treated as spaces, so "machine-learning"
 * matches the "machine learning" keyword.
 */
export function textMatchesKeyword(text: string, keyword: string): boolean {
  const normalisedText = text.toLowerCase().replace(/[-_]+/g, ' ');
  const normalisedKeyword = keyword.toLowerCase().replace(/[-_]+/g, ' ').trim();
  if (!normalisedKeyword) return false;
  const pattern = new RegExp(
    `(?<![a-z0-9])${escapeRegExp(normalisedKeyword)}(?![a-z0-9])`
  );
  return pattern.test(normalisedText);
}

/**
 * Rescale weights proportionally so they sum to exactly 100 (largest
 * remainder method, deterministic: remainder ties keep input order).
 * Every entry keeps at least 1 when there are at most 100 entries.
 */
export function normalizeSkillWeights(weights: number[]): number[] {
  if (weights.length === 0) return [];
  const rawTotal = weights.reduce((acc, w) => acc + Math.max(0, w), 0);
  if (rawTotal <= 0) {
    const base = Math.floor(100 / weights.length);
    const result = weights.map(() => base);
    for (let i = 0; i < 100 - base * weights.length; i += 1) result[i] += 1;
    return result;
  }

  const exact = weights.map((w) => (Math.max(0, w) / rawTotal) * 100);
  const result = exact.map((value) => Math.floor(value));
  let remaining = 100 - result.reduce((acc, w) => acc + w, 0);

  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);

  for (const { index } of byRemainder) {
    if (remaining <= 0) break;
    result[index] += 1;
    remaining -= 1;
  }

  // Guarantee a visible minimum of 1 by borrowing from the largest weight.
  if (weights.length <= 100) {
    for (let i = 0; i < result.length; i += 1) {
      if (result[i] < 1) {
        const donor = result.indexOf(Math.max(...result));
        if (donor !== i && result[donor] > 1) {
          result[donor] -= 1;
          result[i] = 1;
        }
      }
    }
  }

  return result;
}

/**
 * Transparent demo rule-based skill extraction using local keyword matching.
 * Returns normalized weights summing to exactly 100 so they drop directly
 * into ProjectSkillRequirement[].
 */
export function extractSkillsFromDescription(
  description: string
): ExtractedSkillSuggestion[] {
  if (!description.trim()) return [];

  const matched: ExtractedSkillSuggestion[] = [];
  const seenSkills = new Set<string>();

  for (const rule of SKILL_EXTRACTION_RULES) {
    const hits = rule.keywords.filter((kw) => textMatchesKeyword(description, kw));
    if (hits.length === 0) continue;
    if (seenSkills.has(rule.skillName)) {
      // Merge keywords if a skill ever appears in more than one rule.
      const existing = matched.find((m) => m.skillName === rule.skillName);
      if (existing) {
        existing.matchedKeywords = [...new Set([...existing.matchedKeywords, ...hits])];
      }
      continue;
    }
    seenSkills.add(rule.skillName);
    matched.push({
      skillName: rule.skillName,
      requiredProficiency: rule.defaultProficiency,
      weight: rule.defaultWeight,
      criticality: rule.defaultCriticality,
      matchedKeywords: hits,
    });
  }

  if (matched.length === 0) return [];

  const normalised = normalizeSkillWeights(matched.map((item) => item.weight));
  return matched.map((item, idx) => ({ ...item, weight: normalised[idx] }));
}
