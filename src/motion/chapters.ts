import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * Single configuration object for tuning the "Chapter Lines" transition layer.
 * Uses existing Noir Editorial palette (--accent / --accent-strong) and expo.out motion.
 */
export const CHAPTER_CONFIG = {
  hairline: {
    opacity: 0.3,
    duration: 1.1,
    ease: 'expo.out',
    start: 'top 85%',
  },
  label: {
    y: 12,
    yMobile: 8,
    duration: 0.72,
    ease: 'expo.out',
  },
  heading: {
    duration: 0.9,
    stagger: 0.08,
    delayAfterLine: 0.25,
    ease: 'expo.out',
  },
  support: {
    y: 20,
    yMobile: 12,
    duration: 0.75,
    delayAfterHeading: 0.2,
    ease: 'expo.out',
  },
  stagger: {
    y: 24,
    yMobile: 16,
    duration: 0.8,
    stagger: 0.07,
    ease: 'expo.out',
    start: 'top 88%',
  },
  numeral: {
    strokeOpacity: 0.12,
    desktopSize: '18vw',
    mobileSize: '30vw',
    maxDriftY: 24,
    fadeDuration: 0.95,
    ease: 'expo.out',
  },
  priorities: {
    reveal: -10,
    drift: -12,
    progress: -20,
    indicator: -20,
  },
} as const;

export interface InitChaptersOptions {
  isMobile?: boolean;
  isTouchDevice?: boolean;
  prefersReducedMotion?: boolean;
  onNavigate?: (sectionId: string) => void;
}

interface ChapterEntry {
  el: HTMLElement;
  id: string;
  number: string;
  title: string;
  skipHeader: boolean;
  skipNumeral: boolean;
}

function createChapterBand(number: string, title: string) {
  const band = document.createElement('div');
  band.className = 'chapter-band';
  band.setAttribute('aria-hidden', 'true');

  const inner = document.createElement('div');
  inner.className = 'chapter-band-inner';

  const label = document.createElement('div');
  label.className = 'chapter-label';

  const numSpan = document.createElement('span');
  numSpan.className = 'chapter-label-num';
  numSpan.textContent = number;

  const titleSpan = document.createElement('span');
  titleSpan.className = 'chapter-label-title';
  titleSpan.textContent = title;

  label.appendChild(numSpan);
  label.appendChild(titleSpan);

  const track = document.createElement('div');
  track.className = 'chapter-track';

  const line = document.createElement('div');
  line.className = 'chapter-hairline';
  line.style.setProperty(
    '--chapter-hairline-opacity',
    String(CHAPTER_CONFIG.hairline.opacity)
  );

  const dot = document.createElement('span');
  dot.className = 'chapter-dot';

  track.appendChild(line);
  track.appendChild(dot);

  inner.appendChild(label);
  inner.appendChild(track);
  band.appendChild(inner);

  return { band, label, track, line, dot };
}

function createNumeralElement(number: string) {
  const numeral = document.createElement('span');
  numeral.className = 'chapter-numeral';
  numeral.setAttribute('aria-hidden', 'true');
  numeral.textContent = number;
  numeral.style.setProperty(
    '--chapter-numeral-stroke-opacity',
    String(CHAPTER_CONFIG.numeral.strokeOpacity)
  );
  numeral.style.setProperty(
    '--chapter-numeral-desktop-size',
    CHAPTER_CONFIG.numeral.desktopSize
  );
  numeral.style.setProperty(
    '--chapter-numeral-mobile-size',
    CHAPTER_CONFIG.numeral.mobileSize
  );
  return numeral;
}

/**
 * Purely additive "Chapter Lines" section transition layer.
 * - Never blurs, dims, scales, pins, or shifts whole sections.
 * - Creates lower-priority ScrollTriggers so existing pins always measure first.
 * - Returns a full cleanup function safe for React StrictMode remounts.
 */
export function initChapters(options: InitChaptersOptions = {}): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const prefersReducedMotion =
    options.prefersReducedMotion ??
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice =
    options.isTouchDevice ??
    window.matchMedia('(pointer: coarse)').matches;
  const isMobile =
    options.isMobile ?? window.matchMedia('(max-width: 767px)').matches;
  const isLandscapePhone = window.matchMedia(
    '(max-height: 500px) and (orientation: landscape)'
  ).matches;

  const injectedNodes: HTMLElement[] = [];
  const splits: SplitText[] = [];
  const cleanups: Array<() => void> = [];

  const sectionEls = Array.from(
    document.querySelectorAll<HTMLElement>('[data-chapter]')
  );

  if (sectionEls.length === 0) {
    return () => {};
  }

  const chapters: ChapterEntry[] = sectionEls.map((el) => ({
    el,
    id: el.id || '',
    number: el.dataset.chapter || '',
    title: el.dataset.title || '',
    skipHeader: el.dataset.chapterSkipHeader === 'true',
    skipNumeral: el.dataset.chapterSkipNumeral === 'true',
  }));

  // 1. Fixed Top 2px Champagne Scroll Progress Bar (always shown, even under reduced motion)
  const progressBar = document.createElement('div');
  progressBar.className = 'chapter-progress-bar';
  progressBar.setAttribute('aria-hidden', 'true');

  const progressFill = document.createElement('div');
  progressFill.className = 'chapter-progress-fill';
  progressBar.appendChild(progressFill);
  document.body.appendChild(progressBar);
  injectedNodes.push(progressBar);

  // 2. Fixed Desktop Right-Edge Chapter Indicator (hidden on <1024px via CSS)
  const rail = document.createElement('nav');
  rail.className = 'chapter-rail';
  rail.setAttribute('aria-label', 'Chapter progress navigation');

  const railButtons: HTMLButtonElement[] = [];

  chapters.forEach((chapter, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chapter-rail-btn';
    btn.dataset.active = idx === 0 ? 'true' : 'false';
    btn.setAttribute('aria-label', `Jump to ${chapter.number} ${chapter.title}`);
    if (idx === 0) btn.setAttribute('aria-current', 'true');

    const num = document.createElement('span');
    num.className = 'chapter-rail-num';
    num.textContent = chapter.number;

    const tick = document.createElement('span');
    tick.className = 'chapter-rail-tick';
    tick.setAttribute('aria-hidden', 'true');

    btn.appendChild(num);
    btn.appendChild(tick);

    const onClick = () => {
      if (!chapter.id) return;
      if (options.onNavigate) {
        options.onNavigate(chapter.id);
      } else {
        document.getElementById(chapter.id)?.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    };
    btn.addEventListener('click', onClick);
    cleanups.push(() => btn.removeEventListener('click', onClick));

    rail.appendChild(btn);
    railButtons.push(btn);
  });

  document.body.appendChild(rail);
  injectedNodes.push(rail);

  const setActiveRailIndex = (activeIdx: number) => {
    railButtons.forEach((btn, idx) => {
      const active = idx === activeIdx;
      btn.dataset.active = active ? 'true' : 'false';
      if (active) {
        btn.setAttribute('aria-current', 'true');
      } else {
        btn.removeAttribute('aria-current');
      }
    });
  };

  // 3. GSAP Context for all additive ScrollTriggers & play-once timelines
  const ctx = gsap.context(() => {
    // Scroll-linked top 2px progress bar (transform: scaleX only)
    ScrollTrigger.create({
      trigger: document.documentElement,
      start: 'top top',
      end: 'bottom bottom',
      refreshPriority: CHAPTER_CONFIG.priorities.progress,
      onUpdate: (self) => {
        progressFill.style.transform = `scaleX(${Math.max(
          0,
          Math.min(1, self.progress)
        ).toFixed(4)})`;
      },
    });

    // Build section transitions strictly in DOM order
    chapters.forEach((chapter, chapterIdx) => {
      // Chapter indicator active tracking
      ScrollTrigger.create({
        trigger: chapter.el,
        start: 'top 46%',
        end: 'bottom 46%',
        refreshPriority: CHAPTER_CONFIG.priorities.indicator,
        onEnter: () => setActiveRailIndex(chapterIdx),
        onEnterBack: () => setActiveRailIndex(chapterIdx),
      });

      let bandNodes: ReturnType<typeof createChapterBand> | null = null;

      // A. Chapter line + travelling dot + small-caps label
      if (!chapter.skipHeader) {
        bandNodes = createChapterBand(chapter.number, chapter.title);
        const mountSlot = chapter.el.querySelector<HTMLElement>(
          '[data-chapter-mount="true"]'
        );
        if (mountSlot) {
          mountSlot.appendChild(bandNodes.band);
        } else {
          chapter.el.insertBefore(bandNodes.band, chapter.el.firstChild);
        }
        injectedNodes.push(bandNodes.band);
      }

      // D. Large Outlined Serif Chapter Numeral (skipped on Hero, Experience, and landscape phones)
      let numeralEl: HTMLSpanElement | null = null;
      if (!chapter.skipNumeral && !isLandscapePhone) {
        const host =
          chapter.el.querySelector<HTMLElement>(
            '[data-chapter-numeral-host="true"]'
          ) || null;
        if (host) {
          numeralEl = createNumeralElement(chapter.number);
          host.insertBefore(numeralEl, host.firstChild);
          injectedNodes.push(numeralEl);
        }
      }

      // Collect opt-in headings, support copy, and un-animated stagger elements
      const headingEls = Array.from(
        chapter.el.querySelectorAll<HTMLElement>('[data-chapter-heading="true"]')
      );
      const supportEls = Array.from(
        chapter.el.querySelectorAll<HTMLElement>('[data-chapter-support="true"]')
      );
      const staggerEls = Array.from(
        chapter.el.querySelectorAll<HTMLElement>('[data-chapter-stagger="true"]')
      );

      // Under prefers-reduced-motion: show everything immediately with zero reveals or drift
      if (prefersReducedMotion) {
        if (bandNodes) {
          bandNodes.line.style.transform = 'scaleX(1)';
          bandNodes.dot.style.left = '100%';
          bandNodes.dot.style.transform = 'translate3d(-100%, -50%, 0)';
        }
        return;
      }

      const labelY = isMobile
        ? CHAPTER_CONFIG.label.yMobile
        : CHAPTER_CONFIG.label.y;
      const supportY = isMobile
        ? CHAPTER_CONFIG.support.yMobile
        : CHAPTER_CONFIG.support.y;
      const staggerY = isMobile
        ? CHAPTER_CONFIG.stagger.yMobile
        : CHAPTER_CONFIG.stagger.y;

      // Play-once timeline for Chapter Line + Label + Heading Mask Reveal + Support + Numeral Fade
      if (
        bandNodes ||
        headingEls.length > 0 ||
        supportEls.length > 0 ||
        numeralEl
      ) {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: bandNodes ? bandNodes.band : chapter.el,
            start: CHAPTER_CONFIG.hairline.start,
            once: true,
            refreshPriority: CHAPTER_CONFIG.priorities.reveal,
          },
        });

        if (bandNodes) {
          const { label, track, line, dot } = bandNodes;

          // Hide only at initialization (never in default CSS)
          gsap.set(line, {
            scaleX: 0,
            transformOrigin: 'left center',
            willChange: 'transform',
          });
          gsap.set(dot, {
            left: 0,
            x: 0,
            yPercent: -50,
            opacity: 0,
            willChange: 'transform, opacity',
          });
          gsap.set(label, {
            opacity: 0,
            y: labelY,
            willChange: 'transform, opacity',
          });

          tl.to(
            label,
            {
              opacity: 1,
              y: 0,
              duration: CHAPTER_CONFIG.label.duration,
              ease: CHAPTER_CONFIG.label.ease,
              onComplete: () => {
                gsap.set(label, { clearProps: 'willChange,transform' });
              },
            },
            0
          );

          tl.to(
            line,
            {
              scaleX: 1,
              duration: CHAPTER_CONFIG.hairline.duration,
              ease: CHAPTER_CONFIG.hairline.ease,
              onComplete: () => {
                gsap.set(line, { clearProps: 'willChange' });
              },
            },
            0
          );

          tl.to(
            dot,
            {
              opacity: 1,
              duration: 0.16,
              ease: 'power1.out',
            },
            0
          );

          tl.to(
            dot,
            {
              x: () => Math.max(0, track.clientWidth - dot.offsetWidth),
              duration: CHAPTER_CONFIG.hairline.duration,
              ease: CHAPTER_CONFIG.hairline.ease,
              onComplete: () => {
                // Pin cleanly to right end so it stays aligned across window resizes
                gsap.set(dot, {
                  left: '100%',
                  x: 0,
                  xPercent: -100,
                  yPercent: -50,
                  clearProps: 'willChange',
                });
              },
            },
            0
          );
        }

        // B. Heading line-by-line mask reveal (0.25s after chapter line begins)
        const headingStart = bandNodes
          ? CHAPTER_CONFIG.heading.delayAfterLine
          : 0;

        headingEls.forEach((headingEl) => {
          const split = SplitText.create(headingEl, {
            type: 'lines',
            mask: 'lines',
          });
          splits.push(split);

          gsap.set(split.lines, {
            yPercent: 108,
            opacity: 0,
            willChange: 'transform, opacity',
          });

          tl.to(
            split.lines,
            {
              yPercent: 0,
              opacity: 1,
              duration: CHAPTER_CONFIG.heading.duration,
              stagger: CHAPTER_CONFIG.heading.stagger,
              ease: CHAPTER_CONFIG.heading.ease,
              onComplete: () => {
                gsap.set(split.lines, { clearProps: 'willChange,transform' });
              },
            },
            headingStart
          );
        });

        // Supporting line fade-up (0.2s after heading starts)
        if (supportEls.length > 0) {
          gsap.set(supportEls, {
            opacity: 0,
            y: supportY,
            willChange: 'transform, opacity',
          });

          tl.to(
            supportEls,
            {
              opacity: 1,
              y: 0,
              duration: CHAPTER_CONFIG.support.duration,
              stagger: 0.06,
              ease: CHAPTER_CONFIG.support.ease,
              onComplete: () => {
                gsap.set(supportEls, { clearProps: 'willChange,transform' });
              },
            },
            headingStart + CHAPTER_CONFIG.support.delayAfterHeading
          );
        }

        // D. Large numeral fade-in with heading
        if (numeralEl) {
          const numEl = numeralEl;
          gsap.set(numEl, {
            opacity: 0,
            willChange: 'opacity, transform',
          });

          tl.to(
            numEl,
            {
              opacity: 1,
              duration: CHAPTER_CONFIG.numeral.fadeDuration,
              ease: CHAPTER_CONFIG.numeral.ease,
              onComplete: () => {
                if (isMobile || isTouchDevice) {
                  gsap.set(numEl, { clearProps: 'willChange' });
                }
              },
            },
            headingStart
          );

          // Subtle scroll-linked upward drift (max 24px, desktop fine-pointer only)
          if (!isMobile && !isTouchDevice) {
            gsap.fromTo(
              numEl,
              { y: 0 },
              {
                y: -CHAPTER_CONFIG.numeral.maxDriftY,
                ease: 'none',
                scrollTrigger: {
                  trigger: chapter.el,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: true,
                  refreshPriority: CHAPTER_CONFIG.priorities.drift,
                },
              }
            );
          }
        }
      }

      // C. Play-once content stagger (strictly on un-animated opt-in elements)
      if (staggerEls.length > 0) {
        gsap.set(staggerEls, {
          opacity: 0,
          y: staggerY,
          willChange: 'transform, opacity',
        });

        ScrollTrigger.batch(staggerEls, {
          start: CHAPTER_CONFIG.stagger.start,
          once: true,
          onEnter: (batch) => {
            gsap.to(batch, {
              opacity: 1,
              y: 0,
              duration: CHAPTER_CONFIG.stagger.duration,
              stagger: CHAPTER_CONFIG.stagger.stagger,
              ease: CHAPTER_CONFIG.stagger.ease,
              overwrite: true,
              onComplete: () => {
                gsap.set(batch, { clearProps: 'willChange,transform' });
              },
            });
          },
        });
      }
    });
  });

  // Refresh once after fonts & images finish loading (and on orientationchange)
  let refreshTimer: number | null = null;
  let disposed = false;

  const scheduleRefresh = () => {
    if (disposed) return;
    if (refreshTimer !== null) window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(() => {
      if (!disposed) {
        ScrollTrigger.refresh();
      }
    }, 120);
  };

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(scheduleRefresh).catch(() => {});
  }
  if (document.readyState === 'complete') {
    scheduleRefresh();
  } else {
    window.addEventListener('load', scheduleRefresh, { once: true });
    cleanups.push(() => window.removeEventListener('load', scheduleRefresh));
  }

  window.addEventListener('orientationchange', scheduleRefresh);
  cleanups.push(() =>
    window.removeEventListener('orientationchange', scheduleRefresh)
  );

  return () => {
    disposed = true;
    if (refreshTimer !== null) window.clearTimeout(refreshTimer);
    cleanups.forEach((fn) => fn());
    splits.forEach((s) => s.revert());
    ctx.revert();
    injectedNodes.forEach((node) => {
      if (node.parentNode) {
        node.parentNode.removeChild(node);
      }
    });
  };
}
