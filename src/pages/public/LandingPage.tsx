import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Search } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CompanyLogoMarquee } from '../../components/landing/CompanyLogoMarquee';
import { EditorialTestimonialSection } from '../../components/landing/EditorialTestimonialSection';
import { ExplainableStackSection } from '../../components/landing/ExplainableStackSection';
import { HeroScrollShowcase } from '../../components/landing/HeroScrollShowcase';
import { ThreePerspectivesPathSection } from '../../components/landing/ThreePerspectivesPathSection';
import { Footer } from '../../components/layout/Footer';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { useDemo } from '../../context/DemoContext';
import { calculateProjectDifficulty } from '../../utils/projectDifficulty';
import { evaluateStudentProjectCompatibility } from '../../utils/skillMatching';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const HERO_ILLUSTRATIONS = [
  {
    src: '/illustrations/hero-mentor.png',
    alt: 'Mentor guiding a student on a laptop',
    label: '01 · Guidance',
    caption: 'Faculty advisors and industry mentors review progress alongside student teams.',
    imgClass: 'object-cover object-center',
  },
  {
    src: '/illustrations/hero-planning.png',
    alt: 'Team organizing tasks on a project board',
    label: '02 · Execution',
    caption: 'Clear problem briefs turn into structured milestones and roles.',
    imgClass: 'object-cover object-center',
  },
  {
    src: '/illustrations/hero-review.png',
    alt: 'Team presenting concept and strategy around a whiteboard',
    label: '03 · Outcomes',
    caption: 'Cohorts present working solutions back to the sponsoring company.',
    imgClass: 'object-cover object-center scale-[1.08]',
  },
];

const HERO_HEADLINE_POPUPS = [
  {
    label: 'Join as Student',
    className:
      'bg-primary text-white shadow-[0_12px_26px_-8px_rgba(217,79,150,0.45)] md:absolute md:-left-2 lg:-left-6 md:top-1',
    fromRotation: -12,
    toRotation: -4,
  },
  {
    label: 'Explore Projects',
    className:
      'bg-ink text-white shadow-[0_12px_26px_-8px_rgba(24,21,28,0.35)] md:absolute md:-right-2 lg:-right-6 md:top-14',
    fromRotation: 12,
    toRotation: 3,
  },
  {
    label: 'Post a Problem',
    className:
      'bg-white border border-line-strong text-ink shadow-[0_10px_24px_-8px_rgba(24,21,28,0.12)] md:absolute md:right-2 lg:-right-2 md:-bottom-4',
    fromRotation: -10,
    toRotation: -3,
  },
] as const;

export function LandingPage() {
  const { state, activeStudent, pushToast } = useDemo();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLDivElement>(null);

  const [heroQuery, setHeroQuery] = useState('');

  // Real computed demo figures passed into the stacking Explainable Matching section
  const sampleProject =
    state.projects.find((p) => p.id === 'proj-plant-disease') ?? state.projects[0];
  const sampleCompat = useMemo(
    () => evaluateStudentProjectCompatibility(activeStudent, sampleProject),
    [activeStudent, sampleProject]
  );
  const sampleDifficulty = useMemo(
    () => calculateProjectDifficulty(sampleProject, state.students),
    [sampleProject, state.students]
  );

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.hero-stagger', {
          y: 18,
          autoAlpha: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power2.out',
          clearProps: 'transform,visibility',
        });

        const headlinePopups = gsap.utils.toArray<HTMLElement>('.hero-headline-popup');
        if (headlinePopups.length > 0 && headlineRef.current) {
          gsap.fromTo(
            headlinePopups,
            {
              scale: 0.35,
              autoAlpha: 0,
              y: 16,
              rotation: (index: number) =>
                HERO_HEADLINE_POPUPS[index]?.fromRotation ?? -8,
            },
            {
              scale: 1,
              autoAlpha: 1,
              y: 0,
              rotation: (index: number) =>
                HERO_HEADLINE_POPUPS[index]?.toRotation ?? 0,
              duration: 0.65,
              stagger: 0.14,
              ease: 'back.out(1.7)',
              scrollTrigger: {
                trigger: headlineRef.current,
                start: 'top 92%',
                toggleActions: 'play none none reverse',
                invalidateOnRefresh: true,
              },
            }
          );
        }

        ScrollTrigger.batch('.reveal-section', {
          start: 'top 86%',
          once: true,
          onEnter: (batch) => {
            gsap.from(batch, {
              y: 22,
              autoAlpha: 0,
              duration: 0.55,
              stagger: 0.1,
              ease: 'power2.out',
              clearProps: 'transform,visibility',
            });
          },
        });
      });
      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set('.hero-headline-popup', {
          scale: 1,
          autoAlpha: 1,
          y: 0,
          rotation: (index: number) =>
            HERO_HEADLINE_POPUPS[index]?.toRotation ?? 0,
        });
      });
      return () => mm.revert();
    },
    { scope: containerRef }
  );

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroQuery.trim();
    pushToast(
      'Login required first',
      'Select your role and sign in to view matching projects.'
    );
    navigate(`/login?requireLogin=1${q ? `&q=${encodeURIComponent(q)}` : ''}`);
  };

  return (
    <div ref={containerRef} className="min-h-screen bg-white text-ink">
      <PublicNavbar />

      {/* Section 1: Centered Editorial Hero with Uploaded Illustrations */}
      <section className="relative bg-hero-pastel border-b border-line">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-12 pb-14 sm:pt-16 sm:pb-16">
          <div className="mx-auto max-w-3xl text-center space-y-6">
            <div ref={headlineRef} className="relative md:pb-5">
              <h1 className="hero-stagger font-display text-4xl sm:text-5xl lg:text-[52px] font-bold tracking-tight text-ink leading-[1.08]">
                <span className="block">Where industry</span>
                <span className="my-1.5 inline-block -rotate-1 rounded-2xl bg-gradient-to-r from-primary to-primary-hover px-5 py-1 text-white shadow-[0_14px_28px_-10px_rgba(217,79,150,0.5)]">
                  challenges
                </span>
                <span className="block">meet emerging talent.</span>
              </h1>

              <div
                aria-hidden="true"
                className="mt-4 flex flex-wrap items-center justify-center gap-2.5 md:mt-0 md:block pointer-events-none select-none cursor-default"
              >
                {HERO_HEADLINE_POPUPS.map((pill) => (
                  <span
                    key={pill.label}
                    className={`hero-headline-popup pointer-events-none select-none cursor-default inline-flex items-center rounded-full px-4 py-1.5 text-xs font-semibold tracking-tight ${pill.className}`}
                  >
                    {pill.label}
                  </span>
                ))}
              </div>
            </div>

            <HeroScrollShowcase />

            <div className="hero-stagger space-y-3">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link to="/login" className="btn-primary px-6 py-3 text-sm">
                  Enter the demo
                </Link>
                <a href="#how-it-works" className="btn-secondary px-6 py-3 text-sm">
                  See how it works
                </a>
              </div>
              <p className="mx-auto max-w-xl text-xs leading-relaxed text-muted">
                Interactive prototype: companies, students, faculty, and industry
                mentors below are synthetic demo data stored locally in your
                browser. Skill levels are self-reported and match scores are
                explainable demo estimates, not verified credentials.
              </p>
            </div>

            {/* Minimal Search Field */}
            <form
              onSubmit={handleHeroSearch}
              className="hero-stagger pt-1 mx-auto max-w-md"
              role="search"
              aria-label="Search industry challenges"
            >
              <div className="flex items-center gap-2 rounded-full bg-white border border-line-strong pl-4 pr-1.5 py-1.5 shadow-xs focus-within:border-primary">
                <Search className="w-4 h-4 text-muted shrink-0" />
                <input
                  id="hero-project-search"
                  name="hero-project-search"
                  type="search"
                  aria-label="Search challenges by skill or domain"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="Search briefs by skill or domain..."
                  className="flex-1 bg-transparent py-1 text-sm text-ink placeholder:text-muted focus:outline-none min-w-0"
                />
                <button
                  type="submit"
                  className="btn-primary px-4 py-1.5 text-xs font-semibold transition-colors shrink-0 cursor-pointer"
                >
                  Search
                </button>
              </div>
            </form>
          </div>

          {/* 3 Uploaded Collaboration Illustrations Triptych */}
          <div className="hero-stagger mt-10 sm:mt-12 grid gap-5 md:grid-cols-3">
            {HERO_ILLUSTRATIONS.map((item) => (
              <figure
                key={item.src}
                className="group rounded-2xl bg-white border border-line overflow-hidden shadow-[0_10px_28px_-14px_rgba(24,21,28,0.1)]"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-surface-muted">
                  <img
                    src={item.src}
                    alt={item.alt}
                    className={`h-full w-full transition-transform duration-500 group-hover:scale-[1.03] ${item.imgClass}`}
                  />
                </div>
                <figcaption className="px-5 py-4 border-t border-line bg-white">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                    {item.label}
                  </p>
                  <p className="text-sm text-body mt-1 leading-snug">
                    {item.caption}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Section 2: Right-to-Left Grayscale Company Logo Marquee */}
      <CompanyLogoMarquee />

      {/* Section 3: Aesthetic Editorial KPI Band */}
      <section className="py-14 sm:py-16 bg-white border-b border-line reveal-section">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-10 border-b border-line">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              Demo dataset snapshot
            </p>
            <p className="text-xs text-muted">
              Counts from the local synthetic prototype dataset — not live platform totals
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-line">
            {[
              {
                value: String(state.projects.length).padStart(2, '0'),
                label: 'Industry Briefs',
                detail: 'Sample structured problems ready for student teams in the demo.',
              },
              {
                value: String(state.students.length).padStart(2, '0'),
                label: 'Student Profiles',
                detail: 'Synthetic profiles mapped by self-reported skill proficiency and goals.',
              },
              {
                value: String(state.faculty.length).padStart(2, '0'),
                label: 'Faculty Advisors',
                detail: 'Synthetic academic mentors matched to briefs by listed domain overlap.',
              },
              {
                value: String(state.teams.length).padStart(2, '0'),
                label: 'Active Cohorts',
                detail: 'Sample complementary teams tracking milestones through final review.',
              },
            ].map((kpi, idx) => (
              <div
                key={kpi.label}
                className={`py-8 lg:py-10 flex flex-col justify-between gap-4 ${
                  idx === 0
                    ? 'lg:pr-8'
                    : idx === 3
                      ? 'lg:pl-8'
                      : 'lg:px-8'
                } ${idx % 2 === 1 ? 'pl-6 sm:pl-8 lg:pl-8' : 'pr-4 sm:pr-8'}`}
              >
                <div>
                  <p className="font-serif-editorial text-4xl sm:text-5xl lg:text-[56px] leading-none text-ink tabular-nums">
                    {kpi.value}
                    <span className="text-primary" aria-hidden="true">.</span>
                  </p>
                  <div className="mt-4 h-[2px] w-8 bg-primary-blush" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-display text-sm font-semibold text-ink">
                    {kpi.label}
                  </p>
                  <p className="text-xs text-subtle mt-1 leading-relaxed">
                    {kpi.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Stacking Scroll-Reveal Explainable Matching */}
      <ExplainableStackSection
        sampleCompat={sampleCompat}
        sampleDifficulty={sampleDifficulty}
      />

      {/* Section 6: How It Works — Plain Editorial Process */}
      <section id="how-it-works" className="py-16 sm:py-20 bg-white reveal-section">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              Workflow
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink mt-3">
              From problem statement to final presentation
            </h2>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4 border-t border-line pt-10">
            {[
              {
                step: '01',
                owner: '1 · Company',
                title: 'Publish a scoped brief',
                desc: 'Describe the problem, outcomes, and duration. Rule-based extraction suggests editable skill requirements.',
              },
              {
                step: '02',
                owner: '2 · Student',
                title: 'Assess fit & gaps',
                desc: 'Students compare their self-reported skill profile against each requirement and see exact proficiency gaps before applying.',
              },
              {
                step: '03',
                owner: '3 · Faculty + Industry Mentor',
                title: 'Form teams & pair advisors',
                desc: 'Build a 3–5 person complementary team, then pair a faculty advisor with an industry mentor from the sponsor company.',
              },
              {
                step: '04',
                owner: '4 · All four parties',
                title: 'Track milestones together',
                desc: 'Follow progress through requirement analysis, data prep, modeling, testing, and final review.',
              },
            ].map((item) => (
              <div key={item.step} className="space-y-3">
                <div className="flex items-baseline justify-between border-b border-line pb-2">
                  <span className="font-serif-editorial text-3xl text-primary">
                    {item.step}
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                    {item.owner}
                  </span>
                </div>
                <h3 className="font-display text-lg font-semibold text-ink">
                  {item.title}
                </h3>
                <p className="text-sm text-subtle leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 7: Built for All Three Perspectives */}
      <ThreePerspectivesPathSection />

      {/* Section 8: Editorial Centered Testimonial */}
      <EditorialTestimonialSection />

      {/* Section 9: Final Pastel CTA */}
      <section className="py-14 sm:py-16 px-4 sm:px-6 lg:px-8 reveal-section">
        <div className="mx-auto max-w-6xl rounded-3xl bg-cta-pastel border border-primary-blush px-5 py-12 sm:px-12 text-center space-y-5">
          <h2 className="font-serif-editorial text-3xl sm:text-4xl lg:text-[44px] text-ink leading-[1.08]">
            Build something that matters.
          </h2>
          <p className="text-base text-body max-w-xl mx-auto">
            Bring companies, students, faculty, and industry mentors together around
            scoped problems worth solving. This is a demo with synthetic local data.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link to="/login" className="btn-primary px-7 py-3 text-sm">
              Enter the demo
            </Link>
            <Link to="/login?role=company" className="btn-secondary px-7 py-3 text-sm">
              Try the company view
            </Link>
          </div>
        </div>
      </section>

      {/* Section 10: Architectural Footer */}
      <Footer />
    </div>
  );
}
