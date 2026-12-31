import { CheckCircle2, GraduationCap, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Badge } from '../../components/common/Badge';
import { getMentorshipStatusTone } from '../../utils/badgeTones';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import { useDemo } from '../../context/DemoContext';
import {
  matchFacultyToProject,
  matchIndustryMentorsToProject,
} from '../../utils/mentorMatching';

export function FacultyProjectsPage() {
  const { state, activeFaculty, requestOrOfferMentorship } = useDemo();
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';
  const [query, setQuery] = useState(urlQuery);

  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  const companyMap = useMemo(
    () => new Map(state.companies.map((c) => [c.id, c])),
    [state.companies]
  );

  const myRequestMap = useMemo(
    () =>
      new Map(
        state.mentorshipRequests
          .filter((mr) => mr.facultyId === activeFaculty.id)
          .map((mr) => [mr.projectId, mr])
      ),
    [state.mentorshipRequests, activeFaculty.id]
  );

  const ranked = useMemo(() => {
    const q = query.trim().toLowerCase();

    return state.projects
      .map((project) => ({
        project,
        company: companyMap.get(project.companyId),
        facultyMatch: matchFacultyToProject([activeFaculty], project)[0],
        industryMatch: matchIndustryMentorsToProject(
          state.industryMentors,
          state.companies,
          project
        )[0],
        existingReq: myRequestMap.get(project.id),
      }))
      .filter(({ project, company, industryMatch }) => {
        if (!q) return true;
        return (
          project.title.toLowerCase().includes(q) ||
          project.summary.toLowerCase().includes(q) ||
          project.domain.toLowerCase().includes(q) ||
          (company?.name.toLowerCase().includes(q) ?? false) ||
          (industryMatch?.name.toLowerCase().includes(q) ?? false) ||
          project.requiredSkills.some((r) => r.skillName.toLowerCase().includes(q))
        );
      })
      .sort(
        (a, b) =>
          b.facultyMatch.compatibilityScore - a.facultyMatch.compatibilityScore
      );
  }, [
    state.projects,
    state.industryMentors,
    state.companies,
    companyMap,
    activeFaculty,
    myRequestMap,
    query,
  ]);

  return (
    <WorkspaceLayout role="faculty">
      <div className="space-y-6">
        <div>
          <Badge tone="lavender">Deterministic Expertise Matching</Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-2">
            Discover Projects for Mentorship
          </h1>
          <p className="text-sm text-muted mt-1">
            Ranked by a demo estimate of overlap between your listed expertise and each brief's required skills. Matched skills are highlighted; unmatched skills explain the gap.
          </p>
        </div>

        {/* Search */}
        <div className="card-surface rounded-2xl p-4 sm:p-5 space-y-3">
          <label htmlFor="faculty-project-search" className="field-label">Search sample projects</label>
          <div className="relative">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              id="faculty-project-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by project, company, domain, or skill..."
              className="field pl-10"
            />
          </div>
          <div className="flex items-center justify-between text-xs text-muted">
            <span role="status" aria-live="polite">
              Showing {ranked.length} of {state.projects.length} sample industry projects
            </span>
            {query.trim() && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="font-medium text-primary hover:underline cursor-pointer"
              >
                Clear search
              </button>
            )}
          </div>
        </div>

        {ranked.length === 0 ? (
          <div className="empty-state space-y-3">
            <p className="font-display text-lg font-semibold text-ink">
              No matching projects found
            </p>
            <p className="text-sm text-muted">
              Try clearing your search query to view all projects open for mentorship.
            </p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded-full bg-primary text-white px-5 py-2 text-xs font-medium cursor-pointer"
            >
              Reset Search
            </button>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
          {ranked.map(
            ({ project, company, facultyMatch, industryMatch, existingReq }) => (
              <div
                key={project.id}
                className="card-surface rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-muted">
                        {company?.name} · {project.domain}
                      </p>
                      <h2 className="font-display text-lg font-semibold text-ink mt-1">
                        {project.title}
                      </h2>
                    </div>
                    <Badge tone="pink">
                      {facultyMatch.compatibilityScore}% demo expertise match
                    </Badge>
                  </div>

                  <p className="text-xs text-body leading-relaxed">
                    {project.summary}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {project.requiredSkills.map((req) => (
                      <span
                        key={req.skillName}
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] ${
                          facultyMatch.matchedSkills.includes(req.skillName)
                            ? 'bg-primary-soft border-primary-blush text-primary font-medium'
                            : 'bg-surface-muted border-line text-body'
                        }`}
                      >
                        {req.skillName}
                      </span>
                    ))}
                  </div>

                  <div className="rounded-xl bg-surface-lavender px-3 py-2 text-xs leading-relaxed text-body">
                    <span className="font-semibold text-lavender-ink">Why this rank: </span>
                    {facultyMatch.explanation}
                    {facultyMatch.matchedSkills.length > 0 && (
                      <> Matched: {facultyMatch.matchedSkills.join(', ')}.</>
                    )}
                  </div>

                  {industryMatch && (
                    <div className="rounded-xl bg-surface-muted border border-line px-3 py-2 text-xs text-body">
                      <span className="font-medium text-ink">
                        Paired Industry Mentor:
                      </span>{' '}
                      {industryMatch.name} ({industryMatch.subtitle})
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-line">
                  <div>
                    {existingReq ? (
                      <Badge tone={getMentorshipStatusTone(existingReq.status)}>
                        Status: {existingReq.status}
                      </Badge>
                    ) : (
                      <Badge tone="neutral">Open for Faculty Mentor</Badge>
                    )}
                  </div>

                  {existingReq?.status === 'Declined' ? (
                    <button
                      type="button"
                      disabled
                      title="This request was declined, so it cannot be accepted again in the demo."
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-muted px-4 py-2 text-xs font-medium text-muted"
                    >
                      Declined — no further action
                    </button>
                  ) : existingReq?.status === 'Accepted' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      Mentoring
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        requestOrOfferMentorship(
                          project.id,
                          activeFaculty.id,
                          `Mentoring on ${facultyMatch.matchedSkills.join(', ') || project.domain}.`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-full bg-primary hover:bg-primary-hover text-white px-4 py-2 text-xs font-medium pill-shadow cursor-pointer"
                    >
                      <GraduationCap className="w-3.5 h-3.5" />
                      {existingReq ? 'Accept pending request' : 'Offer mentorship'}
                    </button>
                  )}
                </div>
              </div>
            )
          )}
          </div>
        )}
      </div>
    </WorkspaceLayout>
  );
}
