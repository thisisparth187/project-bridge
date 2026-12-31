import { ArrowRight, Award, CheckSquare, Compass, FolderKanban, UserCheck } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { MetricCard } from '../../components/common/MetricCard';
import { ProgressBar } from '../../components/common/ProgressBar';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import { ProjectCard } from '../../components/projects/ProjectCard';
import { useDemo } from '../../context/DemoContext';
import { calculateProjectDifficulty } from '../../utils/projectDifficulty';
import { evaluateStudentProjectCompatibility } from '../../utils/skillMatching';

export function StudentDashboardPage() {
  const { state, activeStudent, setActiveStudentId } = useDemo();

  const companyMap = useMemo(
    () => new Map(state.companies.map((c) => [c.id, c])),
    [state.companies]
  );

  const myApplications = useMemo(
    () => state.applications.filter((a) => a.studentId === activeStudent.id),
    [state.applications, activeStudent.id]
  );

  const myTeams = useMemo(
    () =>
      state.teams.filter((t) =>
        t.members.some((m) => m.studentId === activeStudent.id)
      ),
    [state.teams, activeStudent.id]
  );

  const profileCompleteness = useMemo(() => {
    let score = 40;
    if (activeStudent.bio.trim().length > 20) score += 15;
    if (activeStudent.portfolioUrl.trim()) score += 15;
    if (activeStudent.skills.length >= 5) score += 20;
    else score += activeStudent.skills.length * 4;
    if (activeStudent.interests.length >= 2) score += 10;
    return Math.min(100, score);
  }, [activeStudent]);

  const rankedProjects = useMemo(() => {
    return state.projects
      .map((project) => ({
        project,
        compat: evaluateStudentProjectCompatibility(activeStudent, project),
        difficulty: calculateProjectDifficulty(project, state.students),
      }))
      .sort((a, b) => b.compat.compatibilityScore - a.compat.compatibilityScore)
      .slice(0, 4);
  }, [state.projects, state.students, activeStudent]);

  const appByProjectId = useMemo(
    () => new Map(myApplications.map((a) => [a.projectId, a])),
    [myApplications]
  );

  const topSkills = useMemo(
    () => [...activeStudent.skills].sort((a, b) => b.proficiency - a.proficiency).slice(0, 5),
    [activeStudent.skills]
  );

  const firstName = activeStudent.name.split(' ')[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const topMatch = rankedProjects[0];

  return (
    <WorkspaceLayout role="student">
      <div className="space-y-8">
        {/* Welcome Area */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <Badge tone="pink">Student Overview</Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-2">
              {greeting}, {firstName}.
            </h1>
            <p className="text-sm text-muted mt-1">
              Sample industry challenges matched to your self-reported skills. Scores are demo estimates.
            </p>
          </div>

          {/* Demo Student Switcher */}
          <div className="flex items-center gap-2 rounded-2xl bg-white border border-line px-3 py-2">
            <label
              htmlFor="demo-student-select"
              className="text-xs font-medium text-muted whitespace-nowrap"
            >
              Demo identity (switcher):
            </label>
            <select
              id="demo-student-select"
              value={activeStudent.id}
              onChange={(e) => setActiveStudentId(e.target.value)}
              className="min-w-0 max-w-[11rem] bg-transparent text-xs font-semibold text-ink cursor-pointer"
            >
              {state.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.year})
                </option>
              ))}
            </select>
          </div>
        </section>

        <p className="demo-note" role="note">
          <strong className="text-ink">Demo workspace.</strong> Data is synthetic and
          stored locally in this browser. The identity switcher above is for
          exploring the prototype, not a real account.
        </p>

        {/* Summary Metrics */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            label="Profile Completeness"
            value={`${profileCompleteness}%`}
            icon={UserCheck}
            toneClass="bg-primary-soft text-primary-hover"
          />
          <MetricCard
            label="Active Applications"
            value={String(myApplications.length)}
            icon={CheckSquare}
            toneClass="bg-lavender-soft text-lavender-ink"
          />
          <MetricCard
            label="Active Team Projects"
            value={String(myTeams.length)}
            icon={FolderKanban}
            toneClass="bg-primary-blush text-primary-hover"
          />
          <MetricCard
            label="Self-reported Skills"
            value={String(activeStudent.skills.length)}
            icon={Award}
            toneClass="bg-success-soft text-success"
          />
        </section>

        {/* Recommended Projects */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-ink">
                Recommended Projects
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Ranked by demo compatibility estimate from {activeStudent.name}'s self-reported skills
              </p>
            </div>
            <Link
              to="/student/projects"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Explore all
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {rankedProjects.length === 0 ? (
            <div className="empty-state">
              <p className="font-display text-base font-semibold text-ink">No sample projects yet</p>
              <p className="mt-1 text-sm text-muted">Add self-reported skills to your profile, then explore discovery.</p>
              <Link to="/student/projects" className="btn-primary mt-4 px-5 py-2 text-xs">Explore projects</Link>
            </div>
          ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {rankedProjects.map(({ project, compat, difficulty }) => (
              <ProjectCard
                key={project.id}
                project={project}
                company={companyMap.get(project.companyId)}
                compatibilityScore={compat.compatibilityScore}
                compatibilityLabel="match"
                difficulty={difficulty}
                applicationStatus={appByProjectId.get(project.id)?.status}
                to={`/student/projects/${project.id}`}
              />
            ))}
          </div>
          )}
        </section>

        {/* Bottom 2-Column Split: Skill Overview + Recommended Actions */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 card-surface rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">
                  Skill Overview
                </h2>
                <p className="text-xs text-muted">
                  Your highest self-reported proficiency areas used for demo match estimates
                </p>
              </div>
              <Link
                to="/student/profile"
                className="text-xs font-medium text-primary hover:underline"
              >
                Edit Skills
              </Link>
            </div>

            {topSkills.length === 0 ? (
              <p className="text-sm text-muted">No skills listed yet. <Link className="font-semibold text-primary hover:underline" to="/student/profile">Add self-reported skills</Link> to see demo match estimates.</p>
            ) : (
            <div className="space-y-3">
              {topSkills.map((sk) => (
                <div key={sk.skillName} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink">{sk.skillName}</span>
                    <span className="text-muted">{sk.proficiency}/100</span>
                  </div>
                  <ProgressBar value={sk.proficiency} label={`${sk.skillName} self-reported proficiency`} tone="pink" heightClass="h-2" />
                </div>
              ))}
            </div>
            )}
          </div>

          <div className="lg:col-span-5 card-surface rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-ink">
              Recommended Actions
            </h2>
            <div className="space-y-2.5">
              <Link
                to="/student/profile"
                className="block rounded-xl border border-line bg-surface-muted hover:bg-primary-soft/50 p-3.5 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-ink">
                    Add missing skills to your profile
                  </p>
                  <ArrowRight className="w-4 h-4 text-primary" />
                </div>
                <p className="text-xs text-muted mt-1">
                  Review gaps on a brief, then update self-reported skills if they have genuinely changed.
                </p>
              </Link>

              <Link
                to={topMatch ? `/student/projects/${topMatch.project.id}` : '/student/projects'}
                className="block rounded-xl border border-line bg-surface-muted hover:bg-lavender-soft/60 p-3.5 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-ink">
                    Inspect skill-gap & difficulty breakdown
                  </p>
                  <Compass className="w-4 h-4 text-lavender-ink" />
                </div>
                <p className="text-xs text-muted mt-1">
                  {topMatch ? `See why ${topMatch.project.title} has a ${topMatch.compat.compatibilityScore}% demo fit estimate for your profile.` : 'Explore projects matched to your profile.'}
                </p>
              </Link>

              <Link
                to="/student/teams"
                className="block rounded-xl border border-line bg-surface-muted hover:bg-primary-soft/50 p-3.5 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-ink">
                    Review suggested complementary teams
                  </p>
                  <ArrowRight className="w-4 h-4 text-primary" />
                </div>
                <p className="text-xs text-muted mt-1">
                  Pair with peers whose skills cover your missing project requirements.
                </p>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </WorkspaceLayout>
  );
}
