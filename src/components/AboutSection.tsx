import { useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ABOUT_STATS, PROFILE } from '../data/portfolio';

gsap.registerPlugin(ScrollTrigger);

interface AboutSectionProps {
  prefersReducedMotion: boolean;
}

export function AboutSection({ prefersReducedMotion }: AboutSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);

  const words = useMemo(() => PROFILE.summary.split(' '), []);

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
          { opacity: 0, y: 18 },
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
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  return (
    <section
      id="about"
      ref={sectionRef}
      aria-labelledby="about-heading"
      className="border-t border-[var(--hairline-subtle)] py-24 md:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-12 lg:px-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Asymmetric Left Rail (3 cols) */}
          <div className="lg:col-span-3">
            <h2
              id="about-heading"
              className="text-[13px] font-medium tracking-[0.04em] text-[var(--accent)]"
            >
              <span className="font-mono-tech mr-2 text-xs text-[var(--accent)]">01</span>
              About
            </h2>
            <p className="mt-4 max-w-[24ch] text-sm leading-relaxed text-[var(--text-secondary)]">
              Architecture, automation, and dependable enterprise delivery.
            </p>
          </div>

          {/* Right Editorial Feature (9 cols) */}
          <div className="lg:col-span-9">
            <p
              ref={textRef}
              className="font-editorial max-w-[33ch] text-[clamp(2rem,3.6vw,3.45rem)] leading-[1.22] font-light tracking-[-0.012em] text-[var(--text-primary)]"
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

            {/* Three quiet stat blocks with crisp hairline rhythm */}
            <div
              ref={statsRef}
              className="mt-16 grid grid-cols-1 gap-8 border-t border-[var(--hairline)] pt-10 sm:grid-cols-3 sm:divide-x sm:divide-[var(--hairline-subtle)] lg:mt-20"
            >
              {ABOUT_STATS.map((stat, idx) => (
                <div
                  key={stat.label}
                  className={`stat-item space-y-2 ${idx > 0 ? 'sm:pl-8' : ''}`}
                >
                  <div className="font-editorial tabular text-4xl font-light tracking-[-0.02em] text-[var(--accent-strong)] md:text-5xl">
                    {stat.value}
                  </div>
                  <div className="text-sm text-[var(--text-secondary)]">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
