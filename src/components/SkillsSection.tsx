import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ALL_SKILLS_FLAT, SKILL_GROUPS } from '../data/portfolio';

gsap.registerPlugin(ScrollTrigger);

interface SkillsSectionProps {
  isMobile: boolean;
  prefersReducedMotion: boolean;
}

type DomainFilter = 'All' | 'Salesforce' | 'Languages' | 'Integration' | 'Tools';

const FILTER_OPTIONS: { id: DomainFilter; label: string }[] = [
  { id: 'All', label: 'All Domains' },
  { id: 'Salesforce', label: 'Salesforce' },
  { id: 'Languages', label: 'Languages' },
  { id: 'Integration', label: 'Integration' },
  { id: 'Tools', label: 'Tools' },
];

const DOMAIN_META: Record<
  string,
  { index: string; subtitle: string; summary: string }
> = {
  Salesforce: {
    index: '01',
    subtitle: 'Primary Platform Architecture',
    summary:
      'Multi-cloud engineering across Sales, Service, Revenue/CPQ, Health, Experience, and Agentforce.',
  },
  Languages: {
    index: '02',
    subtitle: 'Core & Query Languages',
    summary:
      'Strongly typed backend logic, modern web interfaces, scripting automation, and relational/SOQL queries.',
  },
  Integration: {
    index: '03',
    subtitle: 'Enterprise Connectivity',
    summary:
      'Resilient API-first integrations, high-volume data loads, and secure authenticated exchange.',
  },
  Tools: {
    index: '04',
    subtitle: 'DevOps, Testing & Delivery',
    summary:
      'Automated CI/CD release governance, unit testing, source control, and build tooling.',
  },
};

// Structured sub-pillars organizing exact Salesforce items from SKILL_GROUPS
const SALESFORCE_PILLARS: { title: string; items: string[] }[] = [
  {
    title: 'Clouds & AI',
    items: [
      'Sales Cloud',
      'Service Cloud',
      'Revenue Cloud / CPQ',
      'Health Cloud',
      'Experience Cloud',
      'Agentforce',
    ],
  },
  {
    title: 'Programmatic & Eventing',
    items: ['Async Apex', 'Flows', 'Platform Events'],
  },
  {
    title: 'Interface & Design System',
    items: ['Lightning Web Components', 'Lightning Design System'],
  },
];

function CornerTicks() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-2.5 top-2.5 h-2.5 w-2.5 border-l border-t border-[var(--accent)]/45"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-2.5 h-2.5 w-2.5 border-r border-t border-[var(--accent)]/45"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2.5 left-2.5 h-2.5 w-2.5 border-b border-l border-[var(--accent)]/45"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2.5 right-2.5 h-2.5 w-2.5 border-b border-r border-[var(--accent)]/45"
      />
    </>
  );
}

export function SkillsSection({
  isMobile,
  prefersReducedMotion,
}: SkillsSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [activeFilter, setActiveFilter] = useState<DomainFilter>('All');

  const salesforceGroup = useMemo(
    () => SKILL_GROUPS.find((g) => g.category === 'Salesforce'),
    []
  );

  const supportingGroups = useMemo(
    () => SKILL_GROUPS.filter((g) => g.category !== 'Salesforce'),
    []
  );

  const showSalesforce =
    activeFilter === 'All' || activeFilter === 'Salesforce';
  const visibleSupporting =
    activeFilter === 'All'
      ? supportingGroups
      : supportingGroups.filter((g) => g.category === activeFilter);

  useEffect(() => {
    if (prefersReducedMotion || !gridRef.current) return;

    const ctx = gsap.context(() => {
      const cards = gridRef.current?.querySelectorAll('.skill-panel');
      if (cards && cards.length > 0) {
        gsap.fromTo(
          cards,
          { opacity: 0, y: isMobile ? 11 : 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.08,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: gridRef.current,
              start: 'top 84%',
              once: true,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [isMobile, prefersReducedMotion]);

  return (
    <section
      id="skills"
      ref={sectionRef}
      data-chapter="06"
      data-title="Skills"
      aria-labelledby="skills-heading"
      className="landscape-compact-section border-t border-[var(--hairline-subtle)] py-18 sm:py-24 md:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-6 md:px-12 lg:px-16">
        {/* Section Header */}
        <div data-chapter-numeral-host="true" className="relative">
          <div className="relative z-10 grid grid-cols-1 gap-6 pb-10 lg:grid-cols-12 lg:items-end lg:gap-12">
            <div className="lg:col-span-3">
              <h2
                id="skills-heading"
                className="text-[13px] font-medium tracking-[0.04em] text-[var(--accent)]"
              >
                <span className="font-mono-tech mr-2 text-xs text-[var(--accent)]">
                  05
                </span>
                Skills
              </h2>
              <p className="mt-3 font-mono-tech text-xs text-[var(--text-muted)]">
                {ALL_SKILLS_FLAT.length} core capabilities · {SKILL_GROUPS.length}{' '}
                domains
              </p>
            </div>

            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end lg:col-span-9">
              <p
                data-chapter-heading="true"
                className="font-editorial text-[clamp(2.8rem,5.2vw,4.5rem)] leading-[0.98] font-light tracking-[-0.025em] text-[var(--text-primary)]"
              >
                Skills<span className="italic text-[var(--accent-strong)]">.</span>
              </p>
              <p
                data-chapter-support="true"
                className="max-w-[40ch] text-sm leading-relaxed text-[var(--text-secondary)]"
              >
                Technical Foundation across the Salesforce platform
              </p>
            </div>
          </div>
        </div>

        {/* Clean Editorial Domain Filter Bar (44px touch targets, 8px+ spacing) */}
        <div
          role="tablist"
          aria-label="Filter technical capabilities by domain"
          data-chapter-stagger="true"
          className="mb-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-b border-[var(--hairline-subtle)] py-2 sm:mb-10 sm:gap-x-7 sm:py-3"
        >
          {FILTER_OPTIONS.map((opt) => {
            const isSelected = activeFilter === opt.id;
            const count =
              opt.id === 'All'
                ? ALL_SKILLS_FLAT.length
                : (SKILL_GROUPS.find((g) => g.category === opt.id)?.items
                    .length ?? 0);

            return (
              <button
                key={opt.id}
                role="tab"
                type="button"
                aria-selected={isSelected}
                onClick={() => setActiveFilter(opt.id)}
                className={`relative inline-flex min-h-[44px] items-center gap-2 py-2 text-sm tracking-[0.02em] transition-colors whitespace-nowrap shrink-0 sm:text-[13px] ${
                  isSelected
                    ? 'font-medium text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`font-mono-tech text-[11px] ${
                    isSelected
                      ? 'text-[var(--accent-strong)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {String(count).padStart(2, '0')}
                </span>
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[9px] h-[2px] bg-[var(--accent)] sm:-bottom-[13px]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Structured Executive Architecture Matrix */}
        <div ref={gridRef} className="space-y-6 lg:space-y-8">
          {/* Featured Primary Panel: Salesforce Platform Architecture */}
          {showSalesforce && salesforceGroup && (
            <div className="skill-panel luxury-panel sheen-surface relative border border-[var(--hairline)] p-7 sm:p-9 lg:p-10">
              <CornerTicks />

              {/* Subtle Top Salesforce Accent Bar */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[var(--color-sf-blue)]/75 via-[var(--accent)]/60 to-transparent"
              />

              <div className="grid grid-cols-1 gap-8 border-b border-[var(--hairline-subtle)] pb-7 lg:grid-cols-12 lg:items-end">
                <div className="space-y-2 lg:col-span-5">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-tech text-xs text-[var(--accent)]">
                      {DOMAIN_META.Salesforce.index}
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-[var(--color-sf-blue)]"
                    />
                    <span className="text-xs font-medium tracking-[0.04em] text-[var(--text-muted)]">
                      {DOMAIN_META.Salesforce.subtitle}
                    </span>
                  </div>
                  <h3 className="font-editorial text-[clamp(2rem,3vw,2.75rem)] leading-[1.05] font-light text-[var(--text-primary)]">
                    {salesforceGroup.category}
                  </h3>
                </div>

                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end lg:col-span-7">
                  <p className="max-w-[54ch] text-sm leading-[1.65] text-[var(--text-secondary)]">
                    {DOMAIN_META.Salesforce.summary}
                  </p>
                  <span className="font-mono-tech text-xs text-[var(--accent-strong)] shrink-0">
                    {String(salesforceGroup.items.length).padStart(2, '0')}{' '}
                    modules
                  </span>
                </div>
              </div>

              {/* Three Organized Architectural Pillars */}
              <div className="mt-7 grid grid-cols-1 gap-7 md:grid-cols-3 md:gap-8">
                {SALESFORCE_PILLARS.map((pillar, pillarIdx) => {
                  // Only render items guaranteed present in SKILL_GROUPS
                  const validItems = pillar.items.filter((item) =>
                    salesforceGroup.items.includes(item)
                  );
                  return (
                    <div
                      key={pillar.title}
                      className={`space-y-3.5 ${
                        pillarIdx > 0
                          ? 'border-t border-[var(--hairline-subtle)] pt-6 md:border-t-0 md:border-l md:pt-0 md:pl-7'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="font-mono-tech text-[11px] tracking-[0.06em] text-[var(--accent-strong)] uppercase">
                          {pillar.title}
                        </h4>
                        <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                          0{validItems.length}
                        </span>
                      </div>

                      <ul className="grid grid-cols-1 gap-2">
                        {validItems.map((skill) => (
                          <li
                            key={skill}
                            className="flex items-center justify-between border border-[var(--hairline-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-[14px] text-[var(--text-primary)] transition-colors duration-200 hover:border-[var(--hairline-strong)] hover:bg-[var(--bg-surface-hover)]"
                          >
                            <span>{skill}</span>
                            <span
                              aria-hidden="true"
                              className="h-1 w-1 rounded-full bg-[var(--accent)]"
                            />
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Supporting Domains: Languages, Integration, Tools */}
          {visibleSupporting.length > 0 && (
            <div
              className={`grid grid-cols-1 gap-6 lg:gap-8 ${
                visibleSupporting.length === 1
                  ? 'lg:grid-cols-1'
                  : 'md:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {visibleSupporting.map((group) => {
                const meta = DOMAIN_META[group.category] ?? {
                  index: '00',
                  subtitle: 'Domain',
                  summary: '',
                };

                return (
                  <div
                    key={group.category}
                    className="skill-panel luxury-panel sheen-surface relative flex flex-col justify-between border border-[var(--hairline)] p-6 sm:p-7"
                  >
                    <CornerTicks />

                    <div>
                      <div className="flex items-baseline justify-between gap-4 border-b border-[var(--hairline-subtle)] pb-5">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                            <span className="font-mono-tech text-[var(--accent)]">
                              {meta.index}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{meta.subtitle}</span>
                          </div>
                          <h3 className="font-editorial text-[30px] leading-tight font-light text-[var(--text-primary)]">
                            {group.category}
                          </h3>
                        </div>

                        <span className="font-mono-tech text-xs text-[var(--accent-strong)] shrink-0">
                          {String(group.items.length).padStart(2, '0')}
                        </span>
                      </div>

                      {meta.summary && (
                        <p className="mt-4 text-[13px] leading-[1.6] text-[var(--text-secondary)]">
                          {meta.summary}
                        </p>
                      )}

                      <ul
                        className={`mt-6 grid gap-2 ${
                          group.items.length >= 8
                            ? 'grid-cols-2'
                            : 'grid-cols-1'
                        }`}
                      >
                        {group.items.map((skill) => (
                          <li
                            key={skill}
                            className="flex items-center justify-between border border-[var(--hairline-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-[13.5px] text-[var(--text-primary)] transition-colors duration-200 hover:border-[var(--hairline-strong)] hover:bg-[var(--bg-surface-hover)]"
                          >
                            <span className="truncate">{skill}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function SkillsMarquee({
  isTabVisible = true,
}: {
  isTabVisible?: boolean;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const paused = !inView || !isTabVisible;

  return (
    <div
      ref={wrapperRef}
      className="marquee-wrapper hidden overflow-hidden border-t border-b border-[var(--hairline-subtle)] py-5 md:block"
    >
      {/* Screen-reader accessible flat text fallback */}
      <p className="sr-only">
        Complete skills list: {ALL_SKILLS_FLAT.join(', ')}.
      </p>

      <div
        aria-hidden="true"
        className={`marquee-track ${paused ? 'anim-paused' : ''}`}
      >
        {[0, 1].map((loopIdx) => (
          <div
            key={loopIdx}
            className="flex shrink-0 items-center gap-6 pr-6 text-sm tracking-[0.02em] text-[var(--text-muted)]"
          >
            {ALL_SKILLS_FLAT.map((skill) => (
              <span
                key={`${loopIdx}-${skill}`}
                className="inline-flex items-center gap-6 whitespace-nowrap"
              >
                <span>{skill}</span>
                <span className="text-[var(--accent)]">·</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
