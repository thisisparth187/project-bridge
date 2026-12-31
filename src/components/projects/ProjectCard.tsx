import { ArrowRight, Check, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ApplicationStatus, Company, DifficultyBreakdown, Project } from '../../types/domain';
import { Badge } from '../common/Badge';
import { getApplicationStatusTone, getDifficultyTone } from '../../utils/badgeTones';

interface ProjectCardProps {
  project: Project;
  company?: Company;
  compatibilityScore?: number;
  compatibilityLabel?: string;
  difficulty: DifficultyBreakdown;
  applicationStatus?: ApplicationStatus;
  to: string;
  ctaLabel?: string;
  layout?: 'grid' | 'list';
  applicantCount?: number;
  /** Skills the viewer already has for this project (labelled, not colour alone). */
  matchedSkills?: string[];
  /** Skills the viewer is missing or below target on. */
  missingSkills?: string[];
}

export function ProjectCard({
  project,
  company,
  compatibilityScore,
  compatibilityLabel = 'match',
  difficulty,
  applicationStatus,
  to,
  ctaLabel = 'View project',
  layout = 'grid',
  applicantCount,
  matchedSkills,
  missingSkills,
}: ProjectCardProps) {
  const isList = layout === 'list';
  const hasSkillSplit =
    (matchedSkills && matchedSkills.length > 0) ||
    (missingSkills && missingSkills.length > 0);

  return (
    <article
      className={`card-surface card-surface-interactive flex min-w-0 p-5 sm:p-6 ${
        isList
          ? 'flex-col gap-5 md:flex-row md:items-center md:justify-between'
          : 'flex-col justify-between gap-5'
      }`}
    >
      <div className={isList ? 'min-w-0 flex-1' : ''}>
        <div className="flex items-start justify-between gap-4">
          <p className="min-w-0 truncate text-sm font-medium text-[var(--ink-3)]">
            {company?.name ?? 'Partner organisation'} · {project.domain}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            {applicationStatus && (
              <Badge tone={getApplicationStatusTone(applicationStatus)}>
                {applicationStatus}
              </Badge>
            )}
            {compatibilityScore !== undefined && (
              <span className="text-sm font-semibold tabular-nums text-[var(--ink)]">
                {compatibilityScore}% {compatibilityLabel}
              </span>
            )}
          </div>
        </div>

        <h3 className="mt-2 text-lg font-semibold leading-snug text-[var(--ink)]">
          <Link
            to={to}
            className="rounded-sm transition-colors duration-150 hover:underline hover:underline-offset-4"
          >
            {project.title}
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[15px] leading-relaxed text-[var(--ink-2)]">
          {project.summary}
        </p>

        {hasSkillSplit ? (
          <div className="mt-4 space-y-2">
            {matchedSkills && matchedSkills.length > 0 && (
              <p className="flex flex-wrap items-center gap-1.5 text-sm">
                <span className="font-medium text-[var(--ink-2)]">You have:</span>
                {matchedSkills.slice(0, 4).map((skill) => (
                  <Badge key={skill} tone="success">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    {skill}
                  </Badge>
                ))}
              </p>
            )}
            {missingSkills && missingSkills.length > 0 && (
              <p className="flex flex-wrap items-center gap-1.5 text-sm">
                <span className="font-medium text-[var(--ink-2)]">Missing:</span>
                {missingSkills.slice(0, 4).map((skill) => (
                  <Badge key={skill} tone="danger">
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    {skill}
                  </Badge>
                ))}
              </p>
            )}
          </div>
        ) : (
          <p className="mt-4 text-sm leading-relaxed text-[var(--ink-2)]">
            <span className="font-medium text-[var(--ink-3)]">Skills needed: </span>
            {project.requiredSkills.slice(0, 4).map((r) => r.skillName).join(', ')}
            {project.requiredSkills.length > 4 &&
              `, +${project.requiredSkills.length - 4} more`}
          </p>
        )}
      </div>

      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4 ${
          isList
            ? 'md:flex-col md:items-end md:justify-center md:border-t-0 md:pt-0'
            : ''
        }`}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-[var(--ink-3)]">
          <span>{project.durationLabel}</span>
          <span>
            Team of {project.teamSizeMin}–{project.teamSizeMax}
          </span>
          <Badge tone={getDifficultyTone(difficulty.tier)}>
            {difficulty.tier} difficulty
          </Badge>
          {applicantCount !== undefined && (
            <span>
              {applicantCount} {applicantCount === 1 ? 'applicant' : 'applicants'}
            </span>
          )}
        </div>

        <Link
          to={to}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
        >
          {ctaLabel}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
