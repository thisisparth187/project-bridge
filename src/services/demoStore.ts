import {
  INITIAL_ACTIVITY,
  INITIAL_APPLICATIONS,
  INITIAL_COMPANIES,
  INITIAL_FACULTY,
  INITIAL_INDUSTRY_INVITATIONS,
  INITIAL_INDUSTRY_MENTORS,
  INITIAL_MENTORSHIP_REQUESTS,
  INITIAL_MILESTONES,
  INITIAL_PROJECTS,
  INITIAL_STUDENTS,
  INITIAL_TEAMS,
} from '../data/demoData';
import type {
  ActivityItem,
  Application,
  Company,
  DemoRole,
  Faculty,
  IndustryInvitation,
  IndustryMentor,
  MentorshipRequest,
  Milestone,
  Project,
  Student,
  Team,
} from '../types/domain';

/**
 * Version stays at v1 deliberately: loadDemoState migrates older saved
 * states in place by merging them over fresh defaults, so a state saved
 * before industryInvitations / activeIndustryMentorId / the Withdrawn
 * status existed loads without crashing and keeps the user's demo data.
 * Bumping the key would silently discard that saved state instead.
 */
export const DEMO_STORAGE_KEY = 'bridgelab_demo_state_v1';

export interface DemoStoreState {
  version: 1;
  currentRole: DemoRole | null;
  activeStudentId: string;
  activeCompanyId: string;
  activeFacultyId: string;
  activeIndustryMentorId: string;
  students: Student[];
  companies: Company[];
  projects: Project[];
  faculty: Faculty[];
  industryMentors: IndustryMentor[];
  applications: Application[];
  teams: Team[];
  milestones: Milestone[];
  mentorshipRequests: MentorshipRequest[];
  industryInvitations: IndustryInvitation[];
  activityFeed: ActivityItem[];
}

export function createInitialDemoState(): DemoStoreState {
  return {
    version: 1,
    currentRole: null,
    activeStudentId: INITIAL_STUDENTS[0].id,
    activeCompanyId: INITIAL_COMPANIES[0].id,
    activeFacultyId: INITIAL_FACULTY[0].id,
    activeIndustryMentorId: INITIAL_INDUSTRY_MENTORS[0].id,
    students: structuredClone(INITIAL_STUDENTS),
    companies: structuredClone(INITIAL_COMPANIES),
    projects: structuredClone(INITIAL_PROJECTS),
    faculty: structuredClone(INITIAL_FACULTY),
    industryMentors: structuredClone(INITIAL_INDUSTRY_MENTORS),
    applications: structuredClone(INITIAL_APPLICATIONS),
    teams: structuredClone(INITIAL_TEAMS),
    milestones: structuredClone(INITIAL_MILESTONES),
    mentorshipRequests: structuredClone(INITIAL_MENTORSHIP_REQUESTS),
    industryInvitations: structuredClone(INITIAL_INDUSTRY_INVITATIONS),
    activityFeed: structuredClone(INITIAL_ACTIVITY),
  };
}

const ARRAY_KEYS = [
  'students',
  'companies',
  'projects',
  'faculty',
  'industryMentors',
  'applications',
  'teams',
  'milestones',
  'mentorshipRequests',
  'industryInvitations',
  'activityFeed',
] as const;

export function loadDemoState(): DemoStoreState {
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return createInitialDemoState();
    const parsed = JSON.parse(raw) as Partial<DemoStoreState>;
    if (parsed.version !== 1 || !Array.isArray(parsed.projects) || !Array.isArray(parsed.students)) {
      return createInitialDemoState();
    }

    const defaults = createInitialDemoState();
    const merged: DemoStoreState = { ...defaults, ...parsed };

    // Migration: any slice missing/corrupt in an older save falls back to
    // its seed default rather than propagating undefined into the UI.
    for (const key of ARRAY_KEYS) {
      if (!Array.isArray(merged[key])) {
        (merged as unknown as Record<string, unknown>)[key] = defaults[key];
      }
    }

    // Active ids must resolve to a real record; repair stale/missing ones.
    if (!merged.students.some((s) => s.id === merged.activeStudentId)) {
      merged.activeStudentId = merged.students[0]?.id ?? defaults.activeStudentId;
    }
    if (!merged.companies.some((c) => c.id === merged.activeCompanyId)) {
      merged.activeCompanyId = merged.companies[0]?.id ?? defaults.activeCompanyId;
    }
    if (!merged.faculty.some((f) => f.id === merged.activeFacultyId)) {
      merged.activeFacultyId = merged.faculty[0]?.id ?? defaults.activeFacultyId;
    }
    if (!merged.industryMentors.some((m) => m.id === merged.activeIndustryMentorId)) {
      merged.activeIndustryMentorId =
        merged.industryMentors[0]?.id ?? defaults.activeIndustryMentorId;
    }

    // Faculty mentorship seeds saved before `direction` existed are requests.
    merged.mentorshipRequests = merged.mentorshipRequests.map((mr) => ({
      direction: 'request' as const,
      ...mr,
    }));
    // Industry invitations always carry their direction.
    merged.industryInvitations = merged.industryInvitations.map((inv) => ({
      ...inv,
      direction: 'invitation' as const,
    }));

    return merged;
  } catch {
    return createInitialDemoState();
  }
}

export function saveDemoState(state: DemoStoreState): void {
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in constrained environments
  }
}

export function clearDemoState(): DemoStoreState {
  try {
    window.localStorage.removeItem(DEMO_STORAGE_KEY);
  } catch {
    // Ignore
  }
  return createInitialDemoState();
}
