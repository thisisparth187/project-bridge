import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { useDemo } from '../../context/DemoContext';
import { CANONICAL_SKILLS } from '../../data/demoSkills';
import type { DemoRole } from '../../types/domain';
import { saveIndustryDemoProfile } from '../industry/industryDemo';

const ROLE_LABELS: Record<DemoRole, string> = {
  student: 'Student',
  company: 'Company',
  faculty: 'Faculty',
  industry: 'Industry Mentor',
};

const INDUSTRY_AVAILABILITY_OPTIONS = [
  '1 hr / week',
  '1.5 hrs / week',
  '2 hrs / week',
  '3 hrs / week',
  'At capacity',
];

export function OnboardingPage() {
  const demo = useDemo();
  const {
    state,
    activeStudent,
    activeCompany,
    activeFaculty,
    setRole,
    updateStudentProfile,
    updateCompanyProfile,
    updateFacultyProfile,
    registerSimulatedUser,
    pushToast,
  } = demo;
  const activeIndustryMentor = (
    demo as typeof demo & {
      activeIndustryMentor?: {
        id: string;
        name: string;
        title: string;
        availability: string;
        experienceYears: number;
        expertise: { skillName: string }[];
      };
    }
  ).activeIndustryMentor;
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const paramRole = params.get('role');
  const initialRole: DemoRole =
    paramRole === 'student' ||
    paramRole === 'company' ||
    paramRole === 'faculty' ||
    paramRole === 'industry'
      ? paramRole
      : (state.currentRole ?? 'student');
  const [role, setLocalRole] = useState<DemoRole>(initialRole);

  // Student onboarding quick skills
  const [selectedSkills, setSelectedSkills] = useState<string[]>(() =>
    activeStudent.skills.map((s) => s.skillName)
  );
  const selectedSkillSet = useMemo(() => new Set(selectedSkills), [selectedSkills]);
  // Company quick focus
  const [industry, setIndustry] = useState(activeCompany.industry);
  // Faculty quick availability
  const [availability, setAvailability] = useState(activeFaculty.availability);
  // Industry mentor quick expertise + availability
  const [industrySkills, setIndustrySkills] = useState<string[]>(() =>
    (activeIndustryMentor?.expertise ?? []).map((e) => e.skillName)
  );
  const industrySkillSet = useMemo(() => new Set(industrySkills), [industrySkills]);
  const [industryAvailability, setIndustryAvailability] = useState(
    activeIndustryMentor?.availability ?? '2 hrs / week'
  );
  const [error, setError] = useState('');

  const toggleSkill = (name: string) => {
    setError('');
    setSelectedSkills((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]
    );
  };

  const toggleIndustrySkill = (name: string) => {
    setError('');
    setIndustrySkills((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]
    );
  };

  const handleComplete = () => {
    if (role === 'student' && selectedSkills.length === 0) {
      setError('Select at least one core skill so projects can match you.');
      return;
    }
    if (role === 'company' && !industry.trim()) {
      setError('Enter your primary industry sector.');
      return;
    }
    if (role === 'industry' && industrySkills.length === 0) {
      setError('Select at least one expertise area so companies can match you to projects.');
      return;
    }
    setError('');
    setRole(role);
    if (role === 'student') {
      const existingMap = new Map(
        activeStudent.skills.map((s) => [s.skillName, s])
      );
      const nextSkills = selectedSkills.map(
        (name) => existingMap.get(name) ?? { skillName: name, proficiency: 70 }
      );
      updateStudentProfile(activeStudent.id, { skills: nextSkills });
    } else if (role === 'company') {
      updateCompanyProfile(activeCompany.id, { industry });
    } else if (role === 'industry') {
      // Simulated registration edits the active seed mentor; availability
      // has no context field yet, so it is kept in the local demo overlay.
      registerSimulatedUser({
        role: 'industry',
        name: activeIndustryMentor?.name ?? 'Industry Mentor',
        email: 'mentor@company.example',
        organization: '',
        department: activeIndustryMentor?.title,
        experienceYears: activeIndustryMentor?.experienceYears,
        skills: industrySkills,
      });
      const mentorId =
        (state as typeof state & { activeIndustryMentorId?: string })
          .activeIndustryMentorId ??
        activeIndustryMentor?.id ??
        state.industryMentors[0]?.id;
      if (mentorId) {
        saveIndustryDemoProfile({ mentorId, availability: industryAvailability });
      }
    } else {
      updateFacultyProfile(activeFaculty.id, { availability });
    }
    pushToast(
      'Onboarding complete',
      `Welcome to your ${ROLE_LABELS[role]} workspace (local demo data).`
    );
    navigate(`/${role}/dashboard`);
  };

  return (
    <div className="min-h-screen bg-hero-pastel flex flex-col">
      <PublicNavbar />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-2xl card-surface rounded-2xl p-6 sm:p-8 bg-white space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              Quick Workspace Setup
            </p>
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="Choose your demo role"
            >
              {(['student', 'company', 'faculty', 'industry'] as DemoRole[]).map(
                (r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setLocalRole(r);
                      setError('');
                    }}
                    aria-pressed={role === r}
                    className={`min-h-10 rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      role === r
                        ? 'bg-[#18151C] text-white'
                        : 'bg-[#FAF8FA] text-[#5B5561] border border-[#EEE9EF]'
                    }`}
                  >
                    {ROLE_LABELS[r]}
                  </button>
                )
              )}
            </div>
          </div>

          <p className="rounded-2xl border border-[#E4DCF9] bg-[#F5F2FC] px-4 py-2.5 text-xs leading-relaxed text-[#45307E]">
            <span className="font-semibold">Demo setup.</span> This is
            simulated onboarding, not real authentication — choices are stored
            locally in this browser.
          </p>

          {role === 'student' && (
            <div className="space-y-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#18151C]">
                  Confirm Your Core Skills, {activeStudent.name.split(' ')[0]}
                </h1>
                <p className="text-sm text-[#77717D] mt-1">
                  Select skills you want included in your compatibility and team-formation
                  calculations. You can adjust exact 0–100 proficiencies inside your profile.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {CANONICAL_SKILLS.slice(0, 16).map((sk) => {
                  const active = selectedSkillSet.has(sk.name);
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => toggleSkill(sk.name)}
                      aria-pressed={active}
                      className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FCE4EF] border-[#F7D6E6] text-[#B83B7B]'
                          : 'bg-[#FAF8FA] border-[#EEE9EF] text-[#5B5561] hover:bg-white'
                      }`}
                    >
                      {active && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {sk.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {role === 'company' && (
            <div className="space-y-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#18151C]">
                  Configure Organization Context
                </h1>
                <p className="text-sm text-[#77717D] mt-1">
                  Confirm your industry focus before publishing challenges or reviewing applicants.
                </p>
              </div>
              <div>
                <label
                  htmlFor="onboard-industry"
                  className="block text-xs font-medium text-[#4C4752] mb-1"
                >
                  Primary Industry Sector
                </label>
                <input
                  id="onboard-industry"
                  type="text"
                  value={industry}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'onboard-error' : undefined}
                  onChange={(e) => {
                    setIndustry(e.target.value);
                    setError('');
                  }}
                  className="min-h-11 w-full rounded-xl border border-[#EEE9EF] bg-[#FAF8FA] px-3.5 py-2.5 text-sm text-[#18151C]"
                />
              </div>
            </div>
          )}

          {role === 'faculty' && (
            <div className="space-y-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#18151C]">
                  Set Mentorship Availability
                </h1>
                <p className="text-sm text-[#77717D] mt-1">
                  Let partner companies and student cohorts know your mentorship capacity.
                </p>
              </div>
              <div className="grid sm:grid-cols-3 gap-2.5">
                {(
                  ['Available (2 teams)', 'Limited (1 slot)', 'At Capacity'] as const
                ).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAvailability(opt)}
                    aria-pressed={availability === opt}
                    className={`min-h-11 rounded-xl border p-3 text-xs font-medium cursor-pointer ${
                      availability === opt
                        ? 'bg-[#FCE4EF] border-[#F7D6E6] text-[#B83B7B]'
                        : 'bg-[#FAF8FA] border-[#EEE9EF] text-[#5B5561]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}


          {role === 'industry' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#18151C]">
                  Confirm Your Expertise
                  {activeIndustryMentor
                    ? `, ${activeIndustryMentor.name.split(' ')[0]}`
                    : ''}
                </h1>
                <p className="text-sm text-[#5B5561] mt-1">
                  Companies invite industry mentors by expertise fit. Confirm
                  your areas and weekly availability before reviewing
                  invitations.
                </p>
              </div>
              <div>
                <span className="block text-xs font-medium text-[#4C4752] mb-2">
                  Expertise areas
                </span>
                <div className="flex flex-wrap gap-2">
                  {CANONICAL_SKILLS.slice(0, 16).map((sk) => {
                    const active = industrySkillSet.has(sk.name);
                    return (
                      <button
                        key={sk.id}
                        type="button"
                        onClick={() => toggleIndustrySkill(sk.name)}
                        aria-pressed={active}
                        className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#FCE4EF] border-[#F7D6E6] text-[#9C2F66]'
                            : 'bg-[#FAF8FA] border-[#EEE9EF] text-[#5B5561] hover:bg-white'
                        }`}
                      >
                        {active && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {sk.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <span className="block text-xs font-medium text-[#4C4752] mb-2">
                  Weekly mentoring availability
                </span>
                <div className="flex flex-wrap gap-2">
                  {INDUSTRY_AVAILABILITY_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setIndustryAvailability(opt)}
                      aria-pressed={industryAvailability === opt}
                      className={`min-h-11 rounded-xl border px-3.5 py-2.5 text-xs font-medium cursor-pointer ${
                        industryAvailability === opt
                          ? 'bg-[#FCE4EF] border-[#F7D6E6] text-[#9C2F66]'
                          : 'bg-[#FAF8FA] border-[#EEE9EF] text-[#5B5561]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {error && (
            <p id="onboard-error" role="alert" className="text-sm font-medium text-[#B91C1C]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#EEE9EF]">
            <button
              type="button"
              onClick={handleComplete}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#B83B7B] hover:bg-[#9C2F66] text-white px-6 py-2.5 text-sm font-semibold pill-shadow cursor-pointer"
            >
              Enter {ROLE_LABELS[role]} Workspace
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
