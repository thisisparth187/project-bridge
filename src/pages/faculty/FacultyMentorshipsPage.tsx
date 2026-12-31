import { Save, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import { ProjectProgressPanel } from '../../components/progress/ProjectProgressPanel';
import { useDemo } from '../../context/DemoContext';

export function FacultyMentorshipsPage() {
  const {
    state,
    activeFaculty,
    updateMilestoneStatus,
    updateMentorshipNote,
  } = useDemo();

  const pending = useMemo(
    () =>
      state.mentorshipRequests.filter(
        (mr) => mr.facultyId === activeFaculty.id && mr.status === 'Pending'
      ),
    [state.mentorshipRequests, activeFaculty.id]
  );
  const declined = useMemo(
    () =>
      state.mentorshipRequests.filter(
        (mr) => mr.facultyId === activeFaculty.id && mr.status === 'Declined'
      ),
    [state.mentorshipRequests, activeFaculty.id]
  );
  const accepted = useMemo(
    () =>
      state.mentorshipRequests.filter(
        (mr) => mr.facultyId === activeFaculty.id && mr.status === 'Accepted'
      ),
    [state.mentorshipRequests, activeFaculty.id]
  );

  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const projectMap = useMemo(
    () => new Map(state.projects.map((p) => [p.id, p])),
    [state.projects]
  );
  const companyMap = useMemo(
    () => new Map(state.companies.map((c) => [c.id, c])),
    [state.companies]
  );
  const studentMap = useMemo(
    () => new Map(state.students.map((s) => [s.id, s])),
    [state.students]
  );

  return (
    <WorkspaceLayout role="faculty">
      <div className="space-y-6">
        <div>
          <Badge tone="pink">Cohort Supervision</Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-2">
            My Mentorships
          </h1>
          <p className="text-sm text-muted mt-1">
            Active mentorships are listed first. Pending requests need a decision on your dashboard; declined requests are closed.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" aria-label="Mentorship status summary">
          <Badge tone="success">Active {accepted.length}</Badge>
          <Badge tone="warning">Pending {pending.length}</Badge>
          <Badge tone="danger">Declined {declined.length}</Badge>
          {pending.length > 0 && (
            <Link to="/faculty/dashboard" className="text-xs font-semibold text-primary hover:underline">
              Review pending requests
            </Link>
          )}
        </div>

        {accepted.length === 0 ? (
          <div className="empty-state space-y-3">
            <p className="font-display text-lg font-semibold text-ink">
              No active mentorships yet
            </p>
            <p className="text-sm text-muted">
              Accept a pending request or offer mentorship on a matching industry project.
            </p>
            <Link
              to="/faculty/projects"
              className="inline-block rounded-full bg-primary text-white px-5 py-2 text-xs font-medium"
            >
              Discover Projects
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {accepted.map((req) => {
              const project = projectMap.get(req.projectId);
              if (!project) return null;
              const company = companyMap.get(project.companyId);
              const teams = state.teams.filter((t) => t.projectId === project.id);
              const milestones = state.milestones.filter(
                (m) => m.projectId === project.id
              );
              const noteVal = noteDrafts[req.id] ?? req.note;

              return (
                <div key={req.id} className="space-y-4">
                  <div className="card-surface rounded-2xl p-5 sm:p-6 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone="success">Active Mentorship</Badge>
                          <Badge tone="lavender">{project.domain}</Badge>
                        </div>
                        <h2 className="font-display text-xl font-bold text-ink mt-2">
                          {project.title}
                        </h2>
                        <p className="text-xs text-muted mt-0.5">
                          {company?.name} · Duration: {project.durationLabel}
                        </p>
                      </div>
                    </div>

                    {/* Assigned Team Members */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" />
                        Student Team Members
                      </p>
                      {teams.length === 0 ? (
                        <p className="text-xs text-muted">
                          Team formation pending for this project.
                        </p>
                      ) : (
                        <div className="grid gap-2.5 sm:grid-cols-3">
                          {teams.flatMap((t) =>
                            t.members.map((m) => {
                              const stu = studentMap.get(m.studentId);
                              if (!stu) return null;
                              return (
                                <div
                                  key={`${t.id}-${m.studentId}`}
                                  className="rounded-xl border border-line bg-surface-muted p-3"
                                >
                                  <p className="text-sm font-medium text-ink">
                                    {stu.name}
                                  </p>
                                  <p className="text-xs text-primary font-medium">
                                    {m.suggestedRole}
                                  </p>
                                  <p className="text-[11px] text-muted mt-0.5">
                                    {stu.institution}
                                  </p>
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>

                    {/* Mentorship Note */}
                    <div className="space-y-2 pt-2 border-t border-line">
                      <label
                        htmlFor={`note-${req.id}`}
                        className="block text-xs font-medium text-body"
                      >
                        Faculty Mentorship Note
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          id={`note-${req.id}`}
                          type="text"
                          value={noteVal}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({
                              ...prev,
                              [req.id]: e.target.value,
                            }))
                          }
                          aria-invalid={noteVal.trim().length === 0}
                          aria-describedby={noteVal.trim().length === 0 ? `note-error-${req.id}` : undefined}
                          className="field flex-1"
                        />
                        <button
                          type="button"
                          disabled={noteVal.trim().length === 0 || noteVal === req.note}
                          title={
                            noteVal.trim().length === 0
                              ? 'Enter a note before saving'
                              : noteVal === req.note
                                ? 'No changes to save'
                                : undefined
                          }
                          onClick={() => updateMentorshipNote(req.id, noteVal.trim())}
                          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-ink text-white px-4 py-2 text-xs font-medium cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          Save Note
                        </button>
                      </div>
                      {noteVal.trim().length === 0 ? (
                        <p id={`note-error-${req.id}`} role="alert" className="field-error">
                          Mentorship note cannot be empty.
                        </p>
                      ) : noteVal !== req.note ? (
                        <p className="text-xs text-muted">Unsaved changes — saved locally in this demo when you press Save Note.</p>
                      ) : null}
                    </div>
                  </div>

                  {milestones.length > 0 && (
                    <ProjectProgressPanel
                      milestones={milestones}
                      editable
                      onUpdateStatus={updateMilestoneStatus}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {declined.length > 0 && (
          <section aria-labelledby="declined-mentorships" className="space-y-3">
            <h2 id="declined-mentorships" className="font-display text-lg font-semibold text-ink">
              Declined (closed)
            </h2>
            <ul className="space-y-2">
              {declined.map((req) => (
                <li key={req.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-muted px-4 py-3 text-sm text-muted">
                  <span>{projectMap.get(req.projectId)?.title ?? 'Sample project'}</span>
                  <Badge tone="danger">Declined</Badge>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </WorkspaceLayout>
  );
}
