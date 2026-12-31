import { ArrowUp, ArrowUpRight, Check, Mail } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BRAND_CONFIG } from '../../config/brand';

interface FooterLinkItem {
  label: string;
  to: string;
  external?: boolean;
  isMailto?: boolean;
}

interface FooterColumn {
  heading: string;
  links: FooterLinkItem[];
}

const FOOTER_COLUMNS: FooterColumn[] = [
  {
    heading: 'Platform',
    links: [
      { label: 'Skill-Gap Engine', to: '/#intelligence' },
      { label: 'Explainable Matching', to: '/#intelligence' },
      { label: 'Difficulty Scoring', to: '/#intelligence' },
      { label: 'How It Works', to: '/#how-it-works' },
      { label: 'Team Formation', to: '/#for-users' },
    ],
  },
  {
    heading: 'Workspaces',
    links: [
      { label: 'Student Workspace', to: '/login?role=student', external: true },
      { label: 'Company Workspace', to: '/login?role=company', external: true },
      { label: 'Faculty Workspace', to: '/login?role=faculty', external: true },
      { label: 'Open Industry Briefs', to: '/login?requireLogin=1', external: true },
      { label: 'Post a Problem Brief', to: '/login?role=company', external: true },
      { label: 'Become a Mentor', to: '/login?role=faculty', external: true },
    ],
  },
  {
    heading: 'Capabilities',
    links: [
      { label: 'Skill Requirement Review', to: '/#intelligence' },
      { label: 'Proficiency Gap Matrix', to: '/#intelligence' },
      { label: 'Student Skill Profile', to: '/login?role=student' },
      { label: 'Complementary Squads', to: '/#how-it-works' },
      { label: 'Milestone Tracking', to: '/#how-it-works' },
      { label: 'Illustrative Demo Stories', to: '/#testimonials' },
    ],
  },
  {
    heading: 'Governance',
    links: [
      { label: 'Academic Integrity', to: '/#how-it-works' },
      { label: 'Transparent Rubrics', to: '/#intelligence' },
      { label: 'Role-Based Access', to: '/login', external: true },
      { label: 'Demo Transparency', to: '/#testimonials' },
      { label: 'Brief Moderation', to: '/#for-users' },
    ],
  },
  {
    heading: 'Connect',
    links: [
      {
        label: 'Contact Support',
        to: `mailto:${BRAND_CONFIG.contactEmail}`,
        isMailto: true,
      },
      {
        label: 'Campus Onboarding',
        to: `mailto:${BRAND_CONFIG.contactEmail}?subject=Campus%20Onboarding`,
        isMailto: true,
      },
      {
        label: 'Industry Inquiries',
        to: '/login?role=company',
        external: true,
      },
    ],
  },
];

function BridgeStickerArt() {
  return (
    <div
      className="relative inline-flex items-center justify-center select-none group"
      aria-hidden="true"
    >
      <svg
        width="310"
        height="136"
        viewBox="0 0 310 136"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-[min(290px,80vw)] sm:w-[330px] h-auto overflow-visible transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.03]"
      >
        {/* Background offset colorful sticker badges */}
        <g transform="rotate(-7 95 45)">
          <rect
            x="28"
            y="14"
            width="136"
            height="42"
            rx="12"
            fill="#8B5CF6"
            stroke="#08070B"
            strokeWidth="3.5"
          />
          <circle cx="44" cy="35" r="5" fill="#E8F85B" />
        </g>

        <g transform="rotate(6 225 46)">
          <rect
            x="166"
            y="18"
            width="104"
            height="44"
            rx="22"
            fill="#38BDF8"
            stroke="#08070B"
            strokeWidth="3.5"
          />
          <path
            d="M244 33 L252 40 L244 47"
            stroke="#08070B"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        <g transform="rotate(4 148 92)">
          <rect
            x="44"
            y="62"
            width="216"
            height="54"
            rx="16"
            fill="#E96BA8"
            stroke="#08070B"
            strokeWidth="3.5"
          />
        </g>

        {/* Electric lime bottom-right accent tab */}
        <g transform="rotate(-8 258 98)">
          <rect
            x="228"
            y="78"
            width="58"
            height="34"
            rx="10"
            fill="#E8F85B"
            stroke="#08070B"
            strokeWidth="3"
          />
          <circle cx="246" cy="95" r="4.5" fill="none" stroke="#D94F96" strokeWidth="2.4" />
          <circle cx="255" cy="95" r="4.5" fill="none" stroke="#18151C" strokeWidth="2.4" />
        </g>

        {/* Sparkle & geometric doodles */}
        <path
          d="M22 66 L26 57 L30 66 L39 70 L30 74 L26 83 L22 74 L13 70 Z"
          fill="#E8F85B"
          stroke="#08070B"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M286 24 L288 18 L290 24 L296 26 L290 28 L288 34 L286 28 L280 26 Z"
          fill="#E96BA8"
        />
        <circle cx="34" cy="108" r="5" fill="#38BDF8" stroke="#08070B" strokeWidth="2" />

        {/* Main layered wordmark sticker: PROJECT */}
        <g transform="rotate(-3 132 46)">
          <text
            x="48"
            y="53"
            fill="#08070B"
            stroke="#08070B"
            strokeWidth="9"
            strokeLinejoin="round"
            fontFamily="Plus Jakarta Sans, DM Sans, sans-serif"
            fontWeight="900"
            fontSize="30"
            letterSpacing="0.02em"
          >
            PROJECT
          </text>
          <text
            x="48"
            y="53"
            fill="#FFFFFF"
            fontFamily="Plus Jakarta Sans, DM Sans, sans-serif"
            fontWeight="900"
            fontSize="30"
            letterSpacing="0.02em"
          >
            PROJECT
          </text>
        </g>

        {/* Main layered wordmark sticker: BRIDGE */}
        <g transform="rotate(2 146 92)">
          <text
            x="60"
            y="99"
            fill="#08070B"
            stroke="#08070B"
            strokeWidth="10"
            strokeLinejoin="round"
            fontFamily="Plus Jakarta Sans, DM Sans, sans-serif"
            fontWeight="900"
            fontSize="36"
            letterSpacing="0.03em"
          >
            BRIDGE
          </text>
          <text
            x="60"
            y="99"
            fill="#FFFFFF"
            fontFamily="Plus Jakarta Sans, DM Sans, sans-serif"
            fontWeight="900"
            fontSize="36"
            letterSpacing="0.03em"
          >
            BRIDGE
          </text>
        </g>
      </svg>
    </div>
  );
}

export function Footer() {
  const [email, setEmail] = useState('');
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(null);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setSubscribedEmail(trimmed);
    setEmail('');
  };

  return (
    <footer className="relative bg-[#08070B]">
      {/* Upper Light Curtain: 5-column directory + copyright + disclaimer */}
      <div className="relative z-10 bg-[#F5F4F7] border-t border-[#EAE7EE] rounded-b-[28px] sm:rounded-b-[38px] shadow-[0_24px_48px_-14px_rgba(0,0,0,0.55)]">
        <div className="mx-auto max-w-6xl px-6 sm:px-8 lg:px-10 pt-16 sm:pt-20 pb-12 sm:pb-14">
          {/* 5-Column Directory */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-8 gap-y-10">
            {FOOTER_COLUMNS.map((column) => (
              <div key={column.heading}>
                <h3 className="text-[13px] font-semibold text-ink tracking-tight">
                  {column.heading}
                </h3>
                <ul className="mt-4 space-y-2.5 text-[13.5px] leading-snug text-body">
                  {column.links.map((item) => {
                    const content = (
                      <>
                        <span>{item.label}</span>
                        {item.external && (
                          <ArrowUpRight className="w-3 h-3 text-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
                        )}
                      </>
                    );

                    const className =
                      'group inline-flex items-center gap-1 hover:text-ink transition-colors';

                    if (item.isMailto) {
                      return (
                        <li key={item.label}>
                          <a href={item.to} className={className}>
                            {content}
                          </a>
                        </li>
                      );
                    }

                    if (item.to.startsWith('/#')) {
                      return (
                        <li key={item.label}>
                          <a href={item.to} className={className}>
                            {content}
                          </a>
                        </li>
                      );
                    }

                    return (
                      <li key={item.label}>
                        <Link to={item.to} className={className}>
                          {content}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          {/* Copyright + Monochrome Social / Utility Icons */}
          <div className="mt-16 sm:mt-20 pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-[13px] text-muted">
              © Project Bridge 2026. All rights reserved
            </p>

            <div className="flex items-center gap-5 text-ink-soft">
              <a
                href={`mailto:${BRAND_CONFIG.contactEmail}`}
                aria-label="Email Project Bridge"
                className="hover:text-primary transition-colors"
              >
                <Mail className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={scrollToTop}
                aria-label="Back to top"
                title="Back to top"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-line-strong bg-white text-ink-soft hover:border-primary hover:text-primary transition-colors cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Fine Print Colophon */}
          <p className="mt-6 text-[11px] leading-relaxed text-muted">
            Project Bridge is an interactive prototype connecting companies, students, faculty
            advisors, and industry mentors around scoped problem statements. All briefs,
            difficulty scores, people, and cohort profiles on this site are synthetic demo
            data stored locally; reach out at{' '}
            <a
              href={`mailto:${BRAND_CONFIG.contactEmail}`}
              className="underline decoration-[#CFC8D6] hover:text-ink"
            >
              {BRAND_CONFIG.contactEmail}
            </a>{' '}
            for questions about the prototype.
          </p>
        </div>
      </div>

      {/* Bottom Sticky Curtain Reveal: Deep dark banner unveiled as upper footer scrolls away */}
      <div className="sticky bottom-0 z-0 bg-[#08070B] text-white">
        <div className="mx-auto max-w-6xl px-6 sm:px-8 lg:px-10 pt-20 sm:pt-24 pb-16 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Sticker Collage Wordmark */}
            <div className="lg:col-span-5 flex justify-center lg:justify-start">
              <BridgeStickerArt />
            </div>

            {/* Right Newsletter Headline + Pill Subscribe Bar */}
            <div className="lg:col-span-7 space-y-6">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-[1.1] text-white max-w-xl">
                Try the four-party workflow in the demo
              </h2>

              <p className="max-w-lg text-sm leading-relaxed text-white/80">
                This form is part of the prototype: submitting it does not send or
                store your email anywhere.
              </p>
              <form
                onSubmit={handleSubscribe}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-2xl bg-[#1F1D24] border border-white/10 focus-within:border-primary p-1.5 max-w-lg transition-colors"
              >
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email"
                  aria-label="Email address for Project Bridge updates"
                  className="flex-1 bg-transparent px-4 py-2.5 text-sm text-white placeholder:text-[#A79FB0] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#E8F85B] hover:bg-[#F3FF82] active:scale-[0.98] text-ink font-semibold text-sm px-6 py-2.5 shrink-0 transition-all cursor-pointer"
                >
                  {subscribedEmail ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Demo noted</span>
                    </>
                  ) : (
                    <span>Try demo form</span>
                  )}
                </button>
              </form>

              {subscribedEmail && (
                <p role="status" className="text-xs text-[#E8F85B] font-medium">
                  Demo only: {subscribedEmail} was not stored or sent. Use Demo Login above to explore.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
