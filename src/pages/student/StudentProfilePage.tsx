import { Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import { useDemo } from '../../context/DemoContext';
import { CANONICAL_SKILLS } from '../../data/demoSkills';
import { apiEnabled, apiUploadCv, getToken } from '../../services/api';
import type { StudentSkill } from '../../types/domain';


function isValidOptionalUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const url = new URL(trimmed);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function StudentProfilePage() {
  const { state, activeStudent, setActiveStudentId, updateStudentProfile } = useDemo();

  const [name, setName] = useState(activeStudent.name);
  const [institution, setInstitution] = useState(activeStudent.institution);
  const [degree, setDegree] = useState(activeStudent.degree);
  const [year, setYear] = useState(activeStudent.year);
  const [bio, setBio] = useState(activeStudent.bio);
  const [portfolioUrl, setPortfolioUrl] = useState(activeStudent.portfolioUrl);
  const [linkedinUrl, setLinkedinUrl] = useState(activeStudent.linkedinUrl ?? '');
  const [githubUrl, setGithubUrl] = useState(activeStudent.githubUrl ?? '');
  const [resumeFileName, setResumeFileName] = useState(activeStudent.resumeFileName ?? '');
  const [skills, setSkills] = useState<StudentSkill[]>(activeStudent.skills);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillProf, setNewSkillProf] = useState(75);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [cvStatus, setCvStatus] = useState('');

  useEffect(() => {
    setName(activeStudent.name);
    setInstitution(activeStudent.institution);
    setDegree(activeStudent.degree);
    setYear(activeStudent.year);
    setBio(activeStudent.bio);
    setPortfolioUrl(activeStudent.portfolioUrl);
    setLinkedinUrl(activeStudent.linkedinUrl ?? '');
    setGithubUrl(activeStudent.githubUrl ?? '');
    setResumeFileName(activeStudent.resumeFileName ?? '');
    setSkills(activeStudent.skills);
  }, [activeStudent]);

  const availableSkillsToAdd = CANONICAL_SKILLS.filter(
    (cs) => !skills.some((s) => s.skillName.toLowerCase() === cs.name.toLowerCase())
  );

  const handleAddSkill = () => {
    if (!newSkillName) return;
    setSkills((prev) => [
      ...prev,
      { skillName: newSkillName, proficiency: newSkillProf },
    ]);
    setNewSkillName('');
    setNewSkillProf(75);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Full name is required.';
    if (!institution.trim()) next.institution = 'Institution is required.';
    if (!isValidOptionalUrl(portfolioUrl)) next.portfolioUrl = 'Portfolio: enter a full http(s) URL or leave blank.';
    if (!isValidOptionalUrl(linkedinUrl)) next.linkedinUrl = 'LinkedIn: enter a full http(s) URL or leave blank.';
    if (!isValidOptionalUrl(githubUrl)) next.githubUrl = 'GitHub: enter a full http(s) URL or leave blank.';
    if (skills.length === 0) next.skills = 'Add at least one self-reported skill.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    updateStudentProfile(activeStudent.id, {
      name,
      institution,
      degree,
      year,
      bio,
      portfolioUrl,
      linkedinUrl,
      githubUrl,
      resumeFileName,
      skills,
    });
  };

  return (
    <WorkspaceLayout role="student">
      <form onSubmit={handleSave} noValidate className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Badge tone="pink">Student Skill Profile</Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-2">
              My Skills & Profile
            </h1>
            <p className="text-sm text-muted mt-1">
              Self-reported proficiencies recalculate demo match estimates. Saved locally in this browser only.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <select
              aria-label="Demo identity switcher: switch active demo student profile"
              value={activeStudent.id}
              onChange={(e) => setActiveStudentId(e.target.value)}
              className="rounded-xl border border-line bg-white px-3 py-2 text-xs font-medium text-ink"
            >
              {state.students.map((s) => (
                <option key={s.id} value={s.id}>
                  Profile: {s.name}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full bg-primary hover:bg-primary-hover text-white px-5 py-2.5 text-sm font-medium pill-shadow cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Save Profile
            </button>
          </div>
        </div>

        {Object.keys(errors).length > 0 && (
          <div role="alert" className="rounded-xl border border-red-200 bg-danger-soft px-4 py-3 text-sm text-danger">
            <p className="font-semibold">Please fix:</p>
            <ul className="mt-1 list-disc pl-5">
              {Object.entries(errors).map(([key, message]) => (
                <li key={key}>{message}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Basic Info */}
          <div className="lg:col-span-5 min-w-0 card-surface rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-ink">
              Academic Details
            </h2>

            <div>
              <label htmlFor="stu-name" className="block text-xs font-medium text-body mb-1">
                Full Name
              </label>
              <input
                id="stu-name" aria-invalid={Boolean(errors.name)}
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2 text-sm text-ink"
              />
            </div>

            <div>
              <label htmlFor="stu-inst" className="block text-xs font-medium text-body mb-1">
                Institution
              </label>
              <input
                id="stu-inst" aria-invalid={Boolean(errors.institution)}
                type="text"
                required
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2 text-sm text-ink"
              />
            </div>

            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
              <div>
                <label htmlFor="stu-deg" className="block text-xs font-medium text-body mb-1">
                  Degree
                </label>
                <input
                  id="stu-deg"
                  type="text"
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="stu-year" className="block text-xs font-medium text-body mb-1">
                  Academic Year
                </label>
                <input
                  id="stu-year"
                  type="text"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2 text-sm text-ink"
                />
              </div>
            </div>

            <div>
              <label htmlFor="stu-port" className="block text-xs font-medium text-body mb-1">
                Portfolio URL
              </label>
              <input
                id="stu-port" aria-invalid={Boolean(errors.portfolioUrl)}
                type="url"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2 text-sm text-ink"
              />
            </div>

            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
              <div>
                <label htmlFor="stu-li" className="block text-xs font-medium text-body mb-1">
                  LinkedIn URL
                </label>
                <input
                  id="stu-li" aria-invalid={Boolean(errors.linkedinUrl)}
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                  className="w-full rounded-xl border border-line bg-surface-muted px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="stu-gh" className="block text-xs font-medium text-body mb-1">
                  GitHub URL
                </label>
                <input
                  id="stu-gh" aria-invalid={Boolean(errors.githubUrl)}
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className="w-full rounded-xl border border-line bg-surface-muted px-3 py-2 text-sm text-ink"
                />
              </div>
            </div>

            <div>
              <label htmlFor="stu-resume-file" className="block text-xs font-medium text-body mb-1">
                Resume File ({resumeFileName || 'None attached'})
              </label>
              <input
                id="stu-resume-file"
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setResumeFileName(f.name);
                  if (!apiEnabled || !getToken()) {
                    setCvStatus('Demo mode: file name saved locally only. Connect the backend (VITE_API_URL) and log in to extract skill evidence from your CV.');
                    return;
                  }
                  setCvStatus('Uploading CV for skill-evidence extraction...');
                  try {
                    const result = await apiUploadCv(f);
                    setCvStatus(
                      `CV processed: ${result.skills.length} evidence-assessed skill(s) extracted` +
                      (result.deduplicated ? ' (same file already on record).' : '.')
                    );
                  } catch (err) {
                    setCvStatus(`CV upload failed: ${err instanceof Error ? err.message : 'backend unreachable'}. Demo profile unchanged.`);
                  }
                }}
                className="w-full rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs text-body file:mr-3 file:rounded-full file:border-0 file:bg-primary-soft file:px-3 file:py-1 file:text-xs file:font-medium file:text-primary"
              />
              {cvStatus && (
                <p role="status" className="text-xs text-muted mt-1.5">{cvStatus}</p>
              )}
            </div>

            <div>
              <label htmlFor="stu-bio" className="block text-xs font-medium text-body mb-1">
                Summary Bio
              </label>
              <textarea
                id="stu-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2 text-sm text-ink"
              />
            </div>
          </div>

          {/* Skills & Proficiencies */}
          <div className="lg:col-span-7 min-w-0 card-surface rounded-2xl p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">
                Self-reported Skill Proficiencies (0–100)
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Used by the demo compatibility and skill-gap estimate. Not a verified credential.
              </p>
            </div>

            {/* Add new skill */}
            <div className="flex flex-col sm:flex-row gap-2.5 rounded-xl bg-surface-muted border border-line p-3">
              <select
                aria-label="Choose skill to add"
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-2 text-xs text-ink"
              >
                <option value="">Select skill to add...</option>
                {availableSkillsToAdd.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name} ({s.category})
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted whitespace-nowrap">
                  Level: {newSkillProf}
                </span>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  aria-label="New skill proficiency"
                  value={newSkillProf}
                  onChange={(e) => setNewSkillProf(Number(e.target.value))}
                  className="w-20 shrink accent-primary"
                />
              </div>
              <button
                type="button"
                onClick={handleAddSkill}
                disabled={!newSkillName}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-ink text-white px-3.5 py-2 text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>

            {errors.skills && <p role="alert" className="field-error">{errors.skills}</p>}
            {skills.length === 0 && !errors.skills && (
              <p className="text-sm text-muted">No skills yet — add one above so demo match estimates can be calculated.</p>
            )}
            {/* Existing skills list */}
            <div className="space-y-3">
              {skills.map((sk) => (
                <div
                  key={sk.skillName}
                  className="rounded-xl border border-line bg-white p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-ink">
                      {sk.skillName}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-primary">
                        {sk.proficiency}/100
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSkills((prev) =>
                            prev.filter((item) => item.skillName !== sk.skillName)
                          )
                        }
                        aria-label={`Remove ${sk.skillName}`}
                        className="text-muted hover:text-danger"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <ProgressBar value={sk.proficiency} label={`${sk.skillName} self-reported proficiency`} heightClass="h-1.5" />
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={5}
                      aria-label={`${sk.skillName} proficiency slider`}
                      value={sk.proficiency}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setSkills((prev) =>
                          prev.map((item) =>
                            item.skillName === sk.skillName
                              ? { ...item, proficiency: val }
                              : item
                          )
                        );
                      }}
                      className="w-28 accent-primary"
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
