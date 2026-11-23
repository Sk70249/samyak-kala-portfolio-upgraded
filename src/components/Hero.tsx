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
  isDesktop: boolean;
  isMobile: boolean;
  isTouchDevice: boolean;
  isLowPowerDevice: boolean;
  prefersReducedMotion: boolean;
  onViewProjects: () => void;
}

export function Hero({
  ready,
  theme,
  isDesktop,
  isMobile,
  isTouchDevice,
  isLowPowerDevice,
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
    // Reduce translate offsets ~40% on mobile for calm, grounded motion
    const offsetScale = isMobile ? 0.6 : 1;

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
          { opacity: 0, y: Math.round(12 * offsetScale) },
          { opacity: 1, y: 0, duration: 0.6 },
          0
        );
      }

      tl.fromTo(
        split.lines,
        { yPercent: isMobile ? 68 : 112, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: isMobile ? 0.8 : 0.95,
          stagger: 0.1,
          ease: 'power4.out',
        },
        0.08
      );

      if (sublineRef.current) {
        tl.fromTo(
          sublineRef.current,
          { opacity: 0, y: Math.round(16 * offsetScale) },
          { opacity: 1, y: 0, duration: 0.7 },
          0.3
        );
      }

      if (smallLineRef.current) {
        tl.fromTo(
          smallLineRef.current,
          { opacity: 0, y: Math.round(14 * offsetScale) },
          { opacity: 1, y: 0, duration: 0.62 },
          0.42
        );
      }

      if (actionsRef.current) {
        tl.fromTo(
          actionsRef.current,
          { opacity: 0, y: Math.round(14 * offsetScale) },
          { opacity: 1, y: 0, duration: 0.62 },
          0.52
        );
      }

      if (visualRef.current) {
        tl.fromTo(
          visualRef.current,
          { opacity: 0, scale: 0.985 },
          {
            opacity: 1,
            scale: 1,
            duration: isMobile ? 0.8 : 1.05,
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
  }, [ready, isMobile, prefersReducedMotion]);

  const disableInteractiveMotion = isTouchDevice || prefersReducedMotion;
  // Never load or mount Three.js Canvas on mobile, touch, <1024px, or low-power devices
  const shouldMountWebGL = isDesktop && !isTouchDevice && !isLowPowerDevice;

  return (
    <section
      id="top"
      ref={sectionRef}
      data-chapter="01"
      data-title="Intro"
      data-chapter-skip-header="true"
      data-chapter-skip-numeral="true"
      className="hero-section-shell gallery-ambient-light relative flex min-h-[100svh] flex-col justify-between overflow-x-clip pt-20 pb-10 sm:pt-24 sm:pb-12 md:pt-28 lg:pt-32"
      style={{
        paddingTop: 'calc(5rem + env(safe-area-inset-top, 0px))',
      }}
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center px-5 sm:px-6 md:px-12 lg:px-16">
        <div className="grid grid-cols-1 items-center gap-8 sm:gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-10">
          {/* Left Editorial Column (6 cols) */}
          <div className="relative z-10 flex flex-col justify-between py-2 lg:col-span-6">
            <div className="space-y-6 sm:space-y-8 md:space-y-10">
              {/* Quiet status indicator with tiny Salesforce-blue accent dot */}
              <div
                ref={metaRef}
                className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-[var(--text-secondary)]"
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

              {/* Hero Display Name — fluid clamp fits cleanly at 360px without overflow */}
              <h1
                ref={headlineRef}
                className="font-editorial text-[clamp(2.85rem,11.5vw,8.4rem)] leading-[0.92] font-light tracking-[-0.025em] text-[var(--text-primary)]"
              >
                Samyak <span className="italic text-[var(--accent-strong)]">Kala</span>
              </h1>

              {/* Editorial Subline & Small Line (min 16px body) */}
              <div className="max-w-[54ch] space-y-3.5 sm:space-y-4">
                <p
                  ref={sublineRef}
                  className="text-[19px] leading-[1.42] font-light tracking-[-0.01em] text-[var(--text-primary)] sm:text-2xl md:text-[25px]"
                >
                  {PROFILE.heroSubline}
                </p>
                <p
                  ref={smallLineRef}
                  className="max-w-[50ch] text-base leading-[1.68] text-[var(--text-secondary)]"
                >
                  {PROFILE.heroSmallLine}
                </p>
              </div>
            </div>

            {/* Primary & Secondary CTAs: full-width 48px stacked on mobile, inline on sm+ */}
            <div
              ref={actionsRef}
              className="mt-8 flex flex-col gap-3 pt-2 sm:mt-10 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 md:mt-14"
            >
              <Magnetic disabled={disableInteractiveMotion}>
                <button
                  type="button"
                  onClick={onViewProjects}
                  className="sheen-surface inline-flex min-h-[48px] w-full items-center justify-center gap-3 border border-[var(--hairline-strong)] bg-[var(--btn-primary-bg)] px-7 py-3 text-sm font-medium tracking-[0.02em] text-[var(--btn-primary-text)] transition-colors hover:bg-[var(--btn-primary-bg-hover)] whitespace-nowrap shrink-0 sm:w-auto sm:px-8"
                >
                  <span>View projects</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </Magnetic>

              <Magnetic disabled={disableInteractiveMotion}>
                <a
                  href={RESUME_URL}
                  download="Samyak_Kala_Resume.pdf"
                  className="sheen-surface luxury-panel inline-flex min-h-[48px] w-full items-center justify-center gap-3 border border-[var(--hairline)] px-7 py-3 text-sm font-normal tracking-[0.02em] text-[var(--text-primary)] transition-colors hover:text-[var(--accent-strong)] whitespace-nowrap shrink-0 sm:w-auto sm:px-8"
                >
                  <span>Download resume</span>
                  <Download className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                </a>
              </Magnetic>
            </div>
          </div>

          {/* Right Frameless Blended Avatar Stage (6 cols, 15% reduced scale) */}
          <div
            ref={visualRef}
            className="relative flex min-h-[300px] items-center justify-center sm:min-h-[430px] lg:col-span-6 lg:min-h-[560px]"
          >
            {!shouldMountWebGL ? (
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

      {/* Subtle bottom hairline & scroll affordance (hidden on landscape phones) */}
      <div className="hero-scroll-hint mx-auto mt-10 w-full max-w-[1440px] px-5 sm:mt-14 sm:px-6 md:px-12 lg:px-16">
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline-subtle)] pt-4 text-xs text-[var(--text-secondary)] sm:pt-5">
          <span className="font-mono-tech text-[11px] tracking-[0.04em] text-[var(--text-muted)]">
            SOFTWARE DEVELOPER · APEX, LWC &amp; REVENUE CLOUD
          </span>
          <a
            href="#about"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('about')?.scrollIntoView({
                behavior: prefersReducedMotion ? 'auto' : 'smooth',
              });
            }}
            className="editorial-link inline-flex min-h-[44px] items-center gap-2 text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-strong)]"
          >
            <span>Scroll to explore</span>
            <ArrowDown className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
