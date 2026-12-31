import {
  Activity,
  ArrowRight,
  FolderKanban,
  PlusCircle,
  Clock,
  UserCheck,
  Users,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { MetricCard } from '../../components/common/MetricCard';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import { ProjectCard } from '../../components/projects/ProjectCard';
import { useDemo } from '../../context/DemoContext';
import { calculateProjectDifficulty } from '../../utils/projectDifficulty';

export function CompanyDashboardPage() {
  const { state, activeCompany, setActiveCompanyId } = useDemo();

  const companyProjects = useMemo(
    () => state.projects.filter((p) => p.companyId === activeCompany.id),
    [state.projects, activeCompany.id]
  );

  const companyProjectIds = useMemo(
    () => new Set(companyProjects.map((p) => p.id)),
    [companyProjects]
  );

  const companyApps = useMemo(
    () => state.applications.filter((a) => companyProjectIds.has(a.projectId)),
    [state.applications, companyProjectIds]
  );

  const shortlistedCount = companyApps.filter(
    (a) => a.status === 'Shortlisted' || a.status === 'Selected'
  ).length;
  const inProgressCount = companyProjects.filter((p) => p.status === 'Active').length;

  return (
    <WorkspaceLayout role="company">
      <div className="space-y-8">
        {/* Header */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <Badge tone="lavender">Company Overview</Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-2">
              {activeCompany.name}
            </h1>
            <p className="text-sm text-muted mt-1">
              {activeCompany.industry} · {activeCompany.location} · Synthetic demo company
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Demo identity switcher: switch demo company"
              value={activeCompany.id}
              onChange={(e) => setActiveCompanyId(e.target.value)}
              className="rounded-xl border border-line bg-white px-3 py-2 text-xs font-medium text-ink"
            >
              {state.companies.map((c) => (
                <option key={c.id} value={c.id}>
                  Demo: {c.name}
                </option>
              ))}
            </select>

            <Link
              to="/company/projects/new"
              className="inline-flex items-center gap-2 rounded-full bg-primary hover:bg-primary-hover text-white px-5 py-2.5 text-sm font-medium pill-shadow"
            >
              <PlusCircle className="w-4 h-4" />
              Post a Project
            </Link>
          </div>
        </section>

        <p className="demo-note" role="note">
          <strong className="text-ink">Demo workspace.</strong> Metrics below count
          synthetic local data only. Next action: review applicants on a brief, or
          post a new sample project.
        </p>

        {/* Summary Metrics */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            label="Published Projects"
            value={String(companyProjects.length)}
            icon={FolderKanban}
            toneClass="bg-primary-soft text-primary-hover"
          />
          <MetricCard
            label="Total Applicants"
            value={String(companyApps.length)}
            icon={Users}
            toneClass="bg-lavender-soft text-lavender-ink"
          />
          <MetricCard
            label="Shortlisted / Selected"
            value={String(shortlistedCount)}
            icon={UserCheck}
            toneClass="bg-success-soft text-success"
          />
          <MetricCard
            label="Projects in Progress"
            value={String(inProgressCount)}
            icon={Clock}
            toneClass="bg-primary-blush text-primary-hover"
          />
        </section>

        {/* Projects + Activity */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-ink">
                Your Industry Challenges
              </h2>
              <Link
                to="/company/projects"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                Manage all
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {companyProjects.length === 0 ? (
              <div className="empty-state">
                <p className="font-display text-base font-semibold text-ink">No projects for this demo company</p>
                <p className="mt-1 text-sm text-muted">Post a sample brief to see applicant and milestone workflows.</p>
                <Link to="/company/projects/new" className="btn-primary mt-4 px-5 py-2 text-xs">Post a project</Link>
              </div>
            ) : (
            <div className="grid gap-4">
              {companyProjects.map((project) => {
                const diff = calculateProjectDifficulty(project, state.students);
                const appCount = state.applications.filter(
                  (a) => a.projectId === project.id
                ).length;

                return (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    company={activeCompany}
                    difficulty={diff}
                    applicantCount={appCount}
                    to={`/company/projects/${project.id}`}
                    ctaLabel="Manage Project"
                  />
                );
              })}
            </div>
            )}
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              <h2 className="font-display text-xl font-semibold text-ink">
                Recent Activity
              </h2>
            </div>

            <div className="card-surface rounded-2xl p-5 space-y-3">
              {state.activityFeed.length === 0 && (
                <p className="text-sm text-muted">No demo activity yet.</p>
              )}
              {state.activityFeed.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-surface-muted border border-line p-3 text-xs"
                >
                  <p className="text-ink">
                    <span className="font-semibold">{item.actor}</span> {item.action}{' '}
                    <span className="font-medium text-primary">{item.target}</span>
                  </p>
                  <p className="text-[11px] text-muted mt-1">{item.timestamp}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </WorkspaceLayout>
  );
}
