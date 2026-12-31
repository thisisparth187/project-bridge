import { Calendar, CheckCircle2, Circle, Clock, Pencil } from 'lucide-react';
import { useState } from 'react';
import type { Milestone, MilestoneStatus } from '../../types/domain';
import { useDemo, type MilestonePatch } from '../../context/DemoContext';
import { Badge } from '../common/Badge';
import { getMilestoneStatusTone } from '../../utils/badgeTones';
import { ProgressBar } from '../common/ProgressBar';

interface ProjectProgressPanelProps {
  milestones: Milestone[];
  editable?: boolean;
  onUpdateStatus?: (milestoneId: string, status: MilestoneStatus) => void;
  onUpdateMilestone?: (milestoneId: string, patch: MilestonePatch) => boolean;
}

const STATUS_OPTIONS: MilestoneStatus[] = ['Not Started', 'In Progress', 'Completed'];

interface MilestoneDraft {
  title: string;
  dueDate: string;
  status: MilestoneStatus;
}

export function ProjectProgressPanel({
  milestones,
  editable = false,
  onUpdateStatus,
  onUpdateMilestone,
}: ProjectProgressPanelProps) {
  const { updateMilestone } = useDemo();
  const applyPatch = onUpdateMilestone ?? updateMilestone;

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<MilestoneDraft | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);

  const ordered = [...milestones].sort((a, b) => a.order - b.order);
  const completedCount = ordered.filter((m) => m.status === 'Completed').length;
  const inProgressItem = ordered.find((m) => m.status === 'In Progress');

  // Give half credit for In Progress milestones so progress feels responsive.
  // Recomputed from milestone statuses on every render, so edits reflect at once.
  const weightedPoints = ordered.reduce(
    (sum, m) => sum + (m.status === 'Completed' ? 1 : m.status === 'In Progress' ? 0.5 : 0),
    0
  );
  const progressPercent =
    ordered.length > 0 ? Math.round((weightedPoints / ordered.length) * 100) : 0;

  const currentPhase =
    completedCount === ordered.length && ordered.length > 0
      ? 'Completed'
      : inProgressItem?.title ?? ordered.find((m) => m.status === 'Not Started')?.title ?? 'Kickoff';

  const startEditing = (ms: Milestone) => {
    setEditingId(ms.id);
    setDraft({ title: ms.title, dueDate: ms.dueDate, status: ms.status });
    setDraftError(null);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setDraft(null);
    setDraftError(null);
  };

  const saveEditing = (ms: Milestone) => {
    if (!draft) return;
    const title = draft.title.trim();
    if (title.length < 3 || title.length > 80) {
      setDraftError('Title must be 3–80 characters.');
      return;
    }
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(draft.dueDate) ||
      Number.isNaN(new Date(`${draft.dueDate}T00:00:00`).getTime())
    ) {
      setDraftError('Pick a valid due date.');
      return;
    }
    const ok = applyPatch(ms.id, { title, dueDate: draft.dueDate, status: draft.status });
    if (ok) {
      cancelEditing();
    } else {
      setDraftError('That change was not saved. Check the values and try again.');
    }
  };

  return (
    <div className="card-surface rounded-2xl p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#77717D]">
            Project Progress
          </p>
          <h3 className="font-display text-lg font-semibold text-[#18151C] mt-0.5">
            Current Phase: {currentPhase}
          </h3>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="font-display text-2xl font-bold text-[#18151C]">
              {progressPercent}%
            </p>
            <p className="text-xs text-[#77717D]">
              {completedCount} of {ordered.length} milestones done
            </p>
          </div>
        </div>
      </div>

      <ProgressBar value={progressPercent} label="Project milestone completion" />

      {ordered.length === 0 ? (
        <p className="text-sm text-[#77717D]">No milestones configured for this project yet.</p>
      ) : (
        <div className="space-y-2.5">
          {ordered.map((ms) => {
            const Icon =
              ms.status === 'Completed'
                ? CheckCircle2
                : ms.status === 'In Progress'
                  ? Clock
                  : Circle;
            const iconColor =
              ms.status === 'Completed'
                ? 'text-emerald-600'
                : ms.status === 'In Progress'
                  ? 'text-primary'
                  : 'text-[#B5AFBC]';
            const isEditing = editable && editingId === ms.id && draft !== null;

            return (
              <div
                key={ms.id}
                className="rounded-xl border border-[#EEE9EF] bg-[#FAF8FA]/70 px-4 py-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-[#18151C]">
                          {ms.order}. {ms.title}
                        </span>
                        <Badge tone={getMilestoneStatusTone(ms.status)}>{ms.status}</Badge>
                      </div>
                      <p className="text-xs text-[#77717D] mt-0.5">{ms.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-7 sm:pl-0">
                    <span className="inline-flex items-center gap-1 text-xs text-[#77717D]">
                      <Calendar className="w-3.5 h-3.5" />
                      {ms.dueDate}
                    </span>

                    {editable && !isEditing && (
                      <>
                        {onUpdateStatus && (
                          <select
                            aria-label={`Update status for ${ms.title}`}
                            value={ms.status}
                            onChange={(e) =>
                              onUpdateStatus(ms.id, e.target.value as MilestoneStatus)
                            }
                            className="rounded-lg border border-[#EEE9EF] bg-white px-2.5 py-1 text-xs font-medium text-[#18151C] focus:border-primary focus:outline-none"
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        )}
                        <button
                          type="button"
                          onClick={() => startEditing(ms)}
                          aria-label={`Edit milestone ${ms.title}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#EEE9EF] bg-white px-2.5 py-1 text-xs font-medium text-[#18151C] hover:bg-[#FCE4EF] cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isEditing && (
                  <div className="mt-3 ml-7 space-y-3 rounded-xl border border-[#F7D6E6] bg-white p-3">
                    <div className="grid sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-1">
                        <label
                          htmlFor={`ms-title-${ms.id}`}
                          className="block text-[11px] font-medium text-[#4C4752] mb-1"
                        >
                          Title
                        </label>
                        <input
                          id={`ms-title-${ms.id}`}
                          type="text"
                          value={draft.title}
                          maxLength={90}
                          aria-invalid={Boolean(draftError)}
                          aria-describedby={draftError ? `ms-error-${ms.id}` : undefined}
                          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                          className="w-full rounded-lg border border-[#EEE9EF] bg-[#FAF8FA] px-2.5 py-1.5 text-xs text-[#18151C] focus:bg-white focus:border-primary focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`ms-due-${ms.id}`}
                          className="block text-[11px] font-medium text-[#4C4752] mb-1"
                        >
                          Due date
                        </label>
                        <input
                          id={`ms-due-${ms.id}`}
                          type="date"
                          value={draft.dueDate}
                          aria-invalid={Boolean(draftError)}
                          aria-describedby={draftError ? `ms-error-${ms.id}` : undefined}
                          onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })}
                          className="w-full rounded-lg border border-[#EEE9EF] bg-[#FAF8FA] px-2.5 py-1.5 text-xs text-[#18151C] focus:bg-white focus:border-primary focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`ms-status-${ms.id}`}
                          className="block text-[11px] font-medium text-[#4C4752] mb-1"
                        >
                          Status
                        </label>
                        <select
                          id={`ms-status-${ms.id}`}
                          value={draft.status}
                          onChange={(e) =>
                            setDraft({ ...draft, status: e.target.value as MilestoneStatus })
                          }
                          className="w-full rounded-lg border border-[#EEE9EF] bg-[#FAF8FA] px-2.5 py-1.5 text-xs text-[#18151C] focus:bg-white focus:border-primary focus:outline-none"
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    {draftError && (
                      <p id={`ms-error-${ms.id}`} role="alert" className="text-xs text-[#B91C1C]">
                        {draftError}
                      </p>
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => saveEditing(ms)}
                        className="rounded-full bg-[#18151C] text-white px-4 py-1.5 text-xs font-medium cursor-pointer"
                      >
                        Save milestone
                      </button>
                      <button
                        type="button"
                        onClick={cancelEditing}
                        className="rounded-full border border-[#EEE9EF] px-4 py-1.5 text-xs font-medium text-[#18151C] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <span className="text-[11px] text-[#77717D]">
                        Saved to local demo storage.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
