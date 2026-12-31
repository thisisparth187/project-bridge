import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDemo } from '../../context/DemoContext';
import type { IndustryMentor, MentorshipStatus } from '../../types/domain';

/**
 * Adapter for the Industry Mentor workspace.
 *
 * Contract (workstream A): DemoRole includes 'industry'; context value exposes
 * activeIndustryMentor, setActiveIndustryMentorId, industryInvitations and
 * respondToIndustryInvitation; state carries activeIndustryMentorId.
 *
 * Every contract item is read defensively: if a piece has not landed yet we
 * fall back to the seed industryMentors / state slices, and invitation
 * decisions are kept in a small localStorage overlay so Accept/Decline still
 * work and persist in this browser. Once the context functions exist they
 * take over and the overlay is ignored.
 */

export interface IndustryInvitationRecord {
  id: string;
  projectId: string;
  industryMentorId: string;
  status: MentorshipStatus;
  requestedAt: string;
  note: string;
  direction: 'invitation';
}

interface IndustryContextExtras {
  activeIndustryMentor?: IndustryMentor;
  setActiveIndustryMentorId?: (id: string) => void;
  industryInvitations?: IndustryInvitationRecord[];
  respondToIndustryInvitation?: (id: string, status: MentorshipStatus) => boolean | void;
  updateIndustryMentorProfile?: (id: string, patch: Partial<IndustryMentor>) => void;
  updateIndustryProfile?: (id: string, patch: Partial<IndustryMentor>) => void;
}

export interface IndustryDemoProfile {
  mentorId: string;
  name?: string;
  title?: string;
  organization?: string;
  availability?: string;
  experienceYears?: number;
  expertiseNames?: string[];
}

interface IndustryOverlay {
  decisions: Record<string, MentorshipStatus>;
  activeMentorId?: string;
  profile?: IndustryDemoProfile;
}

const OVERLAY_KEY = 'projectbridge_industry_demo_overlay_v1';
const OVERLAY_EVENT = 'projectbridge:industry-overlay';

function readOverlay(): IndustryOverlay {
  try {
    const raw = window.localStorage.getItem(OVERLAY_KEY);
    if (!raw) return { decisions: {} };
    const parsed = JSON.parse(raw) as Partial<IndustryOverlay>;
    return {
      decisions: parsed.decisions ?? {},
      activeMentorId: parsed.activeMentorId,
      profile: parsed.profile,
    };
  } catch {
    return { decisions: {} };
  }
}

function writeOverlay(next: IndustryOverlay) {
  try {
    window.localStorage.setItem(OVERLAY_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable (private mode etc.) — demo still works in-memory
    // for the current page via the event payload below.
  }
  window.dispatchEvent(new CustomEvent<IndustryOverlay>(OVERLAY_EVENT, { detail: next }));
}

/** True once workstream A's context value items are present. */
export function industryContextReady(demo: unknown): boolean {
  if (!demo || typeof demo !== 'object') return false;
  const extras = demo as IndustryContextExtras;
  return (
    typeof extras.respondToIndustryInvitation === 'function' ||
    extras.activeIndustryMentor !== undefined
  );
}

/**
 * Persist a simulated industry-mentor registration locally. Used only when
 * the context cannot register an industry mentor yet; the workspace merges
 * this over the active seed persona so the entered details are what the
 * user sees. Clearly demo data — nothing leaves the browser.
 */
export function saveIndustryDemoProfile(profile: IndustryDemoProfile) {
  const overlay = readOverlay();
  writeOverlay({ ...overlay, profile, activeMentorId: profile.mentorId });
}

export function useIndustryDemo() {
  const demo = useDemo();
  const extras = demo as typeof demo & IndustryContextExtras;
  const state = demo.state as typeof demo.state & {
    activeIndustryMentorId?: string;
    industryInvitations?: IndustryInvitationRecord[];
  };

  const [overlay, setOverlay] = useState<IndustryOverlay>(() => readOverlay());

  useEffect(() => {
    const onOverlay = (event: Event) => {
      const detail = (event as CustomEvent<IndustryOverlay>).detail;
      setOverlay(detail ?? readOverlay());
    };
    window.addEventListener(OVERLAY_EVENT, onOverlay);
    return () => window.removeEventListener(OVERLAY_EVENT, onOverlay);
  }, []);

  const mentors = state.industryMentors ?? [];

  const baseMentor: IndustryMentor | undefined = useMemo(() => {
    if (extras.activeIndustryMentor) return extras.activeIndustryMentor;
    const wantedId = state.activeIndustryMentorId ?? overlay.activeMentorId;
    return mentors.find((m) => m.id === wantedId) ?? mentors[0];
    // mentors identity changes with state; id-based lookup stays correct.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [extras.activeIndustryMentor, state.activeIndustryMentorId, overlay.activeMentorId, state.industryMentors]);

  const profileOverlay =
    baseMentor && overlay.profile?.mentorId === baseMentor.id
      ? overlay.profile
      : undefined;

  const mentor: IndustryMentor | undefined = useMemo(() => {
    if (!baseMentor) return undefined;
    if (!profileOverlay) return baseMentor;
    const existing = new Map(baseMentor.expertise.map((e) => [e.skillName, e.proficiency]));
    return {
      ...baseMentor,
      name: profileOverlay.name?.trim() || baseMentor.name,
      title: profileOverlay.title?.trim() || baseMentor.title,
      availability: profileOverlay.availability?.trim() || baseMentor.availability,
      experienceYears: profileOverlay.experienceYears ?? baseMentor.experienceYears,
      expertise:
        profileOverlay.expertiseNames && profileOverlay.expertiseNames.length > 0
          ? profileOverlay.expertiseNames.map((skillName) => ({
              skillName,
              proficiency: existing.get(skillName) ?? 80,
            }))
          : baseMentor.expertise,
    };
  }, [baseMentor, profileOverlay]);

  const mentorCompanyName = useMemo(() => {
    if (profileOverlay?.organization?.trim()) return profileOverlay.organization.trim();
    return state.companies.find((c) => c.id === mentor?.companyId)?.name;
  }, [profileOverlay, state.companies, mentor?.companyId]);

  const hasRespondAction = typeof extras.respondToIndustryInvitation === 'function';

  const invitations: IndustryInvitationRecord[] = useMemo(() => {
    const source = extras.industryInvitations ?? state.industryInvitations ?? [];
    if (!mentor) return [];
    return source
      .filter((inv) => inv.industryMentorId === mentor.id)
      .map((inv) =>
        !hasRespondAction && overlay.decisions[inv.id]
          ? { ...inv, status: overlay.decisions[inv.id] }
          : inv
      )
      .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  }, [extras.industryInvitations, state.industryInvitations, mentor, hasRespondAction, overlay.decisions]);

  /**
   * Returns 'context' when the context action handled it (it toasts itself,
   * including guard failures), or 'local' when the overlay fallback applied
   * the decision and the caller should toast.
   */
  const respondToInvitation = useCallback(
    (invitationId: string, status: MentorshipStatus): 'context' | 'local' => {
      if (extras.respondToIndustryInvitation) {
        extras.respondToIndustryInvitation(invitationId, status);
        return 'context';
      }
      const current = readOverlay();
      writeOverlay({
        ...current,
        decisions: { ...current.decisions, [invitationId]: status },
      });
      return 'local';
    },
    // extras is recreated per render; the function identity inside is stable
    // enough for this demo adapter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [extras.respondToIndustryInvitation]
  );

  const setActiveMentorId = useCallback(
    (id: string) => {
      if (extras.setActiveIndustryMentorId) {
        extras.setActiveIndustryMentorId(id);
        return;
      }
      const current = readOverlay();
      writeOverlay({ ...current, activeMentorId: id });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [extras.setActiveIndustryMentorId]
  );

  const updateProfile =
    extras.updateIndustryMentorProfile ?? extras.updateIndustryProfile;

  const updateAvailability = useCallback(
    (availability: string): boolean => {
      if (!updateProfile || !mentor) return false;
      updateProfile(mentor.id, { availability });
      return true;
    },
    [updateProfile, mentor]
  );

  return {
    demo,
    state,
    mentors,
    mentor,
    mentorCompanyName,
    invitations,
    pendingInvitations: invitations.filter((i) => i.status === 'Pending'),
    acceptedInvitations: invitations.filter((i) => i.status === 'Accepted'),
    declinedInvitations: invitations.filter((i) => i.status === 'Declined'),
    respondToInvitation,
    setActiveMentorId,
    /** True only when the context really supports profile updates. */
    canEditProfile: typeof updateProfile === 'function',
    updateAvailability,
    pushToast: demo.pushToast,
  };
}

export function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}
