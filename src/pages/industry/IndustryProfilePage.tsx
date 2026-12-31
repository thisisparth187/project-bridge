import { Award, Briefcase, Building2, Clock, Info, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import type { DemoRole } from '../../types/domain';
import {
  INDUSTRY_ROLE,
  IndustryEmptyState,
  IndustryPageHeader,
  IndustryPersonaSelect,
} from './IndustryShared';
import { initialsOf, useIndustryDemo } from './industryDemo';

const AVAILABILITY_OPTIONS = [
  '1 hr / week',
  '1.5 hrs / week',
  '2 hrs / week',
  '3 hrs / week',
  'At capacity',
];

export function IndustryProfilePage() {
  const {
    mentor,
    mentorCompanyName,
    acceptedInvitations,
    pendingInvitations,
    canEditProfile,
    updateAvailability,
    pushToast,
  } = useIndustryDemo();

  const [availabilityDraft, setAvailabilityDraft] = useState(
    mentor?.availability ?? ''
  );

  // Keep the draft in sync when the demo persona changes.
  useEffect(() => {
    setAvailabilityDraft(mentor?.availability ?? '');
  }, [mentor?.id, mentor?.availability]);

  const availabilityOptions = Array.from(
    new Set([...AVAILABILITY_OPTIONS, mentor?.availability].filter(Boolean))
  ) as string[];
  const availabilityDirty =
    mentor !== undefined && availabilityDraft !== mentor.availability;

  const handleSaveAvailability = () => {
    if (!mentor || !availabilityDirty) return;
    if (updateAvailability(availabilityDraft)) {
      pushToast(
        'Availability saved',
        `Companies now see you as ${availabilityDraft} (saved locally).`
      );
    } else {
      pushToast(
        'Availability is read-only in this demo',
        'Profile editing is not wired up for industry mentors yet.',
        'warning'
      );
    }
  };

  return (
    <WorkspaceLayout role={INDUSTRY_ROLE as DemoRole}>
      <div className="space-y-6">
        <IndustryPageHeader
          eyebrow="Expertise & Availability"
          title="Industry mentor profile"
          description="This is what companies see when they decide to invite you: your role, experience, expertise and weekly availability."
        >
          <IndustryPersonaSelect />
        </IndustryPageHeader>

        {!mentor ? (
          <IndustryEmptyState
            title="No industry mentor profile loaded"
            description="The demo dataset has no industry mentor persona available. Reset the demo data from the sidebar to restore it."
          />
        ) : (
          <>
            {/* Identity */}
            <section
              aria-label="Mentor identity"
              className="card-surface rounded-2xl p-5 sm:p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <span
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FCE4EF] to-[#EEE8FB] text-lg font-semibold text-[#18151C]"
                  aria-hidden="true"
                >
                  {initialsOf(mentor.name)}
                </span>
                <div className="min-w-0 space-y-1">
                  <h2 className="font-display text-xl font-semibold text-[#18151C]">
                    {mentor.name}
                  </h2>
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#5B5561]">
                    <span className="inline-flex items-center gap-1.5">
                      <Briefcase className="h-3.5 w-3.5 text-[#B83B7B]" aria-hidden="true" />
                      {mentor.title}
                    </span>
                    {mentorCompanyName && (
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-[#5A45A2]" aria-hidden="true" />
                        {mentorCompanyName}
                      </span>
                    )}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Badge tone="lavender">{mentor.experienceYears} years experience</Badge>
                    <Badge tone="pink">{mentor.availability}</Badge>
                    <Badge tone="neutral">
                      Mentoring {acceptedInvitations.length} project
                      {acceptedInvitations.length === 1 ? '' : 's'}
                    </Badge>
                    <Badge tone="warning">
                      {pendingInvitations.length} pending invitation
                      {pendingInvitations.length === 1 ? '' : 's'}
                    </Badge>
                  </div>
                </div>
              </div>
            </section>

            <div className="grid gap-5 lg:grid-cols-2">
              {/* Expertise */}
              <section
                aria-labelledby="industry-expertise-heading"
                className="card-surface space-y-4 rounded-2xl p-5 sm:p-6"
              >
                <h2
                  id="industry-expertise-heading"
                  className="font-display flex items-center gap-2 text-base font-semibold text-[#18151C]"
                >
                  <Award className="h-4 w-4 text-[#B83B7B]" aria-hidden="true" />
                  Expertise
                </h2>
                {mentor.expertise.length === 0 ? (
                  <p className="text-sm text-[#5B5561]">
                    No expertise areas listed yet. Invitation matching uses this
                    list, so add areas when profile editing is available.
                  </p>
                ) : (
                  <ul className="space-y-3.5">
                    {[...mentor.expertise]
                      .sort((a, b) => b.proficiency - a.proficiency)
                      .map((item) => (
                        <li key={item.skillName} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-3 text-sm">
                            <span className="font-medium text-[#18151C]">
                              {item.skillName}
                            </span>
                            <span className="text-xs text-[#5B5561]">
                              {item.proficiency}/100
                            </span>
                          </div>
                          <ProgressBar
                            value={item.proficiency}
                            label={`${item.skillName} proficiency ${item.proficiency} of 100`}
                            tone="pink"
                          />
                        </li>
                      ))}
                  </ul>
                )}
                <p className="text-xs leading-relaxed text-[#5B5561]">
                  Companies see this expertise when matching mentors to a
                  project; it is what powers the why-you breakdown on each
                  invitation.
                </p>
              </section>

              {/* Availability */}
              <section
                aria-labelledby="industry-availability-heading"
                className="card-surface space-y-4 rounded-2xl p-5 sm:p-6"
              >
                <h2
                  id="industry-availability-heading"
                  className="font-display flex items-center gap-2 text-base font-semibold text-[#18151C]"
                >
                  <Clock className="h-4 w-4 text-[#5A45A2]" aria-hidden="true" />
                  Availability
                </h2>

                {canEditProfile ? (
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="industry-availability"
                        className="mb-1 block text-xs font-medium text-[#4C4752]"
                      >
                        Weekly mentoring availability
                      </label>
                      <select
                        id="industry-availability"
                        value={availabilityDraft}
                        onChange={(e) => setAvailabilityDraft(e.target.value)}
                        className="min-h-11 w-full rounded-xl border border-[#E3DCE5] bg-[#FAF8FA] px-3 py-2.5 text-sm text-[#18151C]"
                      >
                        {availabilityOptions.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={handleSaveAvailability}
                      disabled={!availabilityDirty}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-[#B83B7B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#9C2F66] disabled:cursor-not-allowed disabled:bg-[#E3DCE5] disabled:text-[#5B5561]"
                    >
                      <Save className="h-4 w-4" aria-hidden="true" />
                      Save availability
                    </button>
                    <p className="text-xs text-[#5B5561]" aria-live="polite">
                      {availabilityDirty
                        ? 'Unsaved change — companies still see your current availability.'
                        : 'Saved in this browser as part of the demo data.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-[#18151C]">
                      Currently listed as{' '}
                      <span className="font-semibold">{mentor.availability}</span>{' '}
                      for mentoring reviews and milestone feedback.
                    </p>
                    <p className="flex items-start gap-2 rounded-xl border border-[#E4DCF9] bg-[#F5F2FC] px-3.5 py-3 text-xs leading-relaxed text-[#45307E]">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        Read-only demo profile: editing expertise and
                        availability is not wired up for industry mentors yet,
                        so nothing here pretends to save. Switch demo personas
                        above to see other mentors.
                      </span>
                    </p>
                  </div>
                )}

                <dl className="space-y-2 border-t border-[#EEE9EF] pt-4 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#5B5561]">Company</dt>
                    <dd className="font-medium text-[#18151C]">
                      {mentorCompanyName ?? 'Partner company'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#5B5561]">Role</dt>
                    <dd className="font-medium text-[#18151C]">{mentor.title}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#5B5561]">Experience</dt>
                    <dd className="font-medium text-[#18151C]">
                      {mentor.experienceYears} years
                    </dd>
                  </div>
                </dl>
              </section>
            </div>
          </>
        )}
      </div>
    </WorkspaceLayout>
  );
}
