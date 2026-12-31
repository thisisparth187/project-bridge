import type { ApplicationStatus } from '../types/domain';

/**
 * Single source of truth for application lifecycle transitions.
 * Selected, Rejected and Withdrawn are terminal: no outgoing transitions.
 * Withdrawn is reached only via the student's own withdraw action;
 * companies may move Submitted/Shortlisted applications as listed.
 */
export const APPLICATION_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  Submitted: ['Shortlisted', 'Rejected', 'Withdrawn'],
  Shortlisted: ['Selected', 'Rejected', 'Withdrawn'],
  Selected: [],
  Rejected: [],
  Withdrawn: [],
};

export function canTransitionApplication(
  from: ApplicationStatus,
  to: ApplicationStatus
): boolean {
  return APPLICATION_TRANSITIONS[from]?.includes(to) ?? false;
}
