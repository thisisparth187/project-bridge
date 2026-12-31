import { ArrowRight, Award, Check, Clock, Compass, GraduationCap, X } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { MetricCard } from '../../components/common/MetricCard';
import { getMentorshipStatusTone } from '../../utils/badgeTones';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import { useDemo } from '../../context/DemoContext';
import { matchFacultyToProject } from '../../utils/mentorMatching';

export function FacultyDashboardPage() {
  const {
    state,
    activeFaculty,
    setActiveFacultyId,
    respondToMentorshipRequest,
  } = useDemo();

  const myRequests = useMemo(
    () =>
      state.mentorshipRequests.filter(
        (mr) => mr.facultyId === activeFaculty.id
      ),
    [state.mentorshipRequests, activeFaculty.id]
  );

  const pendingRequests = myRequests.filter((mr) => mr.status === 'Pending');
  const activeMentorships = myRequests.filter((mr) => mr.status === 'Accepted');

  const projectMap = useMemo(
    () => new Map(state.projects.map((p) => [p.id, p])),
    [state.projects]
  );
  const companyMap = useMemo(
    () => new Map(state.companies.map((c) => [c.id, c])),
    [state.companies]
  );

  const matchingProjects = useMemo(() => {
    return state.projects
      .map((project) => {
        const match = matchFacultyToProject([activeFaculty], project)[0];
        return { project, match };
      })
      .filter((item) => item.match.compatibilityScore >= 35)
      .sort((a, b) => b.match.compatibilityScore - a.match.compatibilityScore);
  }, [state.projects, activeFaculty]);

  return (
    <WorkspaceLayout role="faculty">
      <div className="space-y-8">
        {/* Header */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <Badge tone="lavender">Faculty Overview</Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-2">
              {activeFaculty.name}
            </h1>
            <p className="text-sm text-muted mt-1">
              {activeFaculty.department} · {activeFaculty.institution} · Synthetic demo profile
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-2xl bg-white border border-line px-3 py-2">
            <label
              htmlFor="demo-faculty-select"
              className="text-xs font-medium text-muted"
            >
              Demo identity (switcher):
            </label>
            <select
              id="demo-faculty-select"
              value={activeFaculty.id}
              onChange={(e) => setActiveFacultyId(e.target.value)}
              className="bg-transparent text-xs font-semibold text-ink focus:outline-none cursor-pointer"
            >
              {state.faculty.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
        </section>

        <p className="demo-note" role="note">
          <strong className="text-ink">Demo workspace.</strong> Pending requests need
          a decision; accepted mentorships are active. Fit scores are estimates from
          listed expertise, not verified credentials.
        </p>

        {/* Summary Metrics */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            label="Expertise Areas"
            value={String(activeFaculty.expertise.length)}
            icon={Award}
            toneClass="bg-primary-soft text-primary-hover"
          />
          <MetricCard
            label="Active Mentorships"
            value={String(activeMentorships.length)}
            icon={GraduationCap}
            toneClass="bg-success-soft text-success"
          />
          <MetricCard
            label="Matching Projects"
            value={String(matchingProjects.length)}
            icon={Compass}
            toneClass="bg-lavender-soft text-lavender-ink"
          />
          <MetricCard
            label="Pending Requests"
            value={String(pendingRequests.length)}
            icon={Clock}
            toneClass="bg-warning-soft text-warning"
          />
        </section>

        {/* Pending Requests */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-ink">
              Pending Mentorship Requests ({pendingRequests.length})
            </h2>
            <Link
              to="/faculty/mentorships"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              View all mentorships
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {pendingRequests.length === 0 ? (
            <div className="card-surface rounded-2xl p-5 sm:p-6 text-sm text-muted">
              No pending mentorship requests at the moment. Explore{' '}
              <Link to="/faculty/projects" className="text-primary font-medium hover:underline">
                matching industry projects
              </Link>{' '}
              to join a cohort.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {pendingRequests.map((req) => {
                const project = projectMap.get(req.projectId);
                if (!project) return null;
                const company = companyMap.get(project.companyId);
                const match = matchFacultyToProject([activeFaculty], project)[0];

                return (
                  <div
                    key={req.id}
                    className="card-surface rounded-2xl border-l-4 border-l-amber-500 p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone={getMentorshipStatusTone(req.status)}>
                          {req.status}
                        </Badge>
                        <Badge tone="lavender">
                          {match.compatibilityScore}% demo expertise fit
                        </Badge>
                      </div>
                      <h3 className="font-display text-base font-semibold text-ink">
                        {project.title}
                      </h3>
                      <p className="text-xs text-muted">
                        {company?.name} · {project.domain}
                      </p>
                      <p className="text-xs text-body">{req.note}</p>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-line">
                      <button
                        type="button"
                        onClick={() => respondToMentorshipRequest(req.id, 'Accepted')}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-primary hover:bg-primary-hover text-white py-2 text-xs font-medium cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Accept Mentorship
                      </button>
                      <button
                        type="button"
                        onClick={() => respondToMentorshipRequest(req.id, 'Declined')}
                        className="inline-flex items-center justify-center gap-1 rounded-full border border-line hover:bg-danger-soft text-muted hover:text-danger px-4 py-2 text-xs font-medium cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Decline
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Top Expertise Matches */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-ink">
              Projects Matching Your Expertise
            </h2>
            <Link
              to="/faculty/projects"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Browse all
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {matchingProjects.length === 0 ? (
            <div className="empty-state">
              <p className="font-display text-base font-semibold text-ink">No expertise matches yet</p>
              <p className="mt-1 text-sm text-muted">Update your listed expertise or browse all sample projects.</p>
              <Link to="/faculty/expertise" className="btn-primary mt-4 px-5 py-2 text-xs">Update expertise</Link>
            </div>
          ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {matchingProjects.slice(0, 2).map(({ project, match }) => {
              const company = companyMap.get(project.companyId);
              return (
                <div key={project.id} className="card-surface rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted">
                      {company?.name} · {project.domain}
                    </span>
                    <Badge tone="pink">{match.compatibilityScore}% demo fit</Badge>
                  </div>
                  <h3 className="font-display text-base font-semibold text-ink">
                    {project.title}
                  </h3>
                  <p className="text-xs text-body">{match.explanation}</p>
                </div>
              );
            })}
          </div>
          )}
        </section>
      </div>
    </WorkspaceLayout>
  );
}
