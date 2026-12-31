import { Check, TriangleAlert, X } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import { Badge } from '../common/Badge';
import type { DifficultyBreakdown, Project } from '../../types/domain';

/** Shared dashboard widgets: one system across student/company/faculty. */

export function widgetMotionProps(reduceMotion: boolean | null, index: number) {
  return {
    initial: reduceMotion ? false : { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: reduceMotion ? 0 : 0.35,
      delay: reduceMotion ? 0 : index * 0.05,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  };
}

/** Fit-score ring widget: real score, animated arc, label not colour alone. */
export function FitRing({
  score,
  label = 'match',
}: {
  score: number;
  label?: string;
}) {
  const reduceMotion = useReducedMotion();
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const filled = (Math.min(100, Math.max(0, score)) / 100) * circumference;
  return (
    <div
      className="relative h-32 w-32 shrink-0"
      role="img"
      aria-label={`${label} score ${score} percent`}
    >
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="64" cy="64" r={radius} fill="none" stroke="var(--ground-2)" strokeWidth="12" />
        <m.circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="var(--brand)"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: reduceMotion ? circumference - filled : circumference }}
          animate={{ strokeDashoffset: circumference - filled }}
          transition={{ duration: reduceMotion ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[28px] font-semibold leading-none tracking-tight text-[var(--ink)] tabular-nums">
          {score}%
        </span>
        <span className="mt-1 text-[13px] font-medium text-[var(--ink-3)]">{label}</span>
      </div>
    </div>
  );
}

export function SkillRows({
  haveLabel = 'Has:',
  have,
  belowTarget = [],
  missingLabel = 'Missing:',
  missing = [],
  maxPerRow = 99,
}: {
  haveLabel?: string;
  have: string[];
  belowTarget?: string[];
  missingLabel?: string;
  missing?: string[];
  maxPerRow?: number;
}) {
  if (have.length === 0 && belowTarget.length === 0 && missing.length === 0) return null;
  return (
    <div className="space-y-2">
      {have.length > 0 && (
        <p className="flex flex-wrap items-center gap-1.5 text-sm">
          <span className="font-medium text-[var(--ink-2)]">{haveLabel}</span>
          {have.slice(0, maxPerRow).map((skill) => (
            <Badge key={skill} tone="success">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              {skill}
            </Badge>
          ))}
        </p>
      )}
      {belowTarget.length > 0 && (
        <p className="flex flex-wrap items-center gap-1.5 text-sm">
          <span className="font-medium text-[var(--ink-2)]">Below target:</span>
          {belowTarget.slice(0, maxPerRow).map((skill) => (
            <Badge key={skill} tone="warning">
              <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" />
              {skill}
            </Badge>
          ))}
        </p>
      )}
      {missing.length > 0 && (
        <p className="flex flex-wrap items-center gap-1.5 text-sm">
          <span className="font-medium text-[var(--ink-2)]">{missingLabel}</span>
          {missing.slice(0, maxPerRow).map((skill) => (
            <Badge key={skill} tone="danger">
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              {skill}
            </Badge>
          ))}
          {missing.length > maxPerRow && (
            <Badge tone="neutral">+{missing.length - maxPerRow} more</Badge>
          )}
        </p>
      )}
    </div>
  );
}

export function HowItWorks({ steps }: { steps: string[] }) {
  return (
    <ol className="mt-5 grid gap-3 text-sm text-[var(--ink-2)] sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((step, index) => (
        <li key={step} className="flex items-start gap-2 border-t border-[var(--line)] pt-3">
          <span className="font-semibold tabular-nums text-[var(--brand-text)]">
            {index + 1}.
          </span>
          <span>{step}</span>
        </li>
      ))}
    </ol>
  );
}

/** Duration (yellow highlight) + team size + difficulty fact tiles. */
export function ProjectFactTiles({
  project,
  difficulty,
}: {
  project: Project;
  difficulty: DifficultyBreakdown;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 lg:w-44">
      <div className="rounded-lg bg-[var(--highlight)] p-3 text-[var(--highlight-ink)]">
        <p className="whitespace-nowrap text-lg font-semibold leading-none tabular-nums">
          {project.durationWeeks} wks
        </p>
        <p className="mt-1 text-[13px] font-medium">duration</p>
      </div>
      <div className="rounded-lg bg-[var(--ground-2)] p-3">
        <p className="text-xl font-semibold leading-none text-[var(--ink)] tabular-nums">
          {project.teamSizeMin}–{project.teamSizeMax}
        </p>
        <p className="mt-1 text-[13px] font-medium text-[var(--ink-3)]">team size</p>
      </div>
      <div className="col-span-2 rounded-lg bg-[var(--ground-2)] p-3">
        <p className="text-[15px] font-semibold text-[var(--ink)]">
          {difficulty.tier} difficulty
        </p>
        <p className="mt-0.5 text-[13px] text-[var(--ink-3)]">
          {project.projectType} · {project.preferredLevel}
        </p>
      </div>
    </div>
  );
}

export function AvatarStack({
  people,
}: {
  people: { initials: string; name: string }[];
}) {
  if (people.length === 0) return null;
  return (
    <div
      className="flex -space-x-2"
      role="img"
      aria-label={people.map((p) => p.name).join(', ')}
    >
      {people.slice(0, 4).map((person, i) => (
        <span
          key={`${person.name}-${i}`}
          aria-hidden="true"
          className={`flex h-10 w-10 items-center justify-center rounded-full border-2 border-[var(--raised)] text-[13px] font-semibold ${
            i === 0
              ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
              : i === 1
                ? 'bg-[var(--highlight)] text-[var(--highlight-ink)]'
                : 'bg-[var(--accent)] text-[var(--accent-ink)]'
          }`}
        >
          {person.initials}
        </span>
      ))}
      {people.length > 4 && (
        <span
          aria-hidden="true"
          className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[var(--raised)] bg-[var(--ground-2)] text-[13px] font-semibold text-[var(--ink)]"
        >
          +{people.length - 4}
        </span>
      )}
    </div>
  );
}

/** Pipeline count tiles, e.g. Submitted / Shortlisted / Selected. */
export function PipelineTiles({
  stages,
}: {
  stages: { label: string; count: number }[];
}) {
  return (
    <ol
      className="grid gap-2"
      style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` }}
      aria-label="Pipeline counts"
    >
      {stages.map((stage) => (
        <li
          key={stage.label}
          className={`rounded-lg p-3 ${
            stage.count > 0
              ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
              : 'bg-[var(--ground-2)] text-[var(--ink-3)]'
          }`}
        >
          <p className="text-2xl font-semibold leading-none tabular-nums">{stage.count}</p>
          <p className="mt-1 text-[13px] font-medium">{stage.label}</p>
        </li>
      ))}
    </ol>
  );
}
