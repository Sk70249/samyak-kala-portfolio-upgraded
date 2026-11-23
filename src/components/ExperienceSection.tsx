import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  EDUCATION,
  EXPERIENCE_ITEMS,
  type ExperienceItem,
} from '../data/portfolio';

gsap.registerPlugin(ScrollTrigger);

interface ExperienceSectionProps {
  isDesktop: boolean;
  isPortrait: boolean;
  isTouchDevice: boolean;
  prefersReducedMotion: boolean;
}

function RolePanelContent({
  item,
  shouldCount,
  prefersReducedMotion,
  compact = false,
}: {
  item: ExperienceItem;
  shouldCount: boolean;
  prefersReducedMotion: boolean;
  compact?: boolean;
}) {
  const numRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const animatedRef = useRef(false);
  const tweensRef = useRef<gsap.core.Tween[]>([]);

  useEffect(() => {
    tweensRef.current.forEach((t) => t.kill());
    tweensRef.current = [];

    if (prefersReducedMotion) {
      item.metrics.forEach((metric, idx) => {
        const el = numRefs.current[idx];
        if (el) el.textContent = `${metric.target}${metric.suffix}`;
      });
      animatedRef.current = true;
      return;
    }

    if (!shouldCount) {
      animatedRef.current = false;
      item.metrics.forEach((metric, idx) => {
        const el = numRefs.current[idx];
        if (el) el.textContent = `0${metric.suffix}`;
      });
      return;
    }

    if (animatedRef.current) return;
    animatedRef.current = true;

    item.metrics.forEach((metric, idx) => {
      const el = numRefs.current[idx];
      if (!el) return;
      el.textContent = `0${metric.suffix}`;
      const counter = { val: 0 };
      const tween = gsap.to(counter, {
        val: metric.target,
        duration: 1.15,
        delay: idx * 0.1,
        ease: 'power2.out',
        onUpdate: () => {
          el.textContent = `${Math.round(counter.val)}${metric.suffix}`;
        },
        onComplete: () => {
          el.textContent = `${metric.target}${metric.suffix}`;
        },
      });
      tweensRef.current.push(tween);
    });

    return () => {
      tweensRef.current.forEach((t) => t.kill());
      tweensRef.current = [];
    };
  }, [shouldCount, prefersReducedMotion, item.metrics]);

  return (
    <div
      className={
        compact
          ? 'grid w-full grid-cols-1 gap-7 md:gap-9 lg:grid-cols-12 lg:gap-12'
          : 'mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-10 px-6 md:px-12 lg:grid-cols-12 lg:gap-12 lg:px-16'
      }
    >
      {/* Left 5 columns: Company, Role, Dates, Impact Metrics */}
      <div className="flex flex-col justify-between gap-7 sm:gap-8 lg:col-span-5">
        <div className="space-y-3.5 sm:space-y-4">
          <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-[var(--accent)]">
            <span className="font-mono-tech text-xs text-[var(--accent)]">
              {item.index}
            </span>
            <span aria-hidden="true" className="text-[var(--accent)]/60">
              /
            </span>
            <span className="font-medium text-[var(--text-primary)] tracking-[0.02em]">
              {item.company}
            </span>
          </div>

          <h3 className="font-editorial text-[clamp(2rem,6vw,4.25rem)] leading-[1.02] font-light tracking-[-0.02em] text-[var(--text-primary)]">
            {item.role}
          </h3>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[var(--text-secondary)]">
            <span className="font-mono-tech text-xs text-[var(--text-secondary)]">
              {item.period}
            </span>
            <span aria-hidden="true" className="text-[var(--accent)]">
              ·
            </span>
            <span>{item.location}</span>
          </div>
        </div>

        {/* Quiet count-up metrics */}
        <div className="grid grid-cols-3 gap-3 border-t border-[var(--hairline)] pt-5 sm:gap-4 sm:pt-6">
          {item.metrics.map((metric, idx) => (
            <div key={metric.label} className="space-y-1 sm:space-y-1.5">
              <div className="font-editorial tabular text-2xl font-light text-[var(--accent-strong)] sm:text-3xl md:text-4xl">
                <span
                  ref={(el) => {
                    numRefs.current[idx] = el;
                  }}
                >
                  {prefersReducedMotion
                    ? `${metric.target}${metric.suffix}`
                    : `0${metric.suffix}`}
                </span>
              </div>
              <p className="text-xs leading-snug text-[var(--text-secondary)]">
                {metric.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Right 7 columns: Exact Highlights (min 16px body text) */}
      <div className="lg:col-span-7 lg:pl-6">
        <ul className="divide-y divide-[var(--hairline-subtle)] border-t border-b border-[var(--hairline-subtle)]">
          {item.highlights.map((bullet, idx) => (
            <li
              key={bullet}
              className="grid grid-cols-[28px_1fr] items-baseline gap-3.5 py-4 sm:grid-cols-[30px_1fr] sm:gap-4 md:py-5"
            >
              <span className="font-mono-tech text-[11px] text-[var(--accent)]">
                0{idx + 1}
              </span>
              <p className="max-w-[60ch] text-base leading-[1.66] text-[var(--text-primary)]">
                {bullet}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function ExperienceSection({
  isDesktop,
  isPortrait,
  isTouchDevice,
  prefersReducedMotion,
}: ExperienceSectionProps) {
  const pinWrapperRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const verticalTimelineRef = useRef<HTMLDivElement>(null);
  const verticalProgressRef = useRef<HTMLDivElement>(null);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const mobileCardsRef = useRef<(HTMLDivElement | null)[]>([]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [reachedPanels, setReachedPanels] = useState<boolean[]>([
    false,
    false,
    false,
  ]);

  // No pinned horizontal sections below 1024px, in portrait, on touch devices, or with reduced motion
  const useHorizontalPin =
    isDesktop && !isPortrait && !isTouchDevice && !prefersReducedMotion;

  useEffect(() => {
    const markReached = (idx: number) => {
      setReachedPanels((prev) => {
        if (prev[idx]) return prev;
        const next = [...prev];
        next[idx] = true;
        return next;
      });
    };

    if (prefersReducedMotion) {
      setReachedPanels(EXPERIENCE_ITEMS.map(() => true));
      return;
    }

    setReachedPanels(EXPERIENCE_ITEMS.map(() => false));

    if (!useHorizontalPin) {
      // Vertical scroll triggers + vertical progress hairline on mobile/tablet/touch
      const ctx = gsap.context(() => {
        if (verticalTimelineRef.current && verticalProgressRef.current) {
          gsap.fromTo(
            verticalProgressRef.current,
            { scaleY: 0.06 },
            {
              scaleY: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: verticalTimelineRef.current,
                start: 'top 72%',
                end: 'bottom 78%',
                scrub: 0.35,
              },
            }
          );
        }

        mobileCardsRef.current.forEach((card, idx) => {
          if (!card) return;
          ScrollTrigger.create({
            trigger: card,
            start: 'top 82%',
            once: true,
            onEnter: () => {
              setActiveIndex(idx);
              markReached(idx);
            },
          });
        });
      });

      return () => ctx.revert();
    }

    const wrapper = pinWrapperRef.current;
    const track = trackRef.current;
    if (!wrapper || !track) return;

    const totalPanels = EXPERIENCE_ITEMS.length;

    const ctx = gsap.context(() => {
      // Dedicated entrance trigger so Panel 0 metrics visibly count up right as Experience enters view
      ScrollTrigger.create({
        trigger: wrapper,
        start: 'top 76%',
        once: true,
        onEnter: () => markReached(0),
      });

      const tween = gsap.to(track, {
        xPercent: -((totalPanels - 1) * 100) / totalPanels,
        ease: 'none',
        scrollTrigger: {
          trigger: wrapper,
          pin: true,
          scrub: 0.75,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          end: () => `+=${window.innerWidth * (totalPanels - 1) * 0.95}`,
          onEnter: () => {
            markReached(0);
          },
          onUpdate: (self) => {
            if (progressBarRef.current) {
              progressBarRef.current.style.transform = `scaleX(${Math.max(
                0.04,
                self.progress
              )})`;
            }

            // Guard with self.isActive so initial ScrollTrigger.refresh() at page load
            // never prematurely triggers panel 0's count-up while still off-screen
            if (!self.isActive) return;

            const idx = Math.min(
              totalPanels - 1,
              Math.round(self.progress * (totalPanels - 1))
            );
            setActiveIndex(idx);

            if (idx === 0) {
              markReached(0);
            } else if (self.progress >= 0.24 && idx >= 1) {
              markReached(1);
            }
            if (self.progress >= 0.7 && totalPanels >= 3) {
              markReached(2);
            }
          },
        },
      });

      scrollTriggerRef.current = tween.scrollTrigger ?? null;
    }, wrapper);

    return () => {
      scrollTriggerRef.current = null;
      ctx.revert();
    };
  }, [useHorizontalPin, prefersReducedMotion]);

  const jumpToPanel = (panelIdx: number) => {
    const st = scrollTriggerRef.current;
    if (!st) return;
    const totalPanels = EXPERIENCE_ITEMS.length;
    const targetProgress = panelIdx / (totalPanels - 1);
    const targetY = st.start + (st.end - st.start) * targetProgress;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  return (
    <section
      id="experience"
      aria-labelledby="experience-heading"
      className="border-t border-[var(--hairline-subtle)] bg-transparent transition-colors duration-300"
    >
      {useHorizontalPin ? (
        <div
          ref={pinWrapperRef}
          className="relative flex min-h-[100dvh] flex-col justify-between overflow-hidden pt-24 pb-12"
        >
          {/* Pinned Header + Role Tabs + Champagne Progress Hairline */}
          <div className="mx-auto w-full max-w-[1440px] px-6 md:px-12 lg:px-16">
            <div className="flex flex-wrap items-center justify-between gap-6">
              <div className="flex items-center gap-6">
                <h2
                  id="experience-heading"
                  className="text-[13px] font-medium tracking-[0.04em] text-[var(--accent)]"
                >
                  <span className="font-mono-tech mr-2 text-xs text-[var(--accent)]">
                    02
                  </span>
                  Experience
                </h2>
                <span className="font-mono-tech text-xs text-[var(--text-secondary)]">
                  0{activeIndex + 1} / 0{EXPERIENCE_ITEMS.length}
                </span>
              </div>

              <div className="flex items-center gap-6">
                {EXPERIENCE_ITEMS.map((role, idx) => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => jumpToPanel(idx)}
                    className={`min-h-[44px] text-xs transition-colors whitespace-nowrap shrink-0 ${
                      activeIndex === idx
                        ? 'font-medium text-[var(--accent-strong)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="font-mono-tech mr-1.5 text-[11px]">
                      {role.index}
                    </span>
                    {role.company}
                  </button>
                ))}
              </div>
            </div>

            {/* Thin Champagne Progress Hairline */}
            <div className="mt-4 h-[1px] w-full overflow-hidden bg-[var(--hairline-subtle)]">
              <div
                ref={progressBarRef}
                style={{ transform: 'scaleX(0.04)' }}
                className="h-full w-full origin-left bg-gradient-to-r from-[var(--accent)] to-[var(--accent-strong)] will-change-transform"
              />
            </div>
          </div>

          {/* Horizontal 3-Panel Track */}
          <div
            ref={trackRef}
            className="flex items-center will-change-transform"
            style={{ width: `${EXPERIENCE_ITEMS.length * 100}%` }}
          >
            {EXPERIENCE_ITEMS.map((item, idx) => (
              <div
                key={item.id}
                className="flex shrink-0 items-center py-8"
                style={{ width: `${100 / EXPERIENCE_ITEMS.length}%` }}
              >
                <RolePanelContent
                  item={item}
                  shouldCount={reachedPanels[idx]}
                  prefersReducedMotion={prefersReducedMotion}
                />
              </div>
            ))}
          </div>

          {/* Quiet Footer Cue inside pinned stage */}
          <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between px-6 text-xs text-[var(--text-muted)] md:px-12 lg:px-16">
            <span>Scroll to advance career timeline</span>
            <span>5+ years enterprise Salesforce engineering</span>
          </div>
        </div>
      ) : (
        /* Vertical Timeline with Left Progress Hairline on Mobile, Tablet, Touch & Reduced Motion */
        <div className="landscape-compact-section py-18 sm:py-24 md:py-28">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-6 md:px-12 lg:px-16">
            <div className="mb-10 flex flex-wrap items-baseline justify-between gap-4 sm:mb-14">
              <h2
                id="experience-heading"
                className="font-sans text-[13px] font-medium tracking-[0.04em] text-[var(--accent)]"
              >
                <span className="font-mono-tech mr-2 text-xs text-[var(--accent)]">
                  02
                </span>
                Experience
              </h2>
              <span className="font-mono-tech text-xs text-[var(--text-muted)]">
                5+ years enterprise Salesforce engineering
              </span>
            </div>

            <div
              ref={verticalTimelineRef}
              className="relative pl-6 sm:pl-9 md:pl-11"
            >
              {/* Static Base Vertical Rail */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-3 left-[5px] top-3 w-px bg-[var(--hairline-subtle)] sm:left-[7px]"
              />
              {/* Scroll-Scrubbed Champagne Progress Hairline */}
              <div
                ref={verticalProgressRef}
                aria-hidden="true"
                style={{
                  transform: prefersReducedMotion ? 'scaleY(1)' : 'scaleY(0.06)',
                }}
                className="pointer-events-none absolute bottom-3 left-[5px] top-3 w-px origin-top bg-gradient-to-b from-[var(--accent)] via-[var(--accent-strong)] to-[var(--accent)] will-change-transform sm:left-[7px]"
              />

              <div className="space-y-8 sm:space-y-12">
                {EXPERIENCE_ITEMS.map((item, idx) => {
                  const isReached = reachedPanels[idx];
                  return (
                    <div
                      key={item.id}
                      ref={(el) => {
                        mobileCardsRef.current[idx] = el;
                      }}
                      className="relative"
                    >
                      {/* Timeline Node Marker */}
                      <span
                        aria-hidden="true"
                        className={`absolute -left-6 top-7 h-[11px] w-[11px] rounded-full border transition-colors duration-300 sm:-left-9 sm:top-8 sm:h-[15px] sm:w-[15px] md:-left-11 ${
                          isReached
                            ? 'border-[var(--accent-strong)] bg-[var(--accent)]'
                            : 'border-[var(--hairline-strong)] bg-[var(--bg-canvas)]'
                        }`}
                      />

                      <div className="luxury-panel border border-[var(--hairline)] p-5 sm:p-8">
                        <RolePanelContent
                          item={item}
                          shouldCount={isReached}
                          prefersReducedMotion={prefersReducedMotion}
                          compact
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Education Block */}
      <div
        data-chapter-content
        className="luxury-panel border-t border-[var(--hairline)] py-14 sm:py-16 md:py-20"
      >
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-5 px-5 sm:gap-6 sm:px-6 md:px-12 lg:grid-cols-12 lg:items-baseline lg:gap-12 lg:px-16">
          <div className="lg:col-span-3">
            <h3
              data-chapter-detail
              className="text-[13px] font-medium tracking-[0.04em] text-[var(--accent)]"
            >
              Education
            </h3>
          </div>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-baseline lg:col-span-9">
            <div className="space-y-1.5">
              <p className="font-editorial text-2xl font-light text-[var(--text-primary)] md:text-3xl">
                {EDUCATION.degree}
              </p>
              <p className="text-base text-[var(--text-secondary)] sm:text-sm">
                {EDUCATION.institution}, {EDUCATION.location}
              </p>
            </div>
            <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)] shrink-0">
              <span className="font-mono-tech text-xs">{EDUCATION.period}</span>
              <span aria-hidden="true" className="text-[var(--accent)]">
                ·
              </span>
              <span className="font-mono-tech text-xs font-medium text-[var(--accent-strong)]">
                {EDUCATION.grade}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
