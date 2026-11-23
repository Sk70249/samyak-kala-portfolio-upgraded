import { useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ABOUT_STATS, PROFILE } from '../data/portfolio';

gsap.registerPlugin(ScrollTrigger);

interface AboutSectionProps {
  isMobile: boolean;
  prefersReducedMotion: boolean;
}

function parseLeadingNumber(value: string): { target: number; suffix: string } | null {
  const match = value.match(/^(\d+)(.*)$/);
  if (!match) return null;
  return { target: Number(match[1]), suffix: match[2] };
}

export function AboutSection({ isMobile, prefersReducedMotion }: AboutSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const countRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const words = useMemo(() => PROFILE.summary.split(' '), []);
  const parsedStats = useMemo(
    () =>
      ABOUT_STATS.map((stat) => ({
        ...stat,
        parsed: parseLeadingNumber(stat.value),
      })),
    []
  );

  useEffect(() => {
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      const wordEls = textRef.current?.querySelectorAll('.about-word');
      if (wordEls && wordEls.length > 0 && textRef.current) {
        gsap.fromTo(
          wordEls,
          { opacity: 0.44 },
          {
            opacity: 1,
            stagger: 0.04,
            ease: 'none',
            scrollTrigger: {
              trigger: textRef.current,
              start: 'top 84%',
              end: 'bottom 52%',
              scrub: 0.55,
            },
          }
        );
      }

      if (statsRef.current) {
        const items = statsRef.current.querySelectorAll('.stat-item');
        gsap.fromTo(
          items,
          { opacity: 0, y: isMobile ? 11 : 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: statsRef.current,
              start: 'top 85%',
              once: true,
            },
          }
        );

        // Count-up animation for 5+ years, 50%, and 10 certifications using gsap.to + snap + textContent
        parsedStats.forEach((stat, idx) => {
          const el = countRefs.current[idx];
          if (!el || !stat.parsed) return;

          gsap.fromTo(
            el,
            { textContent: 0 },
            {
              textContent: stat.parsed.target,
              duration: 1.25,
              delay: idx * 0.1,
              ease: 'power2.out',
              snap: { textContent: 1 },
              scrollTrigger: {
                trigger: statsRef.current,
                start: 'top 85%',
                once: true,
              },
            }
          );
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [isMobile, prefersReducedMotion, parsedStats]);

  return (
    <section
      id="about"
      ref={sectionRef}
      data-chapter="02"
      data-title="About"
      aria-labelledby="about-heading"
      className="landscape-compact-section relative border-t border-[var(--hairline-subtle)] py-18 sm:py-24 md:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-6 md:px-12 lg:px-16">
        <div data-chapter-numeral-host="true" className="relative">
          <div className="relative z-10 grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Asymmetric Left Rail (3 cols) */}
          <div className="lg:col-span-3">
            <h2
              id="about-heading"
              className="text-[13px] font-medium tracking-[0.04em] text-[var(--accent)]"
            >
              <span className="font-mono-tech mr-2 text-xs text-[var(--accent)]">01</span>
              About
            </h2>
            <p
              data-chapter-support="true"
              className="mt-3 max-w-[26ch] text-base leading-relaxed text-[var(--text-secondary)] sm:mt-4 sm:text-sm"
            >
              Architecture, automation, and dependable enterprise delivery.
            </p>
          </div>

          {/* Right Editorial Feature (9 cols) */}
          <div className="lg:col-span-9">
            <p
              ref={textRef}
              className="font-editorial max-w-[46ch] text-[clamp(1.25rem,2.7vw,2.58rem)] leading-[1.34] font-light tracking-[-0.01em] text-[var(--text-primary)]"
            >
              {words.map((word, idx) => (
                <span
                  key={`${word}-${idx}`}
                  className="about-word inline-block will-change-[opacity]"
                  style={{ opacity: prefersReducedMotion ? 1 : 0.44 }}
                >
                  {word}
                  {idx < words.length - 1 ? '\u00A0' : ''}
                </span>
              ))}
            </p>

            {/* Three quiet stat blocks with crisp hairline rhythm & count-up */}
            <div
              ref={statsRef}
              className="mt-12 grid grid-cols-1 gap-6 border-t border-[var(--hairline)] pt-8 sm:mt-16 sm:grid-cols-3 sm:gap-8 sm:divide-x sm:divide-[var(--hairline-subtle)] sm:pt-10 lg:mt-20"
            >
              {parsedStats.map((stat, idx) => (
                <div
                  key={stat.label}
                  className={`stat-item space-y-1.5 sm:space-y-2 ${
                    idx > 0
                      ? 'border-t border-[var(--hairline-subtle)] pt-5 sm:border-t-0 sm:pt-0 sm:pl-8'
                      : ''
                  }`}
                >
                  <div className="font-editorial tabular text-4xl font-light tracking-[-0.02em] text-[var(--accent-strong)] md:text-5xl">
                    {stat.parsed ? (
                      <>
                        <span
                          ref={(el) => {
                            countRefs.current[idx] = el;
                          }}
                        >
                          {stat.parsed.target}
                        </span>
                        <span>{stat.parsed.suffix}</span>
                      </>
                    ) : (
                      stat.value
                    )}
                  </div>
                  <div className="text-base text-[var(--text-secondary)] sm:text-sm">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
          </div>
        </div>
      </div>
    </section>
  );
}
