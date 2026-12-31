import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRef } from 'react';
import { ProgressBar } from '../common/ProgressBar';
import type { DifficultyBreakdown, SkillCompatibilityResult } from '../../types/domain';

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface ExplainableStackSectionProps {
  sampleCompat: SkillCompatibilityResult;
  sampleDifficulty: DifficultyBreakdown;
}

export function ExplainableStackSection({
  sampleCompat,
  sampleDifficulty,
}: ExplainableStackSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
        const cards = gsap.utils.toArray<HTMLElement>('.stack-sheet');
        cards.forEach((card, index) => {
          const nextCard = cards[index + 1];
          if (!nextCard) return;

          gsap.to(card, {
            scale: 0.965 - (cards.length - 2 - index) * 0.008,
            opacity: 0.88,
            ease: 'none',
            scrollTrigger: {
              trigger: nextCard,
              start: 'top 78%',
              end: 'top 22%',
              scrub: 0.4,
            },
          });
        });
      });
      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  const cards = [
    {
      index: '01',
      eyebrow: 'Skill Intelligence',
      title: 'See exactly how a skill profile aligns with a brief.',
      description:
        'Requirements are evaluated transparently against self-reported student proficiency levels (demo estimate, not a verified credential). Foundational overlap receives conservative partial credit, while missing must-have skills are flagged explicitly.',
      perspective: 'Useful for Students & Companies',
      surface: 'bg-white border-line',
      accent: 'text-primary',
      content: (
        <div className="rounded-xl border border-line bg-surface-muted p-5 space-y-2.5">
          <div className="flex items-baseline justify-between border-b border-line pb-2.5 text-xs">
            <span className="font-medium text-ink">
              Sample brief: Plant Disease Detection
            </span>
            <span className="font-serif-editorial text-2xl text-primary">
              {sampleCompat.compatibilityScore}% demo fit estimate
            </span>
          </div>
          <div className="divide-y divide-line text-sm">
            {sampleCompat.skillGaps.slice(0, 5).map((gap) => (
              <div
                key={gap.skillName}
                className="flex items-center justify-between py-2.5 gap-4"
              >
                <span className="font-medium text-ink">{gap.skillName}</span>
                <span
                  className={`text-xs font-medium ${
                    gap.classification === 'Direct Match'
                      ? 'text-emerald-700'
                      : gap.classification === 'Proficiency Gap'
                        ? 'text-amber-700'
                        : gap.classification === 'Partially Available'
                          ? 'text-lavender-ink'
                          : 'text-danger'
                  }`}
                >
                  {gap.classification}
                </span>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      index: '02',
      eyebrow: 'Project Intelligence',
      title: 'Project difficulty stays objective across every viewer.',
      description:
        'Unlike personal compatibility, project difficulty belongs to the brief itself. It measures skill scarcity in the student pool, technical depth, prerequisite layers, and team assembly feasibility.',
      perspective: 'Useful for Faculty & Companies',
      surface: 'bg-surface-pink border-primary-blush',
      accent: 'text-primary',
      content: (
        <div className="rounded-xl border border-primary-blush bg-white p-5 space-y-4">
          <div className="flex items-baseline justify-between border-b border-line pb-3">
            <span className="text-xs font-medium uppercase tracking-[0.1em] text-subtle">
              4-Factor Difficulty Model
            </span>
            <span className="font-serif-editorial text-3xl text-ink">
              {sampleDifficulty.score}
              <span className="text-base text-muted font-sans"> / 100 · {sampleDifficulty.tier}</span>
            </span>
          </div>
          <div className="space-y-3">
            {sampleDifficulty.factors.map((f) => (
              <div key={f.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-ink">{f.label}</span>
                  <span className="tabular-nums text-subtle">{f.score}/100</span>
                </div>
                <ProgressBar value={f.score} tone="pink" heightClass="h-1.5" />
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      index: '03',
      eyebrow: 'Complementary Team Formation',
      title: 'Form cohorts that cover gaps instead of duplicating skills.',
      description:
        'Rather than picking four candidates with identical résumés, the team-formation helper selects complementary profiles across modeling, preprocessing, data engineering, and delivery roles.',
      perspective: 'Useful for Students & Companies',
      surface: 'bg-surface-lavender border-lavender-soft',
      accent: 'text-lavender-ink',
      content: (
        <div className="rounded-xl border border-lavender-soft bg-white p-5 space-y-4">
          <div className="flex items-baseline justify-between border-b border-line pb-3">
            <span className="text-xs font-medium uppercase tracking-[0.1em] text-subtle">
              Illustrative 4-Member Cohort
            </span>
            <span className="font-serif-editorial text-3xl text-lavender-ink">
              100% sample coverage
            </span>
          </div>
          <div className="divide-y divide-[#F3EFFA] text-sm">
            {[
              { name: 'Priya Nair', role: 'Computer Vision & DL Lead', covers: 'Deep Learning, OpenCV' },
              { name: 'Alex Sharma', role: 'Data & Validation Contributor', covers: 'Python, SQL, ML' },
              { name: 'Meera Krishnan', role: 'Image Preprocessing Engineer', covers: 'Segmentation, QA' },
              { name: 'Siddharth Rao', role: 'API & Logging Support', covers: 'FastAPI, Schemas' },
            ].map((member) => (
              <div key={member.name} className="py-2.5 flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-ink">{member.name}</p>
                  <p className="text-xs text-subtle">{member.role}</p>
                </div>
                <span className="text-xs text-lavender-ink text-right">{member.covers}</span>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      index: '04',
      eyebrow: 'Faculty & Industry Mentorship',
      title: 'Pair every active cohort with domain-matched guidance.',
      description:
        'Projects surface faculty advisors and sponsor-company industry mentors whose listed expertise overlaps the brief, so review cycles stay grounded in milestone tracking. People shown are fictional demo profiles.',
      perspective: 'Useful for Faculty, Students & Companies',
      surface: 'bg-surface-muted border-line',
      accent: 'text-primary',
      content: (
        <div className="rounded-xl border border-line bg-white p-5 space-y-3">
          {[
            {
              kind: 'Academic Advisor',
              name: 'Dr. Kavita Desai',
              meta: 'Department of Computer Engineering',
              overlap: 'Computer Vision · Deep Learning · OpenCV',
              fit: '92% demo overlap',
            },
            {
              kind: 'Industry Mentor',
              name: 'Sanjay Kulkarni',
              meta: 'Principal ML Architect · AgroPulse Technologies',
              overlap: 'Field Inference · Python · Production QA',
              fit: '98% demo overlap',
            },
          ].map((mentor) => (
            <div
              key={mentor.name}
              className="rounded-lg bg-surface-muted border border-line p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                  {mentor.kind}
                </p>
                <p className="text-sm font-semibold text-ink mt-0.5">{mentor.name}</p>
                <p className="text-xs text-subtle">{mentor.meta}</p>
                <p className="text-xs text-body mt-1">{mentor.overlap}</p>
              </div>
              <span className="font-serif-editorial text-2xl text-primary shrink-0">
                {mentor.fit}
              </span>
            </div>
          ))}
        </div>
      ),
    },
  ];

  return (
    <section
      id="intelligence"
      ref={sectionRef}
      className="py-16 sm:py-20 bg-surface-muted border-y border-line"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Clean Editorial Heading */}
        <div className="max-w-2xl mb-14 sm:mb-16">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
            How Matching Works
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink mt-3 leading-[1.12]">
            Explainable Matching, Not a Black Box
          </h2>
          <p className="text-base text-subtle mt-3 leading-relaxed">
            Scroll through the four transparent layers connecting industry briefs, student
            capabilities, teams, and mentorship.
          </p>
        </div>

        {/* Stacking Scroll-Reveal Deck */}
        <div className="space-y-8 md:space-y-14 pb-8">
          {cards.map((card, i) => (
            <div
              key={card.index}
              style={{ top: `${96 + i * 20}px` }}
              className={`stack-sheet md:sticky rounded-2xl border p-7 sm:p-10 stack-card-shadow origin-top transition-colors ${card.surface}`}
            >
              <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-5 space-y-4">
                  <div className="flex items-center gap-3">
                    <span className={`font-serif-editorial text-4xl leading-none ${card.accent}`}>
                      {card.index}
                    </span>
                    <span className="h-px flex-1 bg-line-strong" aria-hidden="true" />
                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
                      {card.eyebrow}
                    </span>
                  </div>

                  <h3 className="font-display text-2xl font-bold text-ink leading-snug">
                    {card.title}
                  </h3>

                  <p className="text-sm text-body leading-relaxed">
                    {card.description}
                  </p>

                  <p className="pt-2 text-xs font-medium text-muted border-t border-line">
                    {card.perspective}
                  </p>
                </div>

                <div className="lg:col-span-7">{card.content}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
