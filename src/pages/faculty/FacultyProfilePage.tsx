import { Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '../../components/common/Badge';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import { useDemo } from '../../context/DemoContext';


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

export function FacultyProfilePage() {
  const { state, activeFaculty, setActiveFacultyId, updateFacultyProfile } = useDemo();

  const [name, setName] = useState(activeFaculty.name);
  const [department, setDepartment] = useState(activeFaculty.department);
  const [institution, setInstitution] = useState(activeFaculty.institution);
  const [linkedinUrl, setLinkedinUrl] = useState(activeFaculty.linkedinUrl ?? '');
  const [githubUrl, setGithubUrl] = useState(activeFaculty.githubUrl ?? '');
  const [resumeFileName, setResumeFileName] = useState(activeFaculty.resumeFileName ?? '');
  const [bio, setBio] = useState(activeFaculty.bio);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setName(activeFaculty.name);
    setDepartment(activeFaculty.department);
    setInstitution(activeFaculty.institution);
    setLinkedinUrl(activeFaculty.linkedinUrl ?? '');
    setGithubUrl(activeFaculty.githubUrl ?? '');
    setResumeFileName(activeFaculty.resumeFileName ?? '');
    setBio(activeFaculty.bio);
  }, [activeFaculty]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Full name is required.';
    if (!department.trim()) next.department = 'Department is required.';
    if (!institution.trim()) next.institution = 'Institution is required.';
    if (!isValidOptionalUrl(linkedinUrl)) next.linkedinUrl = 'LinkedIn: enter a full http(s) URL or leave blank.';
    if (!isValidOptionalUrl(githubUrl)) next.githubUrl = 'GitHub/Scholar: enter a full http(s) URL or leave blank.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    updateFacultyProfile(activeFaculty.id, {
      name,
      department,
      institution,
      linkedinUrl,
      githubUrl,
      resumeFileName,
      bio,
    });
  };

  return (
    <WorkspaceLayout role="faculty">
      <form onSubmit={handleSave} noValidate className="max-w-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Badge tone="lavender">Faculty Profile</Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-2">
              Academic Profile
            </h1>
            <p className="mt-1 text-sm text-muted">Synthetic demo profile, saved locally in this browser.</p>
          </div>

          <select
            aria-label="Demo identity switcher: switch demo faculty profile"
            value={activeFaculty.id}
            onChange={(e) => setActiveFacultyId(e.target.value)}
            className="rounded-xl border border-line bg-white px-3 py-2 text-xs font-medium text-ink"
          >
            {state.faculty.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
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

        <div className="card-surface rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <label htmlFor="fac-name" className="block text-xs font-medium text-body mb-1">
              Full Name & Title
            </label>
            <input
              id="fac-name" aria-invalid={Boolean(errors.name)}
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-ink"
            />
          </div>

          <div>
            <label htmlFor="fac-dept" className="block text-xs font-medium text-body mb-1">
              Department
            </label>
            <input
              id="fac-dept" aria-invalid={Boolean(errors.department)}
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-ink"
            />
          </div>

          <div>
            <label htmlFor="fac-inst" className="block text-xs font-medium text-body mb-1">
              Institution
            </label>
            <input
              id="fac-inst" aria-invalid={Boolean(errors.institution)}
              type="text"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-ink"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="fac-li" className="block text-xs font-medium text-body mb-1">
                LinkedIn URL
              </label>
              <input
                id="fac-li" aria-invalid={Boolean(errors.linkedinUrl)}
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="fac-gh" className="block text-xs font-medium text-body mb-1">
                GitHub / Scholar URL
              </label>
              <input
                id="fac-gh" aria-invalid={Boolean(errors.githubUrl)}
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-ink"
              />
            </div>
          </div>

          <div>
            <label htmlFor="fac-cv-file" className="block text-xs font-medium text-body mb-1">
              Academic CV / Resume ({resumeFileName || 'None attached'})
            </label>
            <input
              id="fac-cv-file"
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setResumeFileName(f.name);
              }}
              className="w-full rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs text-body file:mr-3 file:rounded-full file:border-0 file:bg-primary-soft file:px-3 file:py-1 file:text-xs file:font-medium file:text-primary"
            />
          </div>

          <div>
            <label htmlFor="fac-bio" className="block text-xs font-medium text-body mb-1">
              Academic Bio
            </label>
            <textarea
              id="fac-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-ink"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full bg-primary hover:bg-primary-hover text-white px-6 py-2.5 text-sm font-medium pill-shadow cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Save Faculty Profile
            </button>
          </div>
        </div>
      </form>
    </WorkspaceLayout>
  );
}
