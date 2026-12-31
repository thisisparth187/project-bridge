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

export function CompanyProfilePage() {
  const { state, activeCompany, setActiveCompanyId, updateCompanyProfile } = useDemo();

  const [name, setName] = useState(activeCompany.name);
  const [industry, setIndustry] = useState(activeCompany.industry);
  const [location, setLocation] = useState(activeCompany.location);
  const [website, setWebsite] = useState(activeCompany.website);
  const [linkedinUrl, setLinkedinUrl] = useState(activeCompany.linkedinUrl ?? '');
  const [githubUrl, setGithubUrl] = useState(activeCompany.githubUrl ?? '');
  const [briefFileName, setBriefFileName] = useState(activeCompany.briefFileName ?? '');
  const [description, setDescription] = useState(activeCompany.description);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setName(activeCompany.name);
    setIndustry(activeCompany.industry);
    setLocation(activeCompany.location);
    setWebsite(activeCompany.website);
    setLinkedinUrl(activeCompany.linkedinUrl ?? '');
    setGithubUrl(activeCompany.githubUrl ?? '');
    setBriefFileName(activeCompany.briefFileName ?? '');
    setDescription(activeCompany.description);
  }, [activeCompany]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Company name is required.';
    if (!industry.trim()) next.industry = 'Industry is required.';
    if (!location.trim()) next.location = 'Location is required.';
    if (!isValidOptionalUrl(website)) next.website = 'Website: enter a full http(s) URL or leave blank.';
    if (!isValidOptionalUrl(linkedinUrl)) next.linkedinUrl = 'LinkedIn: enter a full http(s) URL or leave blank.';
    if (!isValidOptionalUrl(githubUrl)) next.githubUrl = 'GitHub: enter a full http(s) URL or leave blank.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    updateCompanyProfile(activeCompany.id, {
      name,
      industry,
      location,
      website,
      linkedinUrl,
      githubUrl,
      briefFileName,
      description,
    });
  };

  return (
    <WorkspaceLayout role="company">
      <form onSubmit={handleSave} noValidate className="max-w-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Badge tone="lavender">Organization Profile</Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-2">
              Company Profile
            </h1>
            <p className="mt-1 text-sm text-muted">Synthetic demo profile, saved locally in this browser.</p>
          </div>

          <select
            aria-label="Demo identity switcher: switch demo company profile"
            value={activeCompany.id}
            onChange={(e) => setActiveCompanyId(e.target.value)}
            className="rounded-xl border border-line bg-white px-3 py-2 text-xs font-medium text-ink"
          >
            {state.companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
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
            <label htmlFor="comp-name" className="block text-xs font-medium text-body mb-1">
              Company Name
            </label>
            <input
              id="comp-name" aria-invalid={Boolean(errors.name)}
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-ink"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="comp-ind" className="block text-xs font-medium text-body mb-1">
                Industry
              </label>
              <input
                id="comp-ind" aria-invalid={Boolean(errors.industry)}
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="comp-loc" className="block text-xs font-medium text-body mb-1">
                Location
              </label>
              <input
                id="comp-loc" aria-invalid={Boolean(errors.location)}
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-ink"
              />
            </div>
          </div>

          <div>
            <label htmlFor="comp-web" className="block text-xs font-medium text-body mb-1">
              Website (Demo)
            </label>
            <input
              id="comp-web" aria-invalid={Boolean(errors.website)}
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-ink"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="comp-li" className="block text-xs font-medium text-body mb-1">
                Company LinkedIn URL
              </label>
              <input
                id="comp-li" aria-invalid={Boolean(errors.linkedinUrl)}
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/company/..."
                className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="comp-gh" className="block text-xs font-medium text-body mb-1">
                GitHub Organization URL
              </label>
              <input
                id="comp-gh" aria-invalid={Boolean(errors.githubUrl)}
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-ink"
              />
            </div>
          </div>

          <div>
            <label htmlFor="comp-brief-file" className="block text-xs font-medium text-body mb-1">
              Company Brief / Deck ({briefFileName || 'None attached'})
            </label>
            <input
              id="comp-brief-file"
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setBriefFileName(f.name);
              }}
              className="w-full rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs text-body file:mr-3 file:rounded-full file:border-0 file:bg-lavender-soft file:px-3 file:py-1 file:text-xs file:font-medium file:text-lavender-ink"
            />
          </div>

          <div>
            <label htmlFor="comp-desc" className="block text-xs font-medium text-body mb-1">
              Organization Overview
            </label>
            <textarea
              id="comp-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-ink"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full bg-primary hover:bg-primary-hover text-white px-6 py-2.5 text-sm font-medium pill-shadow cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Save Company Profile
            </button>
          </div>
        </div>
      </form>
    </WorkspaceLayout>
  );
}
