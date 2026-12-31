import { Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import { useDemo } from '../../context/DemoContext';
import { CANONICAL_SKILLS } from '../../data/demoSkills';
import type { Faculty } from '../../types/domain';

export function FacultyExpertisePage() {
  const { activeFaculty, updateFacultyProfile } = useDemo();

  const [expertise, setExpertise] = useState(activeFaculty.expertise);
  const [availability, setAvailability] = useState<Faculty['availability']>(
    activeFaculty.availability
  );
  const [, setExperienceYears] = useState(
    activeFaculty.experienceYears
  );
  const [interestsText, setInterestsText] = useState(() =>
    activeFaculty.researchInterests.join(', ')
  );
  const [newSkill, setNewSkill] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [experienceText, setExperienceText] = useState(String(activeFaculty.experienceYears));

  useEffect(() => {
    setExpertise(activeFaculty.expertise);
    setAvailability(activeFaculty.availability);
    setExperienceYears(activeFaculty.experienceYears);
    setExperienceText(String(activeFaculty.experienceYears));
    setInterestsText(activeFaculty.researchInterests.join(', '));
  }, [activeFaculty]);

  const handleAdd = () => {
    if (!newSkill) return;
    if (expertise.some((e) => e.skillName === newSkill)) return;
    setExpertise((prev) => [...prev, { skillName: newSkill, proficiency: 85 }]);
    setNewSkill('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedYears = Number(experienceText);
    const next: Record<string, string> = {};
    if (!Number.isInteger(parsedYears) || parsedYears < 1 || parsedYears > 45) {
      next.experience = 'Enter whole years of experience between 1 and 45.';
    }
    if (expertise.length === 0) {
      next.expertise = 'Add at least one expertise area so demo matches can be calculated.';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setExperienceYears(parsedYears);
    updateFacultyProfile(activeFaculty.id, {
      expertise,
      availability,
      experienceYears: parsedYears,
      researchInterests: interestsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
  };

  return (
    <WorkspaceLayout role="faculty">
      <form onSubmit={handleSave} noValidate className="space-y-6 max-w-4xl">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Badge tone="lavender">Academic Specialization</Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-2">
              My Expertise & Capacity
            </h1>
            <p className="text-sm text-muted mt-1">
              Listed expertise drives demo match estimates (not verified credentials). Changes save locally in this browser.
            </p>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-full bg-primary hover:bg-primary-hover text-white px-5 py-2.5 text-sm font-medium pill-shadow self-start sm:self-auto cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save Expertise
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 card-surface rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-ink">
              Mentorship Preferences
            </h2>

            <div>
              <label htmlFor="fac-avail" className="block text-xs font-medium text-body mb-1">
                Current Availability
              </label>
              <select
                id="fac-avail"
                value={availability}
                onChange={(e) =>
                  setAvailability(e.target.value as Faculty['availability'])
                }
                className="w-full rounded-xl border border-line bg-surface-muted px-3 py-2.5 text-sm text-ink"
              >
                <option value="Available (2 teams)">Available (2 teams)</option>
                <option value="Limited (1 slot)">Limited (1 slot)</option>
                <option value="At Capacity">At Capacity</option>
              </select>
            </div>

            <div>
              <label htmlFor="fac-exp" className="block text-xs font-medium text-body mb-1">
                Years of Teaching / Research Experience
              </label>
              <input
                id="fac-exp"
                type="number"
                min={1}
                max={45}
                value={experienceText}
                aria-invalid={Boolean(errors.experience)}
                aria-describedby={errors.experience ? 'fac-exp-error' : 'fac-exp-hint'}
                onChange={(e) => setExperienceText(e.target.value)}
                className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-ink"
              />
              {errors.experience ? (
                <p id="fac-exp-error" role="alert" className="field-error">{errors.experience}</p>
              ) : (
                <p id="fac-exp-hint" className="mt-1 text-xs text-muted">Whole number, 1–45.</p>
              )}
            </div>

            <div>
              <label htmlFor="fac-int" className="block text-xs font-medium text-body mb-1">
                Research Interests (comma separated)
              </label>
              <textarea
                id="fac-int"
                rows={3}
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-ink"
              />
            </div>
          </div>

          <div className="lg:col-span-7 card-surface rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-ink">
              Listed Expertise Levels (self-reported)
            </h2>

            {errors.expertise && <p role="alert" className="field-error">{errors.expertise}</p>}
            <div className="flex flex-col gap-2 min-[420px]:flex-row">
              <label htmlFor="add-expertise" className="sr-only">Add expertise skill</label>
              <select
                id="add-expertise"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                className="flex-1 rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs text-ink"
              >
                <option value="">Add skill area...</option>
                {CANONICAL_SKILLS.filter(
                  (cs) => !expertise.some((e) => e.skillName === cs.name)
                ).map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAdd}
                disabled={!newSkill}
                className="inline-flex items-center gap-1 rounded-xl bg-ink text-white px-4 py-2 text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>

            {expertise.length === 0 && (
              <p className="text-sm text-muted">No expertise areas yet — add one above.</p>
            )}
            <div className="space-y-3">
              {expertise.map((item) => (
                <div
                  key={item.skillName}
                  className="rounded-xl border border-line bg-white p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-ink">
                      {item.skillName}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-lavender-ink">
                        {item.proficiency}/100
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setExpertise((prev) =>
                            prev.filter((e) => e.skillName !== item.skillName)
                          )
                        }
                        aria-label={`Remove ${item.skillName}`}
                        className="text-muted hover:text-danger"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <ProgressBar value={item.proficiency} label={`${item.skillName} listed expertise`} tone="lavender" heightClass="h-1.5" />
                    <input
                      type="range"
                      min={40}
                      max={100}
                      step={2}
                      aria-label={`${item.skillName} expertise slider`}
                      value={item.proficiency}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setExpertise((prev) =>
                          prev.map((ex) =>
                            ex.skillName === item.skillName
                              ? { ...ex, proficiency: val }
                              : ex
                          )
                        );
                      }}
                      className="w-28 accent-lavender-ink"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </form>
    </WorkspaceLayout>
  );
}
