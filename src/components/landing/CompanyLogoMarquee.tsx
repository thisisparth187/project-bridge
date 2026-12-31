/**
 * Illustrative brief areas for the demo dataset.
 * Deliberately generic: no real company names or logos, so nothing here
 * implies a partnership that does not exist.
 */
const BRIEF_AREAS = [
  'Healthcare Imaging',
  'Energy & IoT',
  'Industrial Automation',
  'Retail Analytics',
  'Supply Chain',
  'EdTech & Accessibility',
  'Smart Mobility',
  'Climate Data',
] as const;

export function CompanyLogoMarquee() {
  const trackItems = [...BRIEF_AREAS, ...BRIEF_AREAS];

  return (
    <section
      aria-label="Sample brief areas in this demo"
      className="overflow-hidden border-b border-line bg-white py-10 sm:py-12"
    >
      <div className="mx-auto mb-6 max-w-6xl px-4 text-center sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted sm:text-sm">
          Sample brief areas in this prototype — illustrative, not partner logos
        </p>
      </div>

      <div className="marquee-wrapper marquee-fade-mask relative w-full overflow-hidden">
        <div className="animate-marquee-rtl items-center gap-3 px-3">
          {trackItems.map((area, index) => (
            <span
              key={`${area}-${index}`}
              aria-hidden={index >= BRIEF_AREAS.length}
              className="shrink-0 select-none whitespace-nowrap rounded-full border border-line bg-surface-muted px-4 py-2 font-display text-sm font-semibold tracking-tight text-body"
            >
              {area}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
