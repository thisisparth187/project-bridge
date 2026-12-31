import { describe, expect, it } from 'vitest';
import { createInitialDemoState } from '../services/demoStore';
import { canTransitionApplication } from './applicationTransitions';
import { calculateProjectDifficulty } from './projectDifficulty';
import {
  matchFacultyToProject,
  matchIndustryMentorsToProject,
  mentorAvailabilityState,
} from './mentorMatching';
import { extractSkillsFromDescription, normalizeSkillWeights, textMatchesKeyword } from './skillExtraction';
import { evaluateStudentProjectCompatibility } from './skillMatching';
import { computeTeamCoverage, suggestTeamForProject } from './teamMatching';

const state = createInitialDemoState();
const project = state.projects[0];

describe('application transitions', () => {
  it('allows the lifecycle and blocks terminal/invalid moves', () => {
    expect(canTransitionApplication('Submitted', 'Shortlisted')).toBe(true);
    expect(canTransitionApplication('Submitted', 'Withdrawn')).toBe(true);
    expect(canTransitionApplication('Shortlisted', 'Selected')).toBe(true);
    expect(canTransitionApplication('Submitted', 'Selected')).toBe(false);
    expect(canTransitionApplication('Selected', 'Rejected')).toBe(false);
    expect(canTransitionApplication('Rejected', 'Submitted')).toBe(false);
    expect(canTransitionApplication('Withdrawn', 'Shortlisted')).toBe(false);
  });
});

describe('skill matching', () => {
  it('contributions sum to the compatibility score for every seed pair', () => {
    for (const student of state.students) {
      for (const p of state.projects) {
        const result = evaluateStudentProjectCompatibility(student, p);
        const sum = result.skillGaps.reduce(
          (acc, gap) => acc + (gap as { contributionPoints?: number }).contributionPoints!,
          0
        );
        expect(Math.abs(sum - result.compatibilityScore)).toBeLessThan(0.2);
        expect(result.compatibilityScore).toBeGreaterThanOrEqual(0);
        expect(result.compatibilityScore).toBeLessThanOrEqual(100);
      }
    }
  });

  it('classifies every required skill exactly once', () => {
    const result = evaluateStudentProjectCompatibility(state.students[0], project);
    expect(result.skillGaps).toHaveLength(project.requiredSkills.length);
    const counted = Object.values(result.counts).reduce((a, b) => a + b, 0);
    expect(counted).toBe(project.requiredSkills.length);
  });
});

describe('difficulty', () => {
  it('exposes four factors and a bounded score', () => {
    const difficulty = calculateProjectDifficulty(project, state.students);
    expect(difficulty.factors).toHaveLength(4);
    expect(difficulty.score).toBeGreaterThanOrEqual(0);
    expect(difficulty.score).toBeLessThanOrEqual(100);
    expect(difficulty.factors[0].explanation.toLowerCase()).toContain('demo');
  });
});

describe('mentor matching', () => {
  it('ranks available faculty above unavailable regardless of score', () => {
    const matches = matchFacultyToProject(state.faculty, project);
    const firstUnavailable = matches.findIndex((m) => !m.isCurrentlyAvailable);
    if (firstUnavailable >= 0) {
      expect(matches.slice(firstUnavailable).every((m) => !m.isCurrentlyAvailable)).toBe(true);
    }
  });

  it('explains same-company bonus for industry mentors when applied', () => {
    const matches = matchIndustryMentorsToProject(state.industryMentors, state.companies, project);
    for (const match of matches) {
      if (match.sameCompanyBonus > 0) {
        expect(match.explanation.toLowerCase()).toContain('same');
      }
      expect(match.compatibilityScore).toBeLessThanOrEqual(100);
    }
  });

  it('classifies availability strings', () => {
    expect(mentorAvailabilityState('Available (2 teams)')).toBe('available');
    expect(mentorAvailabilityState('Limited (1 slot)')).toBe('limited');
    expect(mentorAvailabilityState('At Capacity')).toBe('unavailable');
  });
});

describe('team formation constraints', () => {
  it('respects min/max, dedupes pool and members', () => {
    const pool = [...state.students, state.students[0], state.students[0]];
    const team = suggestTeamForProject(project, pool);
    expect(team.members.length).toBeLessThanOrEqual(project.teamSizeMax);
    expect(team.members.length).toBeGreaterThanOrEqual(
      Math.min(project.teamSizeMin, state.students.length)
    );
    const ids = team.members.map((m) => m.student.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('handles a tiny pool without exceeding it', () => {
    const team = suggestTeamForProject(project, state.students.slice(0, 1));
    expect(team.members.length).toBeLessThanOrEqual(1);
  });

  it('coverage percent is bounded and consistent', () => {
    const team = suggestTeamForProject(project, state.students);
    const coverage = computeTeamCoverage(project, team.members.map((m) => m.student));
    expect(coverage.overallCoveragePercent).toBeGreaterThanOrEqual(0);
    expect(coverage.overallCoveragePercent).toBeLessThanOrEqual(100);
  });
});

describe('skill extraction', () => {
  it('uses word boundaries', () => {
    expect(textMatchesKeyword('building ui screens', 'ui')).toBe(true);
    expect(textMatchesKeyword('building screens', 'ui')).toBe(false);
    expect(textMatchesKeyword('html and css', 'ml')).toBe(false);
  });

  it('weights sum to exactly 100', () => {
    expect(normalizeSkillWeights([1, 1, 1]).reduce((a, b) => a + b, 0)).toBe(100);
    const extracted = extractSkillsFromDescription(
      'We need Python, machine learning, computer vision with OpenCV and React dashboards.'
    );
    expect(extracted.length).toBeGreaterThan(0);
    expect(extracted.reduce((acc, s) => acc + s.weight, 0)).toBe(100);
    const names = extracted.map((s) => s.skillName);
    expect(new Set(names).size).toBe(names.length);
  });

  it('returns nothing for empty text', () => {
    expect(extractSkillsFromDescription('   ')).toEqual([]);
  });
});
