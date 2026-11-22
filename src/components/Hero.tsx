import { lazy, Suspense, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { ArrowDown, ArrowUpRight, Download } from 'lucide-react';
import { PROFILE, RESUME_URL } from '../data/portfolio';
import { Magnetic } from './Magnetic';
import { ObsidianStaticSurface, SculptureErrorBoundary } from './ObsidianFallback';

gsap.registerPlugin(SplitText);

const LazyObsidianSculpture = lazy(() => import('./ObsidianSculpture'));

interface HeroProps {
  ready: boolean;
  theme: 'dark' | 'light';
  isTouchDevice: boolean;
  prefersReducedMotion: boolean;
  onViewProjects: () => void;
}

export function Hero({
  ready,
  theme,
  isTouchDevice,
  prefersReducedMotion,
  onViewProjects,
}: HeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const metaRef = useRef<HTMLDivElement>(null);
  const sublineRef = useRef<HTMLParagraphElement>(null);
  const smallLineRef = useRef<HTMLParagraphElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ready || prefersReducedMotion) return;
    const headline = headlineRef.current;
    if (!headline) return;

    let split: SplitText | null = null;

    const ctx = gsap.context(() => {
      split = SplitText.create(headline, {
        type: 'lines',
        mask: 'lines',
      });

      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
      });

      if (metaRef.current) {
        tl.fromTo(
          metaRef.current,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.6 },
          0
        );
      }

      tl.fromTo(
        split.lines,
        { yPercent: 112, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.95,
          stagger: 0.11,
          ease: 'power4.out',
        },
        0.08
      );

      if (sublineRef.current) {
        tl.fromTo(
          sublineRef.current,
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 0.72 },
          0.32
        );
      }

      if (smallLineRef.current) {
        tl.fromTo(
          smallLineRef.current,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.65 },
          0.44
        );
      }

      if (actionsRef.current) {
        tl.fromTo(
          actionsRef.current,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.65 },
          0.54
        );
      }

      if (visualRef.current) {
        tl.fromTo(
          visualRef.current,
          { opacity: 0, scale: 0.985 },
          {
            opacity: 1,
            scale: 1,
            duration: 1.05,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
          0.2
        );
      }
    }, sectionRef);

    return () => {
      split?.revert();
      ctx.revert();
    };
  }, [ready, prefersReducedMotion]);

  const disableInteractiveMotion = isTouchDevice || prefersReducedMotion;

  return (
    <section
      id="top"
      ref={sectionRef}
      className="gallery-ambient-light relative flex min-h-screen flex-col justify-between overflow-x-clip pt-24 pb-12 md:pt-28 lg:pt-32"
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center px-6 md:px-12 lg:px-16">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Left Editorial Column (6 cols) */}
          <div className="relative z-10 flex flex-col justify-between py-2 lg:col-span-6">
            <div className="space-y-8 md:space-y-10">
              {/* Quiet status indicator with tiny Salesforce-blue accent dot */}
              <div
                ref={metaRef}
                className="flex flex-wrap items-center gap-3 text-[13px] text-[var(--text-secondary)]"
              >
                <span className="inline-flex items-center gap-2.5 text-[var(--text-primary)]">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-[var(--color-sf-blue)]"
                  />
                  <span className="tracking-[0.02em] font-medium">{PROFILE.status}</span>
                </span>
                <span aria-hidden="true" className="text-[var(--accent)]">
                  ·
                </span>
                <span className="font-mono-tech text-xs text-[var(--text-secondary)]">
                  {PROFILE.location}
                </span>
              </div>

              {/* Hero Display Name in Cormorant Garamond */}
              <h1
                ref={headlineRef}
                className="font-editorial text-[clamp(3.9rem,8.8vw,8.4rem)] leading-[0.9] font-light tracking-[-0.025em] text-[var(--text-primary)]"
              >
                Samyak <span className="italic text-[var(--accent-strong)]">Kala</span>
              </h1>

              {/* Editorial Subline & Small Line */}
              <div className="max-w-[54ch] space-y-4">
                <p
                  ref={sublineRef}
                  className="text-xl leading-[1.42] font-light tracking-[-0.01em] text-[var(--text-primary)] sm:text-2xl md:text-[25px]"
                >
                  {PROFILE.heroSubline}
                </p>
                <p
                  ref={smallLineRef}
                  className="max-w-[50ch] text-[15px] leading-[1.7] text-[var(--text-secondary)] md:text-base"
                >
                  {PROFILE.heroSmallLine}
                </p>
              </div>
            </div>

            {/* Primary & Secondary CTAs with understated magnetic pull */}
            <div
              ref={actionsRef}
              className="mt-10 flex flex-wrap items-center gap-4 pt-4 md:mt-14"
            >
              <Magnetic disabled={disableInteractiveMotion}>
                <button
                  type="button"
                  onClick={onViewProjects}
                  className="sheen-surface inline-flex min-h-[50px] items-center gap-3 border border-[var(--hairline-strong)] bg-[var(--btn-primary-bg)] px-8 py-3 text-sm font-medium tracking-[0.02em] text-[var(--btn-primary-text)] transition-colors hover:bg-[var(--btn-primary-bg-hover)] whitespace-nowrap shrink-0"
                >
                  <span>View projects</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </Magnetic>

              <Magnetic disabled={disableInteractiveMotion}>
                <a
                  href={RESUME_URL}
                  download="Samyak_Kala_Resume.pdf"
                  className="sheen-surface luxury-panel inline-flex min-h-[50px] items-center gap-3 border border-[var(--hairline)] px-8 py-3 text-sm font-normal tracking-[0.02em] text-[var(--text-primary)] transition-colors hover:text-[var(--accent-strong)] whitespace-nowrap shrink-0"
                >
                  <span>Download resume</span>
                  <Download className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                </a>
              </Magnetic>
            </div>
          </div>

          {/* Right Frameless Blended Avatar Stage (6 cols) */}
          <div
            ref={visualRef}
            className="relative flex min-h-[440px] items-center justify-center sm:min-h-[540px] lg:col-span-6 lg:min-h-[660px]"
          >
            {isTouchDevice ? (
              <ObsidianStaticSurface theme={theme} />
            ) : (
              <SculptureErrorBoundary theme={theme}>
                <Suspense fallback={<ObsidianStaticSurface theme={theme} />}>
                  <LazyObsidianSculpture
                    prefersReducedMotion={prefersReducedMotion}
                    theme={theme}
                  />
                </Suspense>
              </SculptureErrorBoundary>
            )}
          </div>
        </div>
      </div>

      {/* Subtle bottom hairline & scroll affordance */}
      <div className="mx-auto mt-14 w-full max-w-[1440px] px-6 md:px-12 lg:px-16">
        <div className="flex items-center justify-between border-t border-[var(--hairline-subtle)] pt-5 text-xs text-[var(--text-secondary)]">
          <span className="font-mono-tech text-[11px] tracking-[0.04em] text-[var(--text-muted)]">
            SALESFORCE DEVELOPER · APEX, LWC &amp; REVENUE CLOUD
          </span>
          <a
            href="#about"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('about')?.scrollIntoView({
                behavior: prefersReducedMotion ? 'auto' : 'smooth',
              });
            }}
            className="editorial-link inline-flex items-center gap-2 text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-strong)]"
          >
            <span>Scroll to explore</span>
            <ArrowDown className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
