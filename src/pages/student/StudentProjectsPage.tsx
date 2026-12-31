import { LayoutGrid, List, Search, SlidersHorizontal, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import { ProjectCard } from '../../components/projects/ProjectCard';
import { useDemo } from '../../context/DemoContext';
import { CANONICAL_SKILLS } from '../../data/demoSkills';
import type { DifficultyTier, ProjectDomain } from '../../types/domain';
import { calculateProjectDifficulty } from '../../utils/projectDifficulty';
import { evaluateStudentProjectCompatibility } from '../../utils/skillMatching';

const DOMAIN_OPTIONS: Array<'All' | ProjectDomain> = [
  'All',
  'AI & Computer Vision',
  'Energy & IoT',
  'Industrial Automation',
  'Data & Retail Analytics',
  'Supply Chain & Optimization',
  'EdTech & Accessibility',
];

export function StudentProjectsPage() {
  const { state, activeStudent } = useDemo();
  const [searchParams] = useSearchParams();

  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
  const [domainFilter, setDomainFilter] = useState<'All' | ProjectDomain>('All');
  const [skillFilter, setSkillFilter] = useState<string>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyTier>('All');
  const [sortBy, setSortBy] = useState<'compatibility' | 'difficulty' | 'duration'>(
    'compatibility'
  );
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');

  const companyMap = useMemo(
    () => new Map(state.companies.map((c) => [c.id, c])),
    [state.companies]
  );

  const appByProjectId = useMemo(
    () =>
      new Map(
        state.applications
          .filter((a) => a.studentId === activeStudent.id)
          .map((a) => [a.projectId, a])
      ),
    [state.applications, activeStudent.id]
  );

  const enrichedProjects = useMemo(() => {
    const q = query.trim().toLowerCase();

    return state.projects
      .map((project) => ({
        project,
        company: companyMap.get(project.companyId),
        compat: evaluateStudentProjectCompatibility(activeStudent, project),
        difficulty: calculateProjectDifficulty(project, state.students),
      }))
      .filter(({ project, company, difficulty }) => {
        if (domainFilter !== 'All' && project.domain !== domainFilter) return false;
        if (difficultyFilter !== 'All' && difficulty.tier !== difficultyFilter) return false;
        if (
          skillFilter !== 'All' &&
          !project.requiredSkills.some((r) => r.skillName === skillFilter)
        ) {
          return false;
        }
        if (!q) return true;
        return (
          project.title.toLowerCase().includes(q) ||
          project.summary.toLowerCase().includes(q) ||
          project.domain.toLowerCase().includes(q) ||
          (company?.name.toLowerCase().includes(q) ?? false) ||
          project.requiredSkills.some((r) => r.skillName.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'compatibility') {
          return b.compat.compatibilityScore - a.compat.compatibilityScore;
        }
        if (sortBy === 'difficulty') {
          return a.difficulty.score - b.difficulty.score;
        }
        return a.project.durationWeeks - b.project.durationWeeks;
      });
  }, [
    state.projects,
    state.students,
    companyMap,
    activeStudent,
    query,
    domainFilter,
    difficultyFilter,
    skillFilter,
    sortBy,
  ]);

  const resetFilters = () => {
    setQuery('');
    setDomainFilter('All');
    setSkillFilter('All');
    setDifficultyFilter('All');
    setSortBy('compatibility');
  };

  return (
    <WorkspaceLayout role="student">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Badge tone="lavender">Project Discovery</Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-2">
              Explore Industry Challenges
            </h1>
            <p className="text-sm text-muted mt-1">
              Demo match estimates for <strong className="text-ink">{activeStudent.name}</strong> from self-reported skills, plus project-level difficulty.
            </p>
          </div>

          <div className="flex items-center gap-1.5 rounded-full bg-white border border-line p-1 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setLayout('grid')}
              aria-label="Grid view"
              aria-pressed={layout === 'grid'}
              className={`rounded-full p-2 transition-colors cursor-pointer ${
                layout === 'grid'
                  ? 'bg-primary-soft text-primary-hover'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayout('list')}
              aria-label="List view"
              aria-pressed={layout === 'list'}
              className={`rounded-full p-2 transition-colors cursor-pointer ${
                layout === 'list'
                  ? 'bg-primary-soft text-primary-hover'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="card-surface rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="md:col-span-5">
              <label htmlFor="project-search" className="field-label">Search sample briefs</label>
              <div className="relative">
              <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="project-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by project, company, or skill..."
                className="field pl-10"
              />
              </div>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="skill-filter" className="field-label">Skill</label>
              <select
                id="skill-filter"
                value={skillFilter}
                onChange={(e) => setSkillFilter(e.target.value)}
                className="field"
              >
                <option value="All">All Skills</option>
                {CANONICAL_SKILLS.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="difficulty-filter" className="field-label">Difficulty</label>
              <select
                id="difficulty-filter"
                value={difficultyFilter}
                onChange={(e) =>
                  setDifficultyFilter(e.target.value as 'All' | DifficultyTier)
                }
                className="field"
              >
                <option value="All">All Difficulty</option>
                <option value="Low">Low (0–39)</option>
                <option value="Medium">Medium (40–69)</option>
                <option value="High">High (70–100)</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label htmlFor="sort-projects" className="field-label">
                <SlidersHorizontal aria-hidden="true" className="mr-1 inline h-3.5 w-3.5" />
                Sort
              </label>
              <select
                id="sort-projects"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as 'compatibility' | 'difficulty' | 'duration'
                  )
                }
                className="field"
              >
                <option value="compatibility">Highest demo match estimate</option>
                <option value="difficulty">Lowest difficulty</option>
                <option value="duration">Shortest duration</option>
              </select>
            </div>
          </div>

          {/* Domain Chips */}
          <p id="domain-filter-label" className="field-label">Domain</p>
          <div role="group" aria-labelledby="domain-filter-label" className="flex items-center gap-2 overflow-x-auto pb-1">
            {DOMAIN_OPTIONS.map((dom) => (
              <button
                key={dom}
                type="button"
                onClick={() => setDomainFilter(dom)}
                aria-pressed={domainFilter === dom}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  domainFilter === dom
                    ? 'bg-ink text-white'
                    : 'bg-surface-muted border border-line text-body hover:bg-primary-soft hover:text-primary-hover'
                }`}
              >
                {dom}
              </button>
            ))}
          </div>
        </div>

        {/* Result Count */}
        {(query.trim() || domainFilter !== 'All' || skillFilter !== 'All' || difficultyFilter !== 'All') && (
          <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
            <span className="text-xs font-semibold text-body">Active filters:</span>
            {query.trim() && (
              <button type="button" onClick={() => setQuery('')} className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary-hover hover:bg-primary-blush">
                Search: {query.trim()} <X aria-hidden="true" className="h-3 w-3" /><span className="sr-only">Remove search filter</span>
              </button>
            )}
            {domainFilter !== 'All' && (
              <button type="button" onClick={() => setDomainFilter('All')} className="inline-flex items-center gap-1 rounded-full bg-lavender-soft px-3 py-1 text-xs font-semibold text-lavender-ink hover:underline">
                {domainFilter} <X aria-hidden="true" className="h-3 w-3" /><span className="sr-only">Remove domain filter</span>
              </button>
            )}
            {skillFilter !== 'All' && (
              <button type="button" onClick={() => setSkillFilter('All')} className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary-hover hover:bg-primary-blush">
                Skill: {skillFilter} <X aria-hidden="true" className="h-3 w-3" /><span className="sr-only">Remove skill filter</span>
              </button>
            )}
            {difficultyFilter !== 'All' && (
              <button type="button" onClick={() => setDifficultyFilter('All')} className="inline-flex items-center gap-1 rounded-full bg-lavender-soft px-3 py-1 text-xs font-semibold text-lavender-ink hover:underline">
                Difficulty: {difficultyFilter} <X aria-hidden="true" className="h-3 w-3" /><span className="sr-only">Remove difficulty filter</span>
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span role="status" aria-live="polite">
            Showing {enrichedProjects.length} of {state.projects.length} sample industry projects
          </span>
          {(query || domainFilter !== 'All' || skillFilter !== 'All' || difficultyFilter !== 'All') && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-medium text-primary hover:underline cursor-pointer"
            >
              Clear all filters
            </button>
          )}
        </div>

        {/* Results */}
        {enrichedProjects.length === 0 ? (
          <div className="empty-state space-y-3">
            <p className="font-display text-lg font-semibold text-ink">
              No matching projects found
            </p>
            <p className="text-sm text-muted">
              Try clearing one of your skill or domain filters to broaden your matches.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-full bg-primary text-white px-5 py-2 text-xs font-medium cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div
            className={
              layout === 'grid' ? 'grid gap-5 md:grid-cols-2' : 'flex flex-col gap-4'
            }
          >
            {enrichedProjects.map(({ project, company, compat, difficulty }) => (
              <ProjectCard
                key={project.id}
                project={project}
                company={company}
                compatibilityScore={compat.compatibilityScore}
                compatibilityLabel="match"
                difficulty={difficulty}
                applicationStatus={appByProjectId.get(project.id)?.status}
                to={`/student/projects/${project.id}`}
                layout={layout}
              />
            ))}
          </div>
        )}
      </div>
    </WorkspaceLayout>
  );
}
