import { useEffect, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

export interface ChapterMeta {
  id: string;
  number: string;
  label: string;
  tone: 'a' | 'b';
  glowX: number; // viewport % horizontal center for subtle 6% champagne glow
}

export const CHAPTERS: readonly ChapterMeta[] = [
  { id: 'about', number: '01', label: 'About', tone: 'b', glowX: 22 },
  { id: 'experience', number: '02', label: 'Experience', tone: 'a', glowX: 78 },
  { id: 'projects', number: '03', label: 'Projects', tone: 'b', glowX: 28 },
  { id: 'writing', number: '04', label: 'Blogs', tone: 'a', glowX: 74 },
  { id: 'skills', number: '05', label: 'Skills', tone: 'b', glowX: 24 },
  { id: 'certificates', number: '06', label: 'Certificates', tone: 'a', glowX: 76 },
  { id: 'contact', number: '07', label: 'Contact', tone: 'b', glowX: 50 },
] as const;

export const TOTAL_CHAPTERS = String(CHAPTERS.length).padStart(2, '0');

/* ============================================================================
   D. Ambient Background Tone Shift & Moving Champagne Radial Glow (6% opacity)
   Glides smoothly between ink (#0A0C10) & graphite (#0E1218) in dark mode,
   or warm ivory (#F5F2EC) & parchment (#EFECE5) in light mode.
   ============================================================================ */
interface AmbientBackdropShiftProps {
  activeSection: string;
  prefersReducedMotion: boolean;
}

export function AmbientBackdropShift({
  activeSection,
  prefersReducedMotion,
}: AmbientBackdropShiftProps) {
  const activeChapter =
    CHAPTERS.find((c) => c.id === activeSection) ?? CHAPTERS[0];
  const glowOffsetPct = activeChapter ? activeChapter.glowX - 50 : 12;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[12] overflow-hidden"
    >
      <div
        className="absolute -inset-x-[25%] top-[-15%] h-[110dvh]"
        style={{
          transform: `translate3d(${glowOffsetPct * 0.45}%, 0, 0)`,
          transition: prefersReducedMotion
            ? 'none'
            : 'transform 1200ms cubic-bezier(0.16, 1, 0.3, 1)',
          background:
            'radial-gradient(42% 48% at 50% 24%, rgba(var(--chapter-glow-rgb), var(--chapter-glow-opacity)) 0%, transparent 72%)',
        }}
      />
    </div>
  );
}

/* ============================================================================
   B. Chapter Marker & Persistent Progress Indicators
   - Transient chapter label ("02 / 07 · EXPERIENCE") with drawing champagne hairline
   - Desktop right-edge vertical hairline + dot + chapter number
   - Mobile 2px champagne top progress bar under safe area
   ============================================================================ */
interface ChapterProgressHUDProps {
  activeSection: string;
  isMobile: boolean;
  prefersReducedMotion: boolean;
}

export function ChapterProgressHUD({
  activeSection,
  isMobile,
  prefersReducedMotion,
}: ChapterProgressHUDProps) {
  const desktopDotRef = useRef<HTMLDivElement>(null);
  const desktopFillRef = useRef<HTMLDivElement>(null);
  const mobileBarRef = useRef<HTMLDivElement>(null);

  // Transient chapter marker state
  const markerWrapRef = useRef<HTMLDivElement>(null);
  const markerLineRef = useRef<HTMLDivElement>(null);
  const markerTlRef = useRef<gsap.core.Timeline | null>(null);
  const [markerChapter, setMarkerChapter] = useState<ChapterMeta | null>(null);
  const lastShownIdRef = useRef<string | null>(null);

  const activeChapter =
    CHAPTERS.find((c) => c.id === activeSection) ?? CHAPTERS[0];

  // Track overall document scroll progress for right-edge rail (desktop) & 2px top bar (mobile)
  useEffect(() => {
    const updateProgress = () => {
      const scrollMax = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const ratio = Math.min(1, Math.max(0, window.scrollY / scrollMax));

      if (desktopFillRef.current) {
        desktopFillRef.current.style.transform = `scaleY(${Math.max(0.02, ratio)})`;
      }
      if (desktopDotRef.current) {
        // Track length is 144px (h-36)
        desktopDotRef.current.style.transform = `translate3d(-50%, ${(
          ratio * 144
        ).toFixed(1)}px, 0)`;
      }
      if (mobileBarRef.current) {
        mobileBarRef.current.style.transform = `scaleX(${ratio})`;
      }
    };

    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: updateProgress,
    });

    updateProgress();
    window.addEventListener('resize', updateProgress, { passive: true });
    return () => {
      st.kill();
      window.removeEventListener('resize', updateProgress);
    };
  }, []);

  // Trigger transient chapter marker as each section reaches ~60% of the viewport
  useEffect(() => {
    if (prefersReducedMotion) return;

    const triggers: ScrollTrigger[] = [];

    CHAPTERS.forEach((chapter) => {
      const el = document.getElementById(chapter.id);
      if (!el) return;

      triggers.push(
        ScrollTrigger.create({
          trigger: el,
          start: 'top 60%',
          end: 'bottom 60%',
          onEnter: () => {
            if (lastShownIdRef.current === chapter.id) return;
            lastShownIdRef.current = chapter.id;
            setMarkerChapter(chapter);
          },
          onEnterBack: () => {
            if (lastShownIdRef.current === chapter.id) return;
            lastShownIdRef.current = chapter.id;
            setMarkerChapter(chapter);
          },
          onLeaveBack: () => {
            if (chapter.id === CHAPTERS[0].id) {
              lastShownIdRef.current = null;
            }
          },
        })
      );
    });

    return () => {
      triggers.forEach((t) => t.kill());
    };
  }, [prefersReducedMotion]);

  // Animate transient chapter marker: hairline draws across (0.8s desktop / 0.55s mobile), holds, fades out (~1.2s / 0.9s total)
  useEffect(() => {
    if (!markerChapter || prefersReducedMotion) return;
    const wrap = markerWrapRef.current;
    const line = markerLineRef.current;
    if (!wrap || !line) return;

    markerTlRef.current?.kill();

    const drawDur = isMobile ? 0.52 : 0.8;
    const holdDur = isMobile ? 0.16 : 0.22;
    const fadeDur = isMobile ? 0.24 : 0.34;

    const tl = gsap.timeline();
    tl.set(wrap, { willChange: 'transform, opacity' })
      .fromTo(
        wrap,
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.28, ease: 'power3.out' }
      )
      .fromTo(
        line,
        { scaleX: 0 },
        { scaleX: 1, duration: drawDur, ease: 'expo.out' },
        0.04
      )
      .to(
        wrap,
        {
          opacity: 0,
          y: -6,
          duration: fadeDur,
          ease: 'power2.in',
          onComplete: () => {
            gsap.set(wrap, { willChange: 'auto' });
          },
        },
        `+=${holdDur}`
      );

    markerTlRef.current = tl;

    return () => {
      tl.kill();
    };
  }, [markerChapter, isMobile, prefersReducedMotion]);

  return (
    <>
      {/* Mobile & Tablet 2px Champagne Top Progress Bar under Safe Area */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 z-[55] h-[2px] bg-[var(--hairline-subtle)]/40 lg:hidden"
        style={{
          top: 'env(safe-area-inset-top, 0px)',
        }}
      >
        <div
          ref={mobileBarRef}
          style={{ transform: 'scaleX(0)' }}
          className="h-full w-full origin-left bg-gradient-to-r from-[var(--accent)] to-[var(--accent-strong)] will-change-transform"
        />
      </div>

      {/* Desktop Right-Edge Persistent Vertical Progress Hairline + Dot + Chapter Number */}
      <aside
        aria-label="Reading progress"
        className="pointer-events-none fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-3 lg:flex xl:right-7"
      >
        <span className="font-mono-tech text-[10px] tracking-[0.12em] text-[var(--accent-strong)]">
          {activeChapter.number}
        </span>

        <div className="relative h-36 w-px bg-[var(--hairline)]">
          <div
            ref={desktopFillRef}
            style={{ transform: 'scaleY(0.02)' }}
            className="h-full w-full origin-top bg-[var(--accent)]/60 will-change-transform"
          />
          <div
            ref={desktopDotRef}
            style={{ transform: 'translate3d(-50%, 0px, 0)' }}
            className="absolute left-1/2 top-0 -mt-[3.5px] h-[7px] w-[7px] rounded-full border border-[var(--accent-strong)] bg-[var(--accent)] shadow-[0_0_8px_rgba(215,192,142,0.35)] will-change-transform"
          />
        </div>

        <span className="font-mono-tech text-[10px] tracking-[0.12em] text-[var(--text-muted)]">
          {TOTAL_CHAPTERS}
        </span>
      </aside>

      {/* Transient Chapter Marker Label ("02 / 07 · EXPERIENCE" + Drawing Hairline) */}
      {!prefersReducedMotion && markerChapter && (
        <div
          ref={markerWrapRef}
          aria-hidden="true"
          style={{
            opacity: 0,
            top: 'calc(4.65rem + env(safe-area-inset-top, 0px))',
          }}
          className="pointer-events-none fixed left-5 z-40 sm:left-6 md:left-12 lg:left-16"
        >
          <div className="inline-flex flex-col gap-1.5 bg-[var(--bg-canvas)]/88 px-3 py-1.5 backdrop-blur-sm">
            <div className="flex items-center gap-2.5 text-[11px] tracking-[0.16em]">
              <span className="font-mono-tech text-[var(--accent-strong)]">
                {markerChapter.number} / {TOTAL_CHAPTERS}
              </span>
              <span className="text-[var(--accent)]">·</span>
              <span className="font-medium text-[var(--text-primary)] [font-variant:small-caps]">
                {markerChapter.label}
              </span>
            </div>
            <div className="h-[1px] w-44 overflow-hidden bg-[var(--hairline-subtle)] sm:w-56">
              <div
                ref={markerLineRef}
                style={{ transform: 'scaleX(0)' }}
                className="h-full w-full origin-left bg-gradient-to-r from-[var(--accent)] via-[var(--accent-strong)] to-transparent"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ============================================================================
   ChapterShell — Reusable Chapter Transition Wrapper
   Handles:
   - A. Stacked overlap (outgoing sticky recede + incoming rounded card slide-over)
   - E. Curtain wipe (clip-path center slit + champagne opening edges at 2 boundaries)
   - C. Heading reveal (SplitText mask lines, 0.9s / 1.2s for Contact) + subtle parallax
   - F. Ordered entrance choreography (heading -> support -> content blocks -> fine details)
   - Full gsap.matchMedia() responsiveness (desktop, mobile, landscape phone, reduced motion)
   ============================================================================ */
export type ChapterTransitionKind = 'none' | 'overlap' | 'curtain';

interface ChapterShellProps {
  children: ReactNode;
  chapterId: string;
  tone: 'a' | 'b';
  zIndex: number;
  transition?: ChapterTransitionKind;
  /** ID of the NEXT sibling section if that next sibling overlaps this one */
  coveredByNextId?: string;
  /** True when the section contains a GSAP pinned stage (Experience) so sticky is never applied to its ancestor */
  containsPinnedStage?: boolean;
  /** Slower, softer arrival (1.2s) for Contact */
  softArrival?: boolean;
}

export function ChapterShell({
  children,
  chapterId,
  tone,
  zIndex,
  transition = 'none',
  coveredByNextId,
  containsPinnedStage = false,
  softArrival = false,
}: ChapterShellProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const dimVeilRef = useRef<HTMLDivElement>(null);
  const topEdgeRef = useRef<HTMLDivElement>(null);
  const bottomEdgeRef = useRef<HTMLDivElement>(null);

  // Sticky positioning helper for outgoing covered chapters (never applied to pinned ancestors or landscape phones)
  useEffect(() => {
    const shell = shellRef.current;
    if (!shell || !coveredByNextId || containsPinnedStage) return;

    const applyStickyTop = () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const landscapePhone = window.matchMedia(
        '(max-height: 500px) and (orientation: landscape)'
      ).matches;

      if (reduced || landscapePhone) {
        shell.style.position = 'relative';
        shell.style.top = '';
        return;
      }

      const vh = window.innerHeight;
      const h = shell.offsetHeight;
      // Short sections stick at top: 0; tall sections scroll naturally to their bottom before sticking!
      const stickyTop = h <= vh ? 0 : Math.round(vh - h);
      shell.style.position = 'sticky';
      shell.style.top = `${stickyTop}px`;
    };

    applyStickyTop();

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(applyStickyTop)
        : null;
    ro?.observe(shell);
    window.addEventListener('resize', applyStickyTop, { passive: true });
    window.addEventListener('orientationchange', applyStickyTop);

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', applyStickyTop);
      window.removeEventListener('orientationchange', applyStickyTop);
      shell.style.position = '';
      shell.style.top = '';
    };
  }, [coveredByNextId, containsPinnedStage]);

  // Unified GSAP MatchMedia choreography for A, C, E, F
  useEffect(() => {
    const shell = shellRef.current;
    const surface = surfaceRef.current;
    if (!shell || !surface) return;

    const mm = gsap.matchMedia();

    const setupEntranceAndParallax = (
      mode: 'desktop' | 'mobile' | 'landscape'
    ) => {
      const isMobileMode = mode === 'mobile';
      const isLandscape = mode === 'landscape';
      const offsetScale = isMobileMode || isLandscape ? 0.6 : 1;
      const splits: SplitText[] = [];

      // C. Heading Reveal (SplitText line-by-line mask, 0.9s or 1.2s softArrival, expo.out)
      const headings = shell.querySelectorAll<HTMLElement>(
        '[data-chapter-heading]'
      );
      headings.forEach((heading) => {
        const split = SplitText.create(heading, {
          type: 'lines',
          mask: 'lines',
        });
        splits.push(split);

        gsap.fromTo(
          split.lines,
          { yPercent: isMobileMode || isLandscape ? 72 : 108, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: softArrival ? 1.2 : 0.9,
            stagger: isMobileMode ? 0.05 : 0.08,
            ease: 'expo.out',
            scrollTrigger: {
              trigger: heading,
              start: 'top 86%',
              once: true,
            },
          }
        );
      });

      // C. Supporting line fades up (24px desktop / ~14px mobile) 0.2s after heading
      const supports = shell.querySelectorAll<HTMLElement>(
        '[data-chapter-support]'
      );
      if (supports.length > 0) {
        gsap.fromTo(
          supports,
          { opacity: 0, y: Math.round(24 * offsetScale) },
          {
            opacity: 1,
            y: 0,
            duration: softArrival ? 1.05 : 0.8,
            delay: 0.2,
            stagger: isMobileMode ? 0.04 : 0.07,
            ease: 'expo.out',
            scrollTrigger: {
              trigger: supports[0],
              start: 'top 88%',
              once: true,
            },
          }
        );
      }

      // F. Content blocks rise (32px desktop / ~19px mobile, stagger 0.08) + subtle reverse on scroll up
      const contentBlocks = shell.querySelectorAll<HTMLElement>(
        '[data-chapter-content]'
      );
      if (contentBlocks.length > 0) {
        gsap.fromTo(
          contentBlocks,
          { opacity: 0, y: Math.round(32 * offsetScale) },
          {
            opacity: 1,
            y: 0,
            duration: softArrival ? 1.15 : 0.85,
            stagger: isMobileMode ? 0.05 : 0.08,
            ease: 'expo.out',
            scrollTrigger: {
              trigger: contentBlocks[0],
              start: 'top 88%',
              once: true,
            },
          }
        );

        // Subtle calm settle when scrolling back up into the section (never hides content)
        if (!isLandscape) {
          ScrollTrigger.create({
            trigger: shell,
            start: 'top 65%',
            onEnterBack: () => {
              gsap.fromTo(
                contentBlocks,
                { y: -8 * offsetScale, opacity: 0.92 },
                {
                  y: 0,
                  opacity: 1,
                  duration: 0.55,
                  stagger: 0.04,
                  ease: 'power2.out',
                  overwrite: 'auto',
                }
              );
            },
          });
        }
      }

      // F. Fine details (hairlines, counters, indices) enter last
      const details = shell.querySelectorAll<HTMLElement>(
        '[data-chapter-detail]'
      );
      if (details.length > 0) {
        gsap.fromTo(
          details,
          { opacity: 0, y: Math.round(14 * offsetScale) },
          {
            opacity: 1,
            y: 0,
            duration: 0.68,
            delay: 0.16,
            stagger: 0.05,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: details[0],
              start: 'top 90%',
              once: true,
            },
          }
        );
      }

      // C. Subtle multi-speed parallax (0.9x headings, 1.1x hairlines, strictly within ±40px)
      if (!isLandscape) {
        const headingShift = isMobileMode ? 12 : 22;
        const hairlineShift = isMobileMode ? -14 : -26;

        shell
          .querySelectorAll<HTMLElement>('[data-parallax-heading]')
          .forEach((el) => {
            gsap.fromTo(
              el,
              { y: -headingShift },
              {
                y: headingShift,
                ease: 'none',
                scrollTrigger: {
                  trigger: shell,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: 0.5,
                },
              }
            );
          });

        shell
          .querySelectorAll<HTMLElement>('[data-parallax-hairline]')
          .forEach((el) => {
            gsap.fromTo(
              el,
              { y: -hairlineShift },
              {
                y: hairlineShift,
                ease: 'none',
                scrollTrigger: {
                  trigger: shell,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: 0.5,
                },
              }
            );
          });
      }

      // E. Curtain Wipe (Hero -> About and Skills -> Certificates only; disabled in landscape phone)
      if (transition === 'curtain' && !isLandscape) {
        const topEdge = topEdgeRef.current;
        const bottomEdge = bottomEdgeRef.current;

        gsap.set(shell, { clipPath: 'inset(48% 0% 48% 0%)' });

        const curtainTl = gsap.timeline({
          scrollTrigger: {
            trigger: shell,
            start: 'top 80%',
            once: true,
          },
          onStart: () => {
            shell.style.willChange = 'clip-path';
          },
          onComplete: () => {
            gsap.set(shell, { clearProps: 'clipPath' });
            shell.style.willChange = 'auto';
          },
        });

        curtainTl.to(
          shell,
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 1.0,
            ease: 'expo.inOut',
          },
          0
        );

        if (topEdge && bottomEdge) {
          curtainTl
            .fromTo(
              [topEdge, bottomEdge],
              { opacity: 0.9 },
              { opacity: 0.9, duration: 0.1 },
              0
            )
            .fromTo(
              topEdge,
              { top: '48%' },
              { top: '0%', duration: 1.0, ease: 'expo.inOut' },
              0
            )
            .fromTo(
              bottomEdge,
              { bottom: '48%' },
              { bottom: '0%', duration: 1.0, ease: 'expo.inOut' },
              0
            )
            .to(
              [topEdge, bottomEdge],
              { opacity: 0, duration: 0.35, ease: 'power2.out' },
              0.82
            );
        }
      }

      // A. Stacked Overlap — Outgoing section recedes smoothly while next section slides over it
      if (coveredByNextId && !isLandscape) {
        const nextEl = document.getElementById(coveredByNextId);
        if (nextEl) {
          const targetScale = isMobileMode ? 0.98 : 0.96;
          const targetYPercent = isMobileMode ? -2.2 : -4;
          const targetVeilOpacity = isMobileMode ? 0.3 : 0.45;
          const isDesktopBlur = !isMobileMode;

          const setActiveWillChange = () => {
            surface.style.willChange = isDesktopBlur
              ? 'transform, filter'
              : 'transform';
            if (dimVeilRef.current) {
              dimVeilRef.current.style.willChange = 'opacity';
            }
          };

          const clearActiveWillChange = () => {
            surface.style.willChange = 'auto';
            if (dimVeilRef.current) {
              dimVeilRef.current.style.willChange = 'auto';
            }
          };

          // Scrubbed outgoing transform (+ desktop-only blur 0->4px; zero blur on mobile)
          // Uses gsap.to with immediateRender:false & clearProps on leaveBack so ancestors of
          // GSAP pinned stages (Experience) never receive a premature inline transform.
          gsap.to(surface, {
            scale: targetScale,
            yPercent: targetYPercent,
            ...(isDesktopBlur ? { filter: 'blur(4px)' } : {}),
            ease: 'none',
            immediateRender: false,
            scrollTrigger: {
              trigger: nextEl,
              start: 'top bottom',
              end: 'top top',
              scrub: 0.6,
              invalidateOnRefresh: true,
              onEnter: setActiveWillChange,
              onEnterBack: setActiveWillChange,
              onLeave: clearActiveWillChange,
              onLeaveBack: () => {
                gsap.set(surface, { clearProps: 'transform,filter' });
                clearActiveWillChange();
              },
            },
          });

          // Dimming veil (dims to ~55% brightness on desktop, ~70% on mobile using pure GPU opacity)
          if (dimVeilRef.current) {
            gsap.fromTo(
              dimVeilRef.current,
              { opacity: 0 },
              {
                opacity: targetVeilOpacity,
                ease: 'none',
                scrollTrigger: {
                  trigger: nextEl,
                  start: 'top bottom',
                  end: 'top top',
                  scrub: 0.6,
                  invalidateOnRefresh: true,
                },
              }
            );
          }
        }
      }

      return () => {
        splits.forEach((s) => s.revert());
        shell.style.willChange = 'auto';
        surface.style.willChange = 'auto';
        if (dimVeilRef.current) dimVeilRef.current.style.willChange = 'auto';
      };
    };

    // Desktop (>=1024px)
    mm.add(
      '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
      () => setupEntranceAndParallax('desktop')
    );

    // Mobile & Tablet Portrait (<1024px, height > 500px)
    mm.add(
      '(max-width: 1023px) and (min-height: 501px) and (prefers-reduced-motion: no-preference)',
      () => setupEntranceAndParallax('mobile')
    );

    // Landscape Phone (max-height: 500px): simple fade & rise only (no A overlap, no E curtain)
    mm.add(
      '(max-height: 500px) and (orientation: landscape) and (prefers-reduced-motion: no-preference)',
      () => setupEntranceAndParallax('landscape')
    );

    return () => {
      mm.revert();
    };
  }, [chapterId, transition, coveredByNextId, softArrival]);

  return (
    <div
      ref={shellRef}
      data-chapter-shell={chapterId}
      data-tone={tone}
      data-transition={transition}
      style={{ zIndex }}
      className="chapter-shell"
    >
      {/* Curtain wipe champagne opening edge hairlines */}
      {transition === 'curtain' && (
        <>
          <div
            ref={topEdgeRef}
            aria-hidden="true"
            className="chapter-curtain-edge"
          />
          <div
            ref={bottomEdgeRef}
            aria-hidden="true"
            className="chapter-curtain-edge"
          />
        </>
      )}

      {/* Outgoing dimming overlay (55% brightness desktop / 70% mobile) */}
      {coveredByNextId && (
        <div ref={dimVeilRef} aria-hidden="true" className="chapter-dim-veil" />
      )}

      {/* Inner receding surface */}
      <div ref={surfaceRef} className="chapter-surface">
        {children}
      </div>
    </div>
  );
}
