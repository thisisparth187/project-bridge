import { ArrowLeft, CheckCircle2, ListFilter, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import { useDemo } from '../../context/DemoContext';
import { CANONICAL_SKILLS } from '../../data/demoSkills';
import type { ProjectDomain, ProjectSkillRequirement } from '../../types/domain';
import {
  extractSkillsFromDescription,
  type ExtractedSkillSuggestion,
} from '../../utils/skillExtraction';

const DOMAINS: ProjectDomain[] = [
  'AI & Computer Vision',
  'Energy & IoT',
  'Industrial Automation',
  'Data & Retail Analytics',
  'Supply Chain & Optimization',
  'EdTech & Accessibility',
];

type Step = 1 | 2 | 3;

interface FieldErrors {
  title?: string;
  summary?: string;
  problemStatement?: string;
  durationWeeks?: string;
  teamSizeMin?: string;
  teamSizeMax?: string;
  skills?: string;
  outcomes?: string;
}

function parseWholeNumber(raw: string): number | null {
  if (!/^\d+$/.test(raw.trim())) return null;
  const value = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(value) ? value : null;
}

/** Rescale weights proportionally so they total exactly 100 (min 1 each). */
function normalizeWeights(skills: ProjectSkillRequirement[]): ProjectSkillRequirement[] {
  if (skills.length === 0) return skills;
  const total = skills.reduce((sum, s) => sum + Math.max(0, s.weight), 0);
  const raw =
    total > 0
      ? skills.map((s) => (Math.max(0, s.weight) / total) * 100)
      : skills.map(() => 100 / skills.length);
  const floored = raw.map((v) => Math.max(1, Math.floor(v)));
  let remainder = 100 - floored.reduce((sum, v) => sum + v, 0);
  const byFraction = raw
    .map((v, idx) => ({ idx, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac);
  let cursor = 0;
  while (remainder > 0 && byFraction.length > 0) {
    floored[byFraction[cursor % byFraction.length].idx] += 1;
    remainder -= 1;
    cursor += 1;
  }
  while (remainder < 0) {
    const idx = floored.indexOf(Math.max(...floored));
    if (floored[idx] <= 1) break;
    floored[idx] -= 1;
    remainder += 1;
  }
  return skills.map((s, idx) => ({ ...s, weight: floored[idx] }));
}

export function CompanyNewProjectPage() {
  const { activeCompany, createProject } = useDemo();
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>(1);
  const [attemptedSteps, setAttemptedSteps] = useState<Set<Step>>(new Set());
  const [touched, setTouched] = useState<Set<string>>(new Set());

  // Step 1: Basic details (numeric fields kept as raw text so invalid
  // entries can be shown and corrected instead of silently clamped)
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [domain, setDomain] = useState<ProjectDomain>('AI & Computer Vision');
  const [durationWeeksRaw, setDurationWeeksRaw] = useState('10');
  const [teamSizeMinRaw, setTeamSizeMinRaw] = useState('3');
  const [teamSizeMaxRaw, setTeamSizeMaxRaw] = useState('4');

  // Step 2: Skills
  const [skills, setSkills] = useState<ProjectSkillRequirement[]>([
    { skillName: 'Python', requiredProficiency: 80, weight: 40, criticality: 'Must-have' },
    { skillName: 'SQL', requiredProficiency: 70, weight: 30, criticality: 'Must-have' },
    { skillName: 'Data Analysis', requiredProficiency: 75, weight: 30, criticality: 'Nice-to-have' },
  ]);
  const [suggestions, setSuggestions] = useState<ExtractedSkillSuggestion[] | null>(null);
  const [selectedSuggestions, setSelectedSuggestions] = useState<Set<string>>(new Set());
  const [extractionNote, setExtractionNote] = useState<string | null>(null);
  const [addSkillName, setAddSkillName] = useState('');

  // Step 3: Outcomes
  const [outcomesText, setOutcomesText] = useState(
    'Reproducible dataset pipeline\nBenchmarked prototype model or system\nFinal presentation & evaluation report'
  );
  const [projectType, setProjectType] = useState<
    'Capstone Project' | 'Industry Internship' | 'Applied Research'
  >('Capstone Project');
  const [preferredLevel, setPreferredLevel] = useState<
    '3rd Year+' | 'Final Year' | 'Open to All Engineering Years'
  >('3rd Year+');

  const durationWeeks = parseWholeNumber(durationWeeksRaw);
  const teamSizeMin = parseWholeNumber(teamSizeMinRaw);
  const teamSizeMax = parseWholeNumber(teamSizeMaxRaw);
  const totalWeight = useMemo(
    () => skills.reduce((sum, s) => sum + (Number.isFinite(s.weight) ? s.weight : 0), 0),
    [skills]
  );
  const outcomes = useMemo(
    () =>
      outcomesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    [outcomesText]
  );

  const errors = useMemo<FieldErrors>(() => {
    const next: FieldErrors = {};
    const cleanTitle = title.trim();
    if (cleanTitle.length < 8 || cleanTitle.length > 90) {
      next.title = `Title must be 8–90 characters (currently ${cleanTitle.length}).`;
    }
    const cleanSummary = summary.trim();
    if (cleanSummary.length < 30 || cleanSummary.length > 180) {
      next.summary = `Summary must be 30–180 characters (currently ${cleanSummary.length}). It is the one-line pitch students see first.`;
    }
    const cleanProblem = problemStatement.trim();
    if (cleanProblem.length < 80 || cleanProblem.length > 1500) {
      next.problemStatement = `Problem description must be 80–1500 characters (currently ${cleanProblem.length}). Include the challenge, available data, and constraints.`;
    }
    if (durationWeeks === null || durationWeeks < 2 || durationWeeks > 24) {
      next.durationWeeks = 'Duration must be a whole number of weeks between 2 and 24.';
    }
    if (teamSizeMin === null || teamSizeMin < 2 || teamSizeMin > 8) {
      next.teamSizeMin = 'Minimum team size must be between 2 and 8.';
    }
    if (teamSizeMax === null || teamSizeMax < 2 || teamSizeMax > 8) {
      next.teamSizeMax = 'Maximum team size must be between 2 and 8.';
    } else if (teamSizeMin !== null && teamSizeMax < teamSizeMin) {
      next.teamSizeMax = 'Maximum team size cannot be smaller than the minimum.';
    }

    const skillProblems: string[] = [];
    if (skills.length < 3) skillProblems.push('add at least 3 skills');
    if (!skills.some((s) => s.criticality === 'Must-have')) {
      skillProblems.push('mark at least 1 skill as Must-have');
    }
    const names = skills.map((s) => s.skillName.trim().toLowerCase());
    if (new Set(names).size !== names.length) skillProblems.push('remove duplicate skills');
    if (
      skills.some(
        (s) =>
          !Number.isInteger(s.requiredProficiency) ||
          s.requiredProficiency < 10 ||
          s.requiredProficiency > 100
      )
    ) {
      skillProblems.push('keep every required proficiency between 10 and 100');
    }
    if (skills.some((s) => !Number.isInteger(s.weight) || s.weight < 1 || s.weight > 100)) {
      skillProblems.push('keep every weight a whole number between 1 and 100');
    }
    if (totalWeight !== 100) {
      skillProblems.push(`make the weights total exactly 100% (currently ${totalWeight}%)`);
    }
    if (skillProblems.length > 0) {
      next.skills = `To continue: ${skillProblems.join('; ')}.`;
    }

    if (outcomes.length === 0) {
      next.outcomes = 'List at least one expected deliverable, one per line.';
    } else if (outcomes.length > 8) {
      next.outcomes = 'Keep it to at most 8 deliverables.';
    } else if (outcomes.some((o) => o.length < 5 || o.length > 140)) {
      next.outcomes = 'Each deliverable must be 5–140 characters.';
    }
    return next;
  }, [
    title,
    summary,
    problemStatement,
    durationWeeks,
    teamSizeMin,
    teamSizeMax,
    skills,
    totalWeight,
    outcomes,
  ]);

  const stepValid = (candidate: Step): boolean => {
    if (candidate === 1) {
      return !(
        errors.title ||
        errors.summary ||
        errors.problemStatement ||
        errors.durationWeeks ||
        errors.teamSizeMin ||
        errors.teamSizeMax
      );
    }
    if (candidate === 2) return !errors.skills;
    return !errors.outcomes;
  };

  const markAttempted = (candidate: Step) =>
    setAttemptedSteps((prev) => new Set(prev).add(candidate));
  const markTouched = (field: string) =>
    setTouched((prev) => new Set(prev).add(field));

  const showError = (field: keyof FieldErrors, ownerStep: Step): string | undefined =>
    touched.has(field) || attemptedSteps.has(ownerStep) ? errors[field] : undefined;

  /** Backward is unrestricted; forward requires every earlier step valid. */
  const goToStep = (target: Step) => {
    if (target <= step) {
      setStep(target);
      return;
    }
    for (const candidate of [1, 2, 3] as Step[]) {
      if (candidate >= target) break;
      if (!stepValid(candidate)) {
        markAttempted(candidate);
        setStep(candidate);
        return;
      }
    }
    setStep(target);
  };

  const handleNext = () => {
    if (!stepValid(step)) {
      markAttempted(step);
      return;
    }
    setStep((step + 1) as Step);
  };

  const handleExtractSkills = () => {
    const found = extractSkillsFromDescription(`${title} ${summary} ${problemStatement}`);
    if (found.length === 0) {
      setSuggestions([]);
      setSelectedSuggestions(new Set());
      setExtractionNote(
        'No recognized keywords yet. Mention skills like Python, Machine Learning, Computer Vision, SQL, IoT, or React in the title, summary, or problem description, then try again.'
      );
      return;
    }
    setSuggestions(found);
    // Pre-select only suggestions that are not already in the manual list.
    setSelectedSuggestions(
      new Set(
        found
          .filter((s) => !skills.some((existing) => existing.skillName === s.skillName))
          .map((s) => s.skillName)
      )
    );
    setExtractionNote(
      `Found ${found.length} suggestion${found.length === 1 ? '' : 's'}. Review the checklist — nothing is applied until you merge the selected ones.`
    );
  };

  const handleMergeSuggestions = () => {
    if (!suggestions) return;
    const toAdd = suggestions.filter(
      (s) =>
        selectedSuggestions.has(s.skillName) &&
        !skills.some((existing) => existing.skillName === s.skillName)
    );
    if (toAdd.length === 0) {
      setExtractionNote('Nothing new selected — your skill list was left unchanged.');
      return;
    }
    // Merge semantics: manual skills keep their proficiency/criticality;
    // only the weights are rescaled so the total returns to 100%.
    const merged = normalizeWeights([
      ...skills,
      ...toAdd.map(({ matchedKeywords: _mk, ...req }) => req),
    ]);
    setSkills(merged);
    setSuggestions(null);
    setSelectedSuggestions(new Set());
    setExtractionNote(
      `Merged ${toAdd.length} suggested skill${toAdd.length === 1 ? '' : 's'} (${toAdd
        .map((s) => s.skillName)
        .join(', ')}). Your existing skills were kept as-is; weights were rescaled to total 100%.`
    );
  };

  const handleAddSkill = () => {
    if (!addSkillName) return;
    if (skills.some((s) => s.skillName === addSkillName)) return;
    setSkills((prev) => [
      ...prev,
      {
        skillName: addSkillName,
        requiredProficiency: 75,
        weight: 15,
        criticality: 'Nice-to-have',
      },
    ]);
    setAddSkillName('');
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    for (const candidate of [1, 2, 3] as Step[]) {
      if (!stepValid(candidate)) {
        markAttempted(candidate);
        setStep(candidate);
        return;
      }
    }
    // stepValid(1) guarantees these parsed successfully.
    const created = createProject({
      title: title.trim(),
      summary: summary.trim(),
      problemStatement: problemStatement.trim(),
      domain,
      durationWeeks: durationWeeks!,
      durationLabel: `${durationWeeks} Weeks`,
      teamSizeMin: teamSizeMin!,
      teamSizeMax: teamSizeMax!,
      projectType,
      preferredLevel,
      expectedOutcomes: outcomes,
      requiredSkills: skills,
      baseTechnicalComplexity: Math.round(
        skills.reduce((acc, s) => acc + s.requiredProficiency, 0) / skills.length
      ),
    });

    navigate(`/company/projects/${created.id}`);
  };

  const fieldError = (field: keyof FieldErrors, ownerStep: Step) => {
    const message = showError(field, ownerStep);
    if (!message) return null;
    return (
      <p id={`${field}-error`} role="alert" className="text-xs text-[#B91C1C] mt-1">
        {message}
      </p>
    );
  };

  const inputClass = (invalid: boolean) =>
    `w-full rounded-xl border bg-[#FAF8FA] px-3.5 py-2.5 text-sm text-[#18151C] focus:bg-white focus:outline-none ${
      invalid
        ? 'border-[#FECACA] focus:border-[#B91C1C]'
        : 'border-[#EEE9EF] focus:border-primary'
    }`;

  const allValid = stepValid(1) && stepValid(2) && stepValid(3);

  return (
    <WorkspaceLayout role="company">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link
          to="/company/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#77717D] hover:text-[#18151C]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to My Projects
        </Link>

        <div>
          <Badge tone="pink">Challenge Ingestion · {activeCompany.name} · Demo Mode</Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18151C] mt-2">
            Post an Industry Problem
          </h1>
          <p className="text-sm text-[#77717D] mt-1">
            Publish a challenge into the local demo dataset. It is saved only in this
            browser’s local storage — no server receives it — with a demo difficulty
            estimate and student skill matching from self-reported skills.
          </p>
        </div>

        {/* Stepper: forward jumps are gated on earlier steps being valid */}
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { num: 1, label: '1. Basic Details' },
              { num: 2, label: '2. Skills Required' },
              { num: 3, label: '3. Outcomes & Publish' },
            ] as { num: Step; label: string }[]
          ).map((item) => (
            <button
              key={item.num}
              type="button"
              onClick={() => goToStep(item.num)}
              aria-current={step === item.num ? 'step' : undefined}
              className={`rounded-xl border px-3 py-2.5 text-xs font-semibold text-left transition-colors cursor-pointer ${
                step === item.num
                  ? 'bg-[#FCE4EF] border-[#F7D6E6] text-[#B83B7B]'
                  : stepValid(item.num)
                    ? 'bg-white border-[#D1FAE5] text-[#047857]'
                    : 'bg-white border-[#EEE9EF] text-[#77717D]'
              }`}
            >
              {item.label}
              {stepValid(item.num) && step !== item.num ? ' ✓' : ''}
            </button>
          ))}
        </div>

        <form onSubmit={handlePublish} noValidate className="card-surface rounded-2xl p-6 space-y-6">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label htmlFor="proj-title" className="block text-xs font-medium text-[#4C4752] mb-1">
                  Project Title *
                </label>
                <input
                  id="proj-title"
                  type="text"
                  value={title}
                  maxLength={110}
                  aria-invalid={Boolean(showError('title', 1))}
                  aria-describedby={showError('title', 1) ? 'title-error' : 'title-hint'}
                  onChange={(e) => setTitle(e.target.value)}
                  onBlur={() => markTouched('title')}
                  placeholder="e.g. Real-Time Solar Microgrid Fault Classifier"
                  className={inputClass(Boolean(showError('title', 1)))}
                />
                <p id="title-hint" className="text-[11px] text-[#77717D] mt-1">
                  8–90 characters.
                </p>
                {fieldError('title', 1)}
              </div>

              <div>
                <label htmlFor="proj-summary" className="block text-xs font-medium text-[#4C4752] mb-1">
                  Summary *
                </label>
                <input
                  id="proj-summary"
                  type="text"
                  value={summary}
                  maxLength={220}
                  aria-invalid={Boolean(showError('summary', 1))}
                  aria-describedby={showError('summary', 1) ? 'summary-error' : 'summary-hint'}
                  onChange={(e) => setSummary(e.target.value)}
                  onBlur={() => markTouched('summary')}
                  placeholder="One line students see first, e.g. Classify microgrid faults from live telemetry in under a second."
                  className={inputClass(Boolean(showError('summary', 1)))}
                />
                <p id="summary-hint" className="text-[11px] text-[#77717D] mt-1">
                  30–180 characters ({summary.trim().length} so far).
                </p>
                {fieldError('summary', 1)}
              </div>

              <div>
                <label htmlFor="proj-desc" className="block text-xs font-medium text-[#4C4752] mb-1">
                  Problem Description *
                </label>
                <textarea
                  id="proj-desc"
                  rows={4}
                  value={problemStatement}
                  aria-invalid={Boolean(showError('problemStatement', 1))}
                  aria-describedby={
                    showError('problemStatement', 1)
                      ? 'problemStatement-error'
                      : 'problem-hint'
                  }
                  onChange={(e) => setProblemStatement(e.target.value)}
                  onBlur={() => markTouched('problemStatement')}
                  placeholder="Describe the engineering challenge, data available (e.g. Python, Machine Learning, SQL, Computer Vision), and constraints..."
                  className={inputClass(Boolean(showError('problemStatement', 1)))}
                />
                <p id="problem-hint" className="text-[11px] text-[#77717D] mt-1">
                  80–1500 characters ({problemStatement.trim().length} so far).
                </p>
                {fieldError('problemStatement', 1)}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="proj-domain" className="block text-xs font-medium text-[#4C4752] mb-1">
                    Domain
                  </label>
                  <select
                    id="proj-domain"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value as ProjectDomain)}
                    className="w-full rounded-xl border border-[#EEE9EF] bg-[#FAF8FA] px-3 py-2.5 text-sm text-[#18151C]"
                  >
                    {DOMAINS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="proj-duration" className="block text-xs font-medium text-[#4C4752] mb-1">
                    Duration (Weeks) *
                  </label>
                  <input
                    id="proj-duration"
                    type="number"
                    inputMode="numeric"
                    min={2}
                    max={24}
                    value={durationWeeksRaw}
                    aria-invalid={Boolean(showError('durationWeeks', 1))}
                    aria-describedby={
                      showError('durationWeeks', 1) ? 'durationWeeks-error' : 'duration-hint'
                    }
                    onChange={(e) => setDurationWeeksRaw(e.target.value)}
                    onBlur={() => markTouched('durationWeeks')}
                    className={inputClass(Boolean(showError('durationWeeks', 1)))}
                  />
                  <p id="duration-hint" className="text-[11px] text-[#77717D] mt-1">
                    2–24 weeks. Milestone due dates are spread across this duration.
                  </p>
                  {fieldError('durationWeeks', 1)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="team-min" className="block text-xs font-medium text-[#4C4752] mb-1">
                    Min Team Size *
                  </label>
                  <input
                    id="team-min"
                    type="number"
                    inputMode="numeric"
                    min={2}
                    max={8}
                    value={teamSizeMinRaw}
                    aria-invalid={Boolean(showError('teamSizeMin', 1))}
                    aria-describedby={showError('teamSizeMin', 1) ? 'teamSizeMin-error' : undefined}
                    onChange={(e) => setTeamSizeMinRaw(e.target.value)}
                    onBlur={() => markTouched('teamSizeMin')}
                    className={inputClass(Boolean(showError('teamSizeMin', 1)))}
                  />
                  {fieldError('teamSizeMin', 1)}
                </div>
                <div>
                  <label htmlFor="team-max" className="block text-xs font-medium text-[#4C4752] mb-1">
                    Max Team Size *
                  </label>
                  <input
                    id="team-max"
                    type="number"
                    inputMode="numeric"
                    min={2}
                    max={8}
                    value={teamSizeMaxRaw}
                    aria-invalid={Boolean(showError('teamSizeMax', 1))}
                    aria-describedby={showError('teamSizeMax', 1) ? 'teamSizeMax-error' : 'team-hint'}
                    onChange={(e) => setTeamSizeMaxRaw(e.target.value)}
                    onBlur={() => markTouched('teamSizeMax')}
                    className={inputClass(Boolean(showError('teamSizeMax', 1)))}
                  />
                  <p id="team-hint" className="text-[11px] text-[#77717D] mt-1">
                    Teams of 2–8; maximum must be at least the minimum.
                  </p>
                  {fieldError('teamSizeMax', 1)}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleNext}
                  className="rounded-full bg-[#18151C] text-white px-6 py-2.5 text-sm font-medium cursor-pointer"
                >
                  Next: Skills Required
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-[#E0D6F8] bg-[#FAF8FA] p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <ListFilter className="w-4 h-4 text-[#7E67C8]" />
                      <span className="text-xs font-semibold text-[#18151C]">
                        Rule-based demo extraction
                      </span>
                      <Badge tone="lavender">Keyword Dictionary</Badge>
                    </div>
                    <p className="text-xs text-[#77717D] mt-1">
                      Scans your title, summary, and problem description with a local
                      keyword dictionary — no external AI. Suggestions are only merged
                      into your list after you review them below; your manual skills are
                      never replaced.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleExtractSkills}
                    className="rounded-full bg-[#EEE8FB] hover:bg-[#E0D6F8] text-[#5A45A2] px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Identify Skills from Description
                  </button>
                </div>

                {extractionNote && (
                  <p className="rounded-xl bg-[#FDF9FC] border border-[#F7D6E6] px-3.5 py-2.5 text-xs text-[#5B5561]">
                    {extractionNote}
                  </p>
                )}

                {suggestions && suggestions.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#18151C]">
                      Suggested skills — tick the ones to merge
                    </p>
                    {suggestions.map((suggestion) => {
                      const alreadyAdded = skills.some(
                        (s) => s.skillName === suggestion.skillName
                      );
                      const checked =
                        alreadyAdded || selectedSuggestions.has(suggestion.skillName);
                      return (
                        <label
                          key={suggestion.skillName}
                          className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-xs ${
                            alreadyAdded
                              ? 'border-[#EEE9EF] bg-[#FAF8FA] text-[#77717D]'
                              : 'border-[#E0D6F8] bg-white text-[#18151C] cursor-pointer'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={alreadyAdded}
                            onChange={(e) =>
                              setSelectedSuggestions((prev) => {
                                const next = new Set(prev);
                                if (e.target.checked) next.add(suggestion.skillName);
                                else next.delete(suggestion.skillName);
                                return next;
                              })
                            }
                            className="mt-0.5 accent-primary"
                          />
                          <span>
                            <strong>{suggestion.skillName}</strong> · {suggestion.criticality} ·
                            proficiency {suggestion.requiredProficiency} · matched “
                            {suggestion.matchedKeywords[0]}”
                            {alreadyAdded && ' · already in your list (kept as-is)'}
                          </span>
                        </label>
                      );
                    })}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleMergeSuggestions}
                        className="rounded-full bg-[#18151C] text-white px-4 py-2 text-xs font-medium cursor-pointer"
                      >
                        Merge selected into my skills
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSuggestions(null);
                          setSelectedSuggestions(new Set());
                          setExtractionNote('Suggestions discarded — your skill list was left unchanged.');
                        }}
                        className="rounded-full border border-[#EEE9EF] bg-white px-4 py-2 text-xs font-medium text-[#18151C] cursor-pointer"
                      >
                        Discard suggestions
                      </button>
                      <span className="text-[11px] text-[#77717D]">
                        Merging keeps your existing skills and settings; weights are
                        rescaled to total 100%.
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-[#FAF8FA] border border-[#EEE9EF] px-4 py-3 text-xs text-[#5B5561] space-y-1">
                <p>
                  <strong className="text-[#18151C]">How weights work:</strong> each
                  skill’s weight is its share of the demo compatibility estimate, so
                  weights must total exactly 100%. A 40% skill counts twice as much as
                  a 20% skill. Required proficiency (10–100) is the level a student’s
                  self-reported skill is compared against.
                </p>
                <p>
                  Configure at least 3 skills, including at least 1 Must-have. No
                  duplicate skills.
                </p>
              </div>

              {/* Add Skill Row */}
              <div className="flex gap-2">
                <select
                  aria-label="Select skill to add"
                  value={addSkillName}
                  onChange={(e) => setAddSkillName(e.target.value)}
                  className="flex-1 rounded-xl border border-[#EEE9EF] bg-[#FAF8FA] px-3 py-2 text-xs text-[#18151C]"
                >
                  <option value="">Add skill requirement...</option>
                  {CANONICAL_SKILLS.filter(
                    (cs) => !skills.some((s) => s.skillName === cs.name)
                  ).map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddSkill}
                  disabled={!addSkillName}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#18151C] text-white px-4 py-2 text-xs font-medium disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>

              {/* Editable Skills Table */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#77717D]">Configured Skills ({skills.length})</span>
                  <span className="flex items-center gap-2">
                    <span
                      aria-live="polite"
                      className={
                        totalWeight === 100
                          ? 'font-semibold text-[#047857]'
                          : 'font-semibold text-[#B91C1C]'
                      }
                    >
                      Total weight: {totalWeight}% / 100%
                    </span>
                    {totalWeight !== 100 && skills.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSkills((prev) => normalizeWeights(prev))}
                        className="rounded-full border border-[#F7D6E6] bg-[#FCE4EF] px-3 py-1 font-medium text-[#B83B7B] cursor-pointer"
                      >
                        Normalize to 100%
                      </button>
                    )}
                  </span>
                </div>

                {skills.map((req, idx) => (
                  <div
                    key={req.skillName}
                    className="rounded-xl border border-[#EEE9EF] bg-white p-3 grid sm:grid-cols-12 gap-2.5 items-center"
                  >
                    <span className="sm:col-span-4 text-sm font-medium text-[#18151C]">
                      {req.skillName}
                    </span>

                    <div className="sm:col-span-3">
                      <label
                        htmlFor={`skill-prof-${idx}`}
                        className="block text-[10px] text-[#77717D]"
                      >
                        Required proficiency (10–100)
                      </label>
                      <input
                        id={`skill-prof-${idx}`}
                        type="number"
                        inputMode="numeric"
                        min={10}
                        max={100}
                        value={Number.isFinite(req.requiredProficiency) ? req.requiredProficiency : ''}
                        aria-invalid={
                          attemptedSteps.has(2) &&
                          (req.requiredProficiency < 10 || req.requiredProficiency > 100)
                        }
                        aria-describedby={showError('skills', 2) ? 'skills-error' : undefined}
                        onChange={(e) => {
                          const val = Number.parseInt(e.target.value, 10);
                          setSkills((prev) =>
                            prev.map((s, i) =>
                              i === idx
                                ? { ...s, requiredProficiency: Number.isFinite(val) ? val : 0 }
                                : s
                            )
                          );
                        }}
                        className="w-full rounded-lg border border-[#EEE9EF] px-2 py-1 text-xs"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`skill-weight-${idx}`}
                        className="block text-[10px] text-[#77717D]"
                      >
                        Weight %
                      </label>
                      <input
                        id={`skill-weight-${idx}`}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={100}
                        value={Number.isFinite(req.weight) ? req.weight : ''}
                        aria-invalid={
                          attemptedSteps.has(2) && (req.weight < 1 || req.weight > 100)
                        }
                        aria-describedby={showError('skills', 2) ? 'skills-error' : undefined}
                        onChange={(e) => {
                          const val = Number.parseInt(e.target.value, 10);
                          setSkills((prev) =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, weight: Number.isFinite(val) ? val : 0 } : s
                            )
                          );
                        }}
                        className="w-full rounded-lg border border-[#EEE9EF] px-2 py-1 text-xs"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <select
                        aria-label={`Criticality for ${req.skillName}`}
                        value={req.criticality}
                        onChange={(e) => {
                          const val = e.target.value as 'Must-have' | 'Nice-to-have';
                          setSkills((prev) =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, criticality: val } : s
                            )
                          );
                        }}
                        className="w-full rounded-lg border border-[#EEE9EF] px-2 py-1 text-xs"
                      >
                        <option value="Must-have">Must-have</option>
                        <option value="Nice-to-have">Nice-to-have</option>
                      </select>
                    </div>

                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setSkills((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label={`Remove ${req.skillName}`}
                        className="text-[#77717D] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
                {fieldError('skills', 2)}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-full border border-[#EEE9EF] px-5 py-2 text-xs font-medium text-[#18151C] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="rounded-full bg-[#18151C] text-white px-6 py-2.5 text-sm font-medium cursor-pointer"
                >
                  Next: Outcomes
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <label htmlFor="proj-outcomes" className="block text-xs font-medium text-[#4C4752] mb-1">
                  Expected Deliverables (one per line) *
                </label>
                <textarea
                  id="proj-outcomes"
                  rows={4}
                  value={outcomesText}
                  aria-invalid={Boolean(showError('outcomes', 3))}
                  aria-describedby={showError('outcomes', 3) ? 'outcomes-error' : 'outcomes-hint'}
                  onChange={(e) => setOutcomesText(e.target.value)}
                  onBlur={() => markTouched('outcomes')}
                  className={inputClass(Boolean(showError('outcomes', 3)))}
                />
                <p id="outcomes-hint" className="text-[11px] text-[#77717D] mt-1">
                  At least one deliverable, up to 8, each 5–140 characters.
                </p>
                {fieldError('outcomes', 3)}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="proj-type" className="block text-xs font-medium text-[#4C4752] mb-1">
                    Project Type
                  </label>
                  <select
                    id="proj-type"
                    value={projectType}
                    onChange={(e) =>
                      setProjectType(
                        e.target.value as
                          | 'Capstone Project'
                          | 'Industry Internship'
                          | 'Applied Research'
                      )
                    }
                    className="w-full rounded-xl border border-[#EEE9EF] bg-[#FAF8FA] px-3 py-2.5 text-sm text-[#18151C]"
                  >
                    <option value="Capstone Project">Capstone Project</option>
                    <option value="Industry Internship">Industry Internship</option>
                    <option value="Applied Research">Applied Research</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="proj-level" className="block text-xs font-medium text-[#4C4752] mb-1">
                    Preferred Student Level
                  </label>
                  <select
                    id="proj-level"
                    value={preferredLevel}
                    onChange={(e) =>
                      setPreferredLevel(
                        e.target.value as
                          | '3rd Year+'
                          | 'Final Year'
                          | 'Open to All Engineering Years'
                      )
                    }
                    className="w-full rounded-xl border border-[#EEE9EF] bg-[#FAF8FA] px-3 py-2.5 text-sm text-[#18151C]"
                  >
                    <option value="3rd Year+">3rd Year+</option>
                    <option value="Final Year">Final Year</option>
                    <option value="Open to All Engineering Years">
                      Open to All Engineering Years
                    </option>
                  </select>
                </div>
              </div>

              <div className="rounded-xl bg-[#FAF8FA] border border-[#EEE9EF] p-4 space-y-2 text-xs text-[#5B5561]">
                <p className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    Publishing saves this challenge to local demo storage, where it
                    appears in student and faculty discovery with a demo difficulty
                    estimate and 5 default milestones spread across your chosen
                    duration. Nothing is sent to a server.
                  </span>
                </p>
                <ul className="space-y-1 pl-6">
                  {(
                    [
                      { num: 1, label: 'Basic details' },
                      { num: 2, label: `Skills (${skills.length}, weights ${totalWeight}%)` },
                      { num: 3, label: `Outcomes (${outcomes.length} deliverables)` },
                    ] as { num: Step; label: string }[]
                  ).map((item) => (
                    <li key={item.num} className="flex items-center gap-2">
                      <span aria-hidden="true">{stepValid(item.num) ? '✓' : '✗'}</span>
                      <span>
                        {item.label}
                        {stepValid(item.num) ? ' — ready' : ' — needs attention'}
                      </span>
                      {!stepValid(item.num) && (
                        <button
                          type="button"
                          onClick={() => goToStep(item.num)}
                          className="font-medium text-[#B83B7B] underline cursor-pointer"
                        >
                          Fix
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="rounded-full border border-[#EEE9EF] px-5 py-2 text-xs font-medium text-[#18151C] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  aria-disabled={!allValid}
                  className={`rounded-full text-white px-6 py-2.5 text-sm font-medium pill-shadow cursor-pointer ${
                    allValid
                      ? 'bg-primary hover:bg-primary-hover'
                      : 'bg-[#D8B7CB] hover:bg-primary-hover'
                  }`}
                >
                  Save & Publish Project (Demo)
                </button>
              </div>
              {!allValid && (
                <p className="text-[11px] text-[#77717D] text-right">
                  Publishing stays blocked until every section above is valid.
                </p>
              )}
            </div>
          )}
        </form>
      </div>
    </WorkspaceLayout>
  );
}
