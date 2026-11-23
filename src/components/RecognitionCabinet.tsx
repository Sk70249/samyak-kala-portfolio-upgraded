import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { CertificateItem } from '../data/certificates';

gsap.registerPlugin(ScrollTrigger);

export interface CabinetEntry {
  cert: CertificateItem;
  globalIndex: number;
}

interface RecognitionCabinetProps {
  items: CabinetEntry[];
  cabinetRowIndex: number;
  focusedGlobalIndex: number;
  isTouchDevice: boolean;
  isMobile: boolean;
  isTabVisible: boolean;
  prefersReducedMotion: boolean;
  registerItemRef: (globalIndex: number, el: HTMLButtonElement | null) => void;
  onFocusItem: (globalIndex: number) => void;
  onKeyDownItem: (
    e: React.KeyboardEvent<HTMLButtonElement>,
    rowIndex: number,
    itemIndex: number
  ) => void;
  onOpenItem: (globalIndex: number) => void;
}

export function RecognitionCabinet({
  items,
  cabinetRowIndex,
  focusedGlobalIndex,
  isTouchDevice,
  isMobile,
  isTabVisible,
  prefersReducedMotion,
  registerItemRef,
  onFocusItem,
  onKeyDownItem,
  onOpenItem,
}: RecognitionCabinetProps) {
  const sectionBlockRef = useRef<HTMLDivElement>(null);
  const cabinetRef = useRef<HTMLDivElement>(null);
  const cursorPoolRef = useRef<HTMLDivElement>(null);
  const revealGlareRef = useRef<HTMLDivElement>(null);

  const spotlightRefs = useRef<(HTMLDivElement | null)[]>([null, null]);
  const plaqueRefs = useRef<(HTMLDivElement | null)[]>([null, null]);

  // Bay 1: Medal pendulum & specular sheen refs
  const medalPendulumRef = useRef<SVGGElement>(null);
  const medalSheenRef = useRef<SVGGElement>(null);
  const medalSwingTweenRef = useRef<gsap.core.Timeline | null>(null);
  const medalSheenTweenRef = useRef<gsap.core.Tween | null>(null);
  const tapTimerRef = useRef<number | null>(null);

  // Bay 2: Framed certificate tilt & glass glare refs
  const frameTiltRef = useRef<HTMLDivElement>(null);
  const frameGlareRef = useRef<HTMLDivElement>(null);

  const [activeBay, setActiveBay] = useState<number | null>(null);
  const [guinnessImgError, setGuinnessImgError] = useState(false);
  const [inView, setInView] = useState(false);

  const kaggleEntry = items.find((e) => e.cert.id === 'kaggle-bronze-medal') ?? items[0];
  const guinnessEntry =
    items.find((e) => e.cert.id === 'guinness-world-record-participation') ?? items[1];

  // Track visibility so idle cabinet glass glare pauses when off-screen
  useEffect(() => {
    const el = cabinetRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // One-shot museum cabinet reveal on scroll (~1.1s, expo.out)
  useEffect(() => {
    const container = sectionBlockRef.current;
    if (!container || prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      const spotlights = spotlightRefs.current.filter(Boolean);
      const plaques = plaqueRefs.current.filter(Boolean);

      gsap.set(spotlights, { opacity: 0 });
      gsap.set(plaques, { opacity: 0, y: isMobile ? 8 : 14 });
      if (revealGlareRef.current) {
        gsap.set(revealGlareRef.current, { xPercent: -120, opacity: 0 });
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: cabinetRef.current ?? container,
          start: 'top 82%',
          once: true,
        },
      });

      tl.to(
        spotlights,
        {
          opacity: 1,
          duration: 1.05,
          stagger: 0.08,
          ease: 'expo.out',
        },
        0
      );

      if (revealGlareRef.current) {
        tl.to(
          revealGlareRef.current,
          {
            keyframes: [
              { opacity: 0.06, duration: 0.2 },
              { xPercent: 140, opacity: 0, duration: 0.9, ease: 'expo.out' },
            ],
          },
          0.1
        );
      }

      tl.to(
        plaques,
        {
          opacity: 1,
          y: 0,
          duration: 0.85,
          stagger: 0.12,
          ease: 'expo.out',
        },
        0.24
      );
    }, sectionBlockRef);

    return () => {
      ctx.revert();
    };
  }, [isMobile, prefersReducedMotion]);

  // Cleanup active medal animations & timers on unmount
  useEffect(() => {
    return () => {
      medalSwingTweenRef.current?.kill();
      medalSheenTweenRef.current?.kill();
      if (tapTimerRef.current !== null) {
        window.clearTimeout(tapTimerRef.current);
      }
    };
  }, []);

  // Bay 1: Calm damped pendulum swing (+/-6deg over 1.6s, power3.out) + single specular sweep
  const triggerMedalMotion = useCallback(() => {
    if (prefersReducedMotion) return;

    if (medalPendulumRef.current) {
      medalSwingTweenRef.current?.kill();
      gsap.set(medalPendulumRef.current, {
        svgOrigin: '70 10',
      });

      const tl = gsap.timeline();
      tl.to(medalPendulumRef.current, {
        rotation: 6,
        duration: 0.24,
        ease: 'power2.out',
      })
        .to(medalPendulumRef.current, {
          rotation: -4.2,
          duration: 0.34,
          ease: 'power3.out',
        })
        .to(medalPendulumRef.current, {
          rotation: 2.3,
          duration: 0.34,
          ease: 'power3.out',
        })
        .to(medalPendulumRef.current, {
          rotation: -1.0,
          duration: 0.34,
          ease: 'power3.out',
        })
        .to(medalPendulumRef.current, {
          rotation: 0,
          duration: 0.34,
          ease: 'power3.out',
        });

      medalSwingTweenRef.current = tl;
    }

    if (medalSheenRef.current) {
      medalSheenTweenRef.current?.kill();
      medalSheenTweenRef.current = gsap.fromTo(
        medalSheenRef.current,
        { x: -78, opacity: 0 },
        {
          x: 84,
          keyframes: [
            { opacity: 0.55, duration: 0.28 },
            { opacity: 0, duration: 0.62 },
          ],
          duration: 0.9,
          ease: 'power3.out',
        }
      );
    }
  }, [prefersReducedMotion]);

  // Desktop cursor spotlight pool across cabinet interior
  const handleCabinetPointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isTouchDevice || prefersReducedMotion || !cursorPoolRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    cursorPoolRef.current.style.setProperty('--cab-x', `${x.toFixed(0)}px`);
    cursorPoolRef.current.style.setProperty('--cab-y', `${y.toFixed(0)}px`);
    cursorPoolRef.current.style.opacity = '1';
  };

  const handleCabinetPointerLeave = () => {
    if (cursorPoolRef.current) {
      cursorPoolRef.current.style.opacity = '0';
    }
    setActiveBay(null);
  };

  // Bay 2: Gentle 4-degree cursor tilt & glass glare shift (desktop only)
  const handleFramePointerMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (isTouchDevice || prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;

    const rotY = nx * 4;
    const rotX = -ny * 3.5;

    if (frameTiltRef.current) {
      frameTiltRef.current.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
    }
    if (frameGlareRef.current) {
      const shiftX = nx * 16;
      const shiftY = ny * 10;
      frameGlareRef.current.style.transform = `translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 0)`;
      frameGlareRef.current.style.opacity = '0.9';
    }
  };

  const applyFrameFocusTilt = () => {
    if (isTouchDevice || prefersReducedMotion) return;
    if (frameTiltRef.current) {
      frameTiltRef.current.style.transform =
        'perspective(900px) rotateX(1.5deg) rotateY(-3.5deg)';
    }
    if (frameGlareRef.current) {
      frameGlareRef.current.style.transform = 'translate3d(10px, -6px, 0)';
      frameGlareRef.current.style.opacity = '0.85';
    }
  };

  const resetFrameTilt = () => {
    if (frameTiltRef.current) {
      frameTiltRef.current.style.transform =
        'perspective(900px) rotateX(0deg) rotateY(0deg)';
    }
    if (frameGlareRef.current) {
      frameGlareRef.current.style.transform = 'translate3d(0px, 0px, 0)';
      frameGlareRef.current.style.opacity = '0.55';
    }
  };

  if (!kaggleEntry || !guinnessEntry) return null;

  const hasGuinnessImage =
    Boolean(guinnessEntry.cert.image) && !guinnessImgError;

  return (
    <div ref={sectionBlockRef} className="mt-20 md:mt-24">
      {/* Museum-Grade Editorial Recognition Header with Champagne-Gold Accent */}
      <div className="mb-9 space-y-4 sm:mb-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 text-xs text-[var(--text-muted)]">
              <span
                aria-hidden="true"
                className="text-[9px] leading-none text-[var(--accent-strong)]"
              >
                ◆
              </span>
              <span className="font-mono-tech font-medium tracking-[0.12em] text-[var(--accent-strong)] uppercase">
                Cabinet 03
              </span>
              <span aria-hidden="true" className="text-[var(--accent)]">
                ·
              </span>
              <span className="font-mono-tech">
                {String(items.length).padStart(2, '0')} honors
              </span>
            </div>

            <h3 className="font-editorial text-[clamp(2.35rem,4.2vw,3.4rem)] leading-[0.98] font-light tracking-[-0.022em]">
              <span className="recognition-gold-text">Recognition</span>
              <span className="italic text-[var(--accent-strong)]">.</span>
            </h3>
          </div>

          <p className="max-w-[34ch] text-sm leading-relaxed text-[var(--text-secondary)] sm:text-right">
            Selected competitive &amp; global honors.
          </p>
        </div>

        {/* Tapered Champagne-Gold Architectural Hairline */}
        <div className="flex items-center gap-3" aria-hidden="true">
          <span className="h-[1px] w-10 bg-[var(--accent-strong)]" />
          <span className="h-1.5 w-1.5 rotate-45 border border-[var(--accent-strong)]/80 bg-[var(--accent)]/25" />
          <span
            className="h-px flex-1"
            style={{
              background:
                'linear-gradient(90deg, var(--hairline-strong) 0%, var(--hairline) 48%, transparent 100%)',
            }}
          />
        </div>
      </div>

      {/* Wide Museum Display Cabinet Panel */}
      <div
        ref={cabinetRef}
        onMouseMove={handleCabinetPointerMove}
        onMouseLeave={handleCabinetPointerLeave}
        className="cabinet-velvet relative w-full overflow-hidden border md:min-h-[380px]"
        style={{
          borderColor: 'color-mix(in srgb, var(--brass) 30%, transparent)',
          boxShadow:
            'inset 0 1px 0 rgba(200,181,138,0.16), inset 0 -1px 0 rgba(0,0,0,0.65), 0 22px 44px -32px rgba(0,0,0,0.75)',
        }}
      >
        {/* Subtle inner satin cabinet bezel */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[6px] z-20 border"
          style={{
            borderColor: 'color-mix(in srgb, var(--brass) 12%, transparent)',
          }}
        />

        {/* Desktop cursor spotlight pool inside cabinet interior */}
        {!isTouchDevice && !prefersReducedMotion && (
          <div
            ref={cursorPoolRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-500"
            style={{
              background:
                'radial-gradient(320px circle at var(--cab-x, 50%) var(--cab-y, 40%), rgba(200,181,138,0.10), transparent 72%)',
            }}
          />
        )}

        {/* Faint glass front: continuous slow diagonal glare drift (desktop fine-pointer only, paused off-screen/tab hidden) */}
        {!prefersReducedMotion && !isMobile && !isTouchDevice && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
          >
            <div
              className={`cabinet-glass-glare absolute inset-y-0 left-0 w-[34%] ${
                !inView || !isTabVisible ? 'anim-paused' : ''
              }`}
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(236,232,225,0.85) 48%, rgba(200,181,138,0.55) 56%, transparent 100%)',
              }}
            />
            {/* One-shot reveal glare pass */}
            <div
              ref={revealGlareRef}
              className="absolute inset-y-0 left-0 w-[38%] -skew-x-[22deg]"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(236,232,225,0.9) 50%, transparent 100%)',
                opacity: 0,
              }}
            />
          </div>
        )}

        {/* Two Side-by-Side Display Bays (stacked vertically on mobile) */}
        <div className="relative z-10 grid grid-cols-1 divide-y divide-[rgba(200,181,138,0.16)] md:min-h-[380px] md:grid-cols-2 md:divide-x md:divide-y-0">
          {/* ==============================================================
              BAY 1: Kaggle Bronze Medal
             ============================================================== */}
          <button
            ref={(el) => registerItemRef(kaggleEntry.globalIndex, el)}
            type="button"
            tabIndex={focusedGlobalIndex === kaggleEntry.globalIndex ? 0 : -1}
            aria-label="Open recognition: Kaggle Bronze Medal, Twitter Sentiment Extraction, ranked 149th of 2,200+"
            onMouseEnter={() => {
              if (!isTouchDevice) {
                setActiveBay(0);
                triggerMedalMotion();
              }
            }}
            onMouseLeave={() => setActiveBay(null)}
            onFocus={() => {
              onFocusItem(kaggleEntry.globalIndex);
              setActiveBay(0);
              triggerMedalMotion();
            }}
            onBlur={() => setActiveBay(null)}
            onKeyDown={(e) => onKeyDownItem(e, cabinetRowIndex, 0)}
            onClick={() => {
              if (isTouchDevice && !prefersReducedMotion) {
                triggerMedalMotion();
                if (tapTimerRef.current !== null) {
                  window.clearTimeout(tapTimerRef.current);
                }
                tapTimerRef.current = window.setTimeout(() => {
                  onOpenItem(kaggleEntry.globalIndex);
                }, 240);
                return;
              }
              onOpenItem(kaggleEntry.globalIndex);
            }}
            className="group relative flex min-h-[360px] w-full cursor-pointer flex-col items-center justify-between px-6 pt-5 pb-7 text-center transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[var(--brass)] sm:px-10 md:min-h-[380px]"
          >
            {/* Warm Champagne Top Spotlight Cone (brightens ~15% on hover/focus) */}
            <div
              ref={(el) => {
                spotlightRefs.current[0] = el;
              }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
            >
              <div
                className="absolute inset-x-0 top-0 h-[84%] transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  opacity: isMobile || isTouchDevice ? 0.9 : activeBay === 0 ? 1 : 0.85,
                  background:
                    'radial-gradient(62% 76% at 50% 0%, rgba(200,181,138,0.17) 0%, rgba(200,181,138,0.06) 44%, transparent 78%)',
                }}
              />
              {/* Tiny museum recessed lamp bezel at top center */}
              <span
                className="absolute left-1/2 top-0 h-[2px] w-14 -translate-x-1/2"
                style={{
                  background:
                    'linear-gradient(90deg, transparent, rgba(200,181,138,0.65), transparent)',
                }}
              />
            </div>

            {/* Hanging Bronze Medal Inline SVG */}
            <div className="relative z-10 flex h-[176px] w-full items-start justify-center">
              <svg
                aria-hidden="true"
                viewBox="0 0 140 176"
                className="h-[172px] w-[140px] overflow-visible"
                fill="none"
              >
                <defs>
                  {/* Medal radial bronze gradient using --bronze (#A87445) strictly here */}
                  <radialGradient
                    id="kaggle-bronze-face"
                    cx="36%"
                    cy="32%"
                    r="68%"
                  >
                    <stop offset="0%" stopColor="#CC9968" />
                    <stop offset="46%" stopColor="var(--bronze)" />
                    <stop offset="84%" stopColor="#7A512D" />
                    <stop offset="100%" stopColor="#56371D" />
                  </radialGradient>

                  <linearGradient
                    id="kaggle-bronze-rim"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#D7A778" />
                    <stop offset="45%" stopColor="var(--bronze)" />
                    <stop offset="100%" stopColor="#5E3D20" />
                  </linearGradient>

                  <linearGradient
                    id="kaggle-ribbon-blue"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="0%"
                  >
                    <stop offset="0%" stopColor="#1A2635" />
                    <stop offset="28%" stopColor="#26384E" />
                    <stop offset="50%" stopColor="#2E435B" />
                    <stop offset="72%" stopColor="#223246" />
                    <stop offset="100%" stopColor="#16212E" />
                  </linearGradient>

                  <linearGradient
                    id="kaggle-medal-sheen"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="0%"
                  >
                    <stop offset="0%" stopColor="#FFF5E2" stopOpacity="0" />
                    <stop offset="50%" stopColor="#FFF5E2" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#FFF5E2" stopOpacity="0" />
                  </linearGradient>

                  <clipPath id="kaggle-medal-clip">
                    <circle cx="70" cy="124" r="40" />
                  </clipPath>

                  <filter
                    id="kaggle-medal-shadow"
                    x="-20%"
                    y="-10%"
                    width="140%"
                    height="140%"
                  >
                    <feDropShadow
                      dx="0"
                      dy="10"
                      stdDeviation="7"
                      floodColor="#000000"
                      floodOpacity="0.6"
                    />
                  </filter>
                </defs>

                {/* Brass Mounting Plate & Hook at Top of Bay */}
                <line
                  x1="56"
                  y1="2"
                  x2="84"
                  y2="2"
                  stroke="var(--brass)"
                  strokeOpacity="0.55"
                  strokeWidth="1.2"
                />
                <path
                  d="M70 2 L70 9 M66 9 C66 13.5 74 13.5 74 9"
                  stroke="var(--brass)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <circle
                  cx="70"
                  cy="9.5"
                  r="2.2"
                  fill="#0B0D12"
                  stroke="var(--brass)"
                  strokeWidth="1.2"
                />

                {/* Pendulum Assembly Pivoting from Brass Hook */}
                <g ref={medalPendulumRef} filter="url(#kaggle-medal-shadow)">
                  {/* Ribbon Folded V-Strap in Desaturated Ink-Blue with Hairline Edge */}
                  <path
                    d="M66 11 L74 11 L85 75 L55 75 Z"
                    fill="url(#kaggle-ribbon-blue)"
                    stroke="rgba(200,181,138,0.32)"
                    strokeWidth="0.85"
                  />
                  {/* Subtle central vertical crease + side hairline trims */}
                  <line
                    x1="70"
                    y1="13"
                    x2="70"
                    y2="74"
                    stroke="rgba(10,12,16,0.45)"
                    strokeWidth="1"
                  />
                  <line
                    x1="60"
                    y1="74"
                    x2="67.5"
                    y2="13"
                    stroke="rgba(200,181,138,0.22)"
                    strokeWidth="0.6"
                  />
                  <line
                    x1="80"
                    y1="74"
                    x2="72.5"
                    y2="13"
                    stroke="rgba(200,181,138,0.22)"
                    strokeWidth="0.6"
                  />

                  {/* Brass Clasp Bar & Jump Ring */}
                  <rect
                    x="57"
                    y="74"
                    width="26"
                    height="4.5"
                    rx="1.2"
                    fill="#1C2028"
                    stroke="var(--brass)"
                    strokeOpacity="0.72"
                    strokeWidth="0.9"
                  />
                  <circle
                    cx="70"
                    cy="81.5"
                    r="3.8"
                    stroke="var(--brass)"
                    strokeWidth="1.35"
                    fill="none"
                  />

                  {/* Circular Bronze Medal Body */}
                  <circle
                    cx="70"
                    cy="124"
                    r="41"
                    fill="url(#kaggle-bronze-rim)"
                  />
                  <circle
                    cx="70"
                    cy="124"
                    r="38.2"
                    fill="url(#kaggle-bronze-face)"
                  />

                  {/* Concentric Engraved Rings */}
                  <circle
                    cx="70"
                    cy="124"
                    r="34.5"
                    stroke="rgba(255,238,214,0.32)"
                    strokeWidth="0.75"
                  />
                  <circle
                    cx="70"
                    cy="124"
                    r="31.2"
                    stroke="rgba(48,28,12,0.45)"
                    strokeWidth="0.75"
                  />
                  <circle
                    cx="70"
                    cy="124"
                    r="23.5"
                    stroke="rgba(255,238,214,0.18)"
                    strokeWidth="0.6"
                    strokeDasharray="1.5 2.5"
                  />

                  {/* Soft Specular Highlight Arc on Upper-Left Rim */}
                  <path
                    d="M 41 107 A 34 34 0 0 1 78 90.8"
                    stroke="rgba(255,244,225,0.52)"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />

                  {/* Small Delicate Laurel Line Drawing (No Logos/Trademarks) */}
                  <g
                    stroke="rgba(250,235,212,0.72)"
                    strokeWidth="0.95"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {/* Left Laurel Branch */}
                    <path d="M55 144 C46 135 45 117 53 106" />
                    <path d="M51 139 L46 137 M49 132 L44 130 M48 125 L44 122 M49 118 L46 114 M51 111 L49 107" />
                    <path d="M52 135 L55 131 M50 128 L53 124 M50 121 L53 117 M51 114 L54 111" />

                    {/* Right Laurel Branch */}
                    <path d="M85 144 C94 135 95 117 87 106" />
                    <path d="M89 139 L94 137 M91 132 L96 130 M92 125 L96 122 M91 118 L94 114 M89 111 L91 107" />
                    <path d="M88 135 L85 131 M90 128 L87 124 M90 121 L87 117 M89 114 L86 111" />

                    {/* Bottom Tie Knot */}
                    <path d="M64 146 L76 146" strokeOpacity="0.55" />
                  </g>

                  {/* Engraved Rank Numeral "149" in Small Editorial Serif */}
                  <text
                    x="70"
                    y="129.5"
                    textAnchor="middle"
                    fill="#F5E6CE"
                    style={{
                      fontFamily: 'var(--font-serif)',
                      fontSize: '19px',
                      fontWeight: 500,
                      letterSpacing: '0.04em',
                    }}
                  >
                    149
                  </text>

                  {/* Single-Sweep Specular Highlight Clipped to Medal Face */}
                  <g clipPath="url(#kaggle-medal-clip)">
                    <g ref={medalSheenRef} opacity="0">
                      <rect
                        x="48"
                        y="78"
                        width="32"
                        height="94"
                        transform="skewX(-20)"
                        fill="url(#kaggle-medal-sheen)"
                      />
                    </g>
                  </g>
                </g>
              </svg>
            </div>

            {/* Polished Dark Plinth + Engraved Plaque + Soft Reflection Beneath */}
            <div
              ref={(el) => {
                plaqueRefs.current[0] = el;
              }}
              className="relative z-10 mt-5 w-full max-w-[360px]"
            >
              {/* Polished Dark Plinth Platform */}
              <div
                className="relative border px-5 py-4 transition-colors duration-300"
                style={{
                  borderColor:
                    activeBay === 0
                      ? 'color-mix(in srgb, var(--brass) 56%, transparent)'
                      : 'color-mix(in srgb, var(--brass) 32%, transparent)',
                  background:
                    'linear-gradient(180deg, #171B24 0%, #10131A 64%, #0C0F15 100%)',
                  boxShadow:
                    'inset 0 1px 0 rgba(200,181,138,0.22), 0 12px 24px -14px rgba(0,0,0,0.85)',
                }}
              >
                {/* Engraved Brass Inner Hairline Frame */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[4px] border"
                  style={{
                    borderColor:
                      'color-mix(in srgb, var(--brass) 22%, transparent)',
                  }}
                />

                {/* Four Tiny Engraved Corner Pins */}
                <span
                  aria-hidden="true"
                  className="absolute left-2 top-2 h-1 w-1 rounded-full bg-[var(--brass)]/45"
                />
                <span
                  aria-hidden="true"
                  className="absolute right-2 top-2 h-1 w-1 rounded-full bg-[var(--brass)]/45"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-2 left-2 h-1 w-1 rounded-full bg-[var(--brass)]/45"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-2 right-2 h-1 w-1 rounded-full bg-[var(--brass)]/45"
                />

                <div className="relative space-y-1.5 px-1">
                  <p
                    className="text-[11px] font-medium tracking-[0.14em] [font-variant:small-caps]"
                    style={{ color: 'var(--brass)' }}
                  >
                    Kaggle Competition
                  </p>
                  <p
                    className="font-editorial text-[23px] leading-[1.12] font-normal tracking-[-0.01em] text-[#ECE8E1]"
                    style={{ textShadow: '0 1px 1px rgba(0,0,0,0.75)' }}
                  >
                    Twitter Sentiment Extraction
                  </p>
                  <p className="pt-0.5 text-[12.5px] leading-[1.45] text-[#D7DBE3]">
                    Bronze Medal, ranked 149th of 2,200+ competitors
                  </p>
                  <p className="text-[12px] leading-[1.4] text-[#B9BEC6]">
                    NLP and sentiment extraction
                  </p>
                </div>
              </div>

              {/* Soft Reflection Beneath the Polished Plinth */}
              <div
                aria-hidden="true"
                className="mx-3 h-4"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(200,181,138,0.11) 0%, rgba(200,181,138,0.03) 45%, transparent 100%)',
                }}
              />
            </div>
          </button>

          {/* ==============================================================
              BAY 2: Guinness World Record Participation Certificate
             ============================================================== */}
          <button
            ref={(el) => registerItemRef(guinnessEntry.globalIndex, el)}
            type="button"
            tabIndex={focusedGlobalIndex === guinnessEntry.globalIndex ? 0 : -1}
            aria-label="Open recognition: Guinness World Record participation certificate"
            onMouseEnter={() => {
              if (!isTouchDevice) {
                setActiveBay(1);
              }
            }}
            onMouseMove={handleFramePointerMove}
            onMouseLeave={() => {
              setActiveBay(null);
              resetFrameTilt();
            }}
            onFocus={() => {
              onFocusItem(guinnessEntry.globalIndex);
              setActiveBay(1);
              applyFrameFocusTilt();
            }}
            onBlur={() => {
              setActiveBay(null);
              resetFrameTilt();
            }}
            onKeyDown={(e) => onKeyDownItem(e, cabinetRowIndex, 1)}
            onClick={() => onOpenItem(guinnessEntry.globalIndex)}
            className="group relative flex min-h-[360px] w-full cursor-pointer flex-col items-center justify-between px-6 pt-5 pb-7 text-center transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[var(--brass)] sm:px-10 md:min-h-[380px]"
          >
            {/* Warm Champagne Top Spotlight Cone (brightens ~15% on hover/focus) */}
            <div
              ref={(el) => {
                spotlightRefs.current[1] = el;
              }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
            >
              <div
                className="absolute inset-x-0 top-0 h-[84%] transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  opacity: isMobile || isTouchDevice ? 0.9 : activeBay === 1 ? 1 : 0.85,
                  background:
                    'radial-gradient(62% 76% at 50% 0%, rgba(200,181,138,0.17) 0%, rgba(200,181,138,0.06) 44%, transparent 78%)',
                }}
              />
              <span
                className="absolute left-1/2 top-0 h-[2px] w-14 -translate-x-1/2"
                style={{
                  background:
                    'linear-gradient(90deg, transparent, rgba(200,181,138,0.65), transparent)',
                }}
              />
            </div>

            {/* Framed Certificate Standing on Minimalist Display Easel */}
            <div className="relative z-10 flex h-[176px] w-full items-end justify-center pb-1">
              <div className="relative flex flex-col items-center">
                {/* Easel Back Support Legs */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 216 164"
                  className="pointer-events-none absolute -bottom-2 left-1/2 h-[164px] w-[216px] -translate-x-1/2"
                  fill="none"
                >
                  {/* Rear easel legs */}
                  <line
                    x1="54"
                    y1="14"
                    x2="34"
                    y2="160"
                    stroke="rgba(200,181,138,0.34)"
                    strokeWidth="1.6"
                  />
                  <line
                    x1="162"
                    y1="14"
                    x2="182"
                    y2="160"
                    stroke="rgba(200,181,138,0.34)"
                    strokeWidth="1.6"
                  />
                  {/* Horizontal easel rest bar */}
                  <line
                    x1="28"
                    y1="148"
                    x2="188"
                    y2="148"
                    stroke="rgba(200,181,138,0.44)"
                    strokeWidth="2"
                  />
                  {/* Subtle shadow under easel feet */}
                  <ellipse
                    cx="108"
                    cy="160"
                    rx="78"
                    ry="3.5"
                    fill="rgba(0,0,0,0.58)"
                  />
                </svg>

                {/* Tilting Satin-Metal Certificate Frame */}
                <div
                  ref={frameTiltRef}
                  className="relative mb-2 w-[204px] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform sm:w-[220px]"
                  style={{
                    transform: 'perspective(900px) rotateX(0deg) rotateY(0deg)',
                    transformStyle: 'preserve-3d',
                  }}
                >
                  {/* Thin Satin-Metal Outer Frame */}
                  <div
                    className="relative aspect-[4/3] w-full overflow-hidden border p-[7px]"
                    style={{
                      borderColor:
                        'color-mix(in srgb, var(--brass) 58%, transparent)',
                      background:
                        'linear-gradient(145deg, #252A34 0%, #151820 55%, #0D1016 100%)',
                      boxShadow:
                        '0 18px 28px -14px rgba(0,0,0,0.85), inset 0 1px 0 rgba(200,181,138,0.3)',
                    }}
                  >
                    {/* Cream Mat in Bone Tones */}
                    <div
                      className="relative flex h-full w-full items-center justify-center border p-2.5"
                      style={{
                        backgroundColor: '#ECE8E1',
                        borderColor: 'rgba(18,21,28,0.14)',
                        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.65)',
                      }}
                    >
                      {/* Recessed Inner Mat Window */}
                      <div
                        className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden border px-3 py-2.5"
                        style={{
                          backgroundColor: '#F4F1EA',
                          borderColor: 'rgba(140,109,56,0.28)',
                        }}
                      >
                        {hasGuinnessImage ? (
                          <img
                            src={guinnessEntry.cert.image}
                            alt=""
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={() => setGuinnessImgError(true)}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          /* Quiet Typographic Placeholder: Horizontal Text Lines + Thin Seal Ring (Zero Brand Marks) */
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 160 100"
                            className="h-full w-full"
                            fill="none"
                          >
                            {/* Fine archival frame rule */}
                            <rect
                              x="4"
                              y="4"
                              width="152"
                              height="92"
                              stroke="#8C6D38"
                              strokeOpacity="0.28"
                              strokeWidth="0.7"
                            />
                            {/* Quiet typographic heading lines */}
                            <line
                              x1="46"
                              y1="20"
                              x2="114"
                              y2="20"
                              stroke="#2A2E37"
                              strokeOpacity="0.52"
                              strokeWidth="1.4"
                            />
                            <line
                              x1="34"
                              y1="32"
                              x2="126"
                              y2="32"
                              stroke="#171A21"
                              strokeOpacity="0.72"
                              strokeWidth="2.2"
                            />
                            {/* Body horizontal text lines */}
                            <line
                              x1="28"
                              y1="45"
                              x2="132"
                              y2="45"
                              stroke="#545B68"
                              strokeOpacity="0.38"
                              strokeWidth="1.1"
                            />
                            <line
                              x1="38"
                              y1="53"
                              x2="122"
                              y2="53"
                              stroke="#545B68"
                              strokeOpacity="0.34"
                              strokeWidth="1.1"
                            />
                            <line
                              x1="50"
                              y1="61"
                              x2="110"
                              y2="61"
                              stroke="#545B68"
                              strokeOpacity="0.28"
                              strokeWidth="1.1"
                            />

                            {/* Thin Geometric Seal Ring (Bottom Center) */}
                            <circle
                              cx="80"
                              cy="79"
                              r="9.5"
                              stroke="#8C6D38"
                              strokeOpacity="0.58"
                              strokeWidth="0.9"
                            />
                            <circle
                              cx="80"
                              cy="79"
                              r="6.5"
                              stroke="#8C6D38"
                              strokeOpacity="0.4"
                              strokeWidth="0.6"
                              strokeDasharray="1.4 1.6"
                            />
                            <circle
                              cx="80"
                              cy="79"
                              r="1.4"
                              fill="#8C6D38"
                              fillOpacity="0.45"
                            />

                            {/* Flanking signature lines */}
                            <line
                              x1="24"
                              y1="82"
                              x2="56"
                              y2="82"
                              stroke="#545B68"
                              strokeOpacity="0.32"
                              strokeWidth="0.8"
                            />
                            <line
                              x1="104"
                              y1="82"
                              x2="136"
                              y2="82"
                              stroke="#545B68"
                              strokeOpacity="0.32"
                              strokeWidth="0.8"
                            />
                          </svg>
                        )}
                      </div>
                    </div>

                    {/* Protective Certificate Glass Glare Layer (shifts on hover/focus) */}
                    <div
                      ref={frameGlareRef}
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-4 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
                      style={{
                        opacity: 0.55,
                        background:
                          'linear-gradient(122deg, transparent 22%, rgba(255,255,255,0.16) 44%, rgba(200,181,138,0.10) 52%, transparent 72%)',
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Polished Dark Plinth + Engraved Plaque + Soft Reflection Beneath */}
            <div
              ref={(el) => {
                plaqueRefs.current[1] = el;
              }}
              className="relative z-10 mt-5 w-full max-w-[360px]"
            >
              <div
                className="relative border px-5 py-4 transition-colors duration-300"
                style={{
                  borderColor:
                    activeBay === 1
                      ? 'color-mix(in srgb, var(--brass) 56%, transparent)'
                      : 'color-mix(in srgb, var(--brass) 32%, transparent)',
                  background:
                    'linear-gradient(180deg, #171B24 0%, #10131A 64%, #0C0F15 100%)',
                  boxShadow:
                    'inset 0 1px 0 rgba(200,181,138,0.22), 0 12px 24px -14px rgba(0,0,0,0.85)',
                }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[4px] border"
                  style={{
                    borderColor:
                      'color-mix(in srgb, var(--brass) 22%, transparent)',
                  }}
                />
                <span
                  aria-hidden="true"
                  className="absolute left-2 top-2 h-1 w-1 rounded-full bg-[var(--brass)]/45"
                />
                <span
                  aria-hidden="true"
                  className="absolute right-2 top-2 h-1 w-1 rounded-full bg-[var(--brass)]/45"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-2 left-2 h-1 w-1 rounded-full bg-[var(--brass)]/45"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-2 right-2 h-1 w-1 rounded-full bg-[var(--brass)]/45"
                />

                <div className="relative space-y-1.5 px-1">
                  <p
                    className="text-[11px] font-medium tracking-[0.14em] [font-variant:small-caps]"
                    style={{ color: 'var(--brass)' }}
                  >
                    Guinness World Records
                  </p>
                  <p
                    className="font-editorial text-[23px] leading-[1.12] font-normal tracking-[-0.01em] text-[#ECE8E1]"
                    style={{ textShadow: '0 1px 1px rgba(0,0,0,0.75)' }}
                  >
                    Participation Certificate
                  </p>
                  <p className="pt-0.5 text-[12.5px] leading-[1.48] text-[#D7DBE3]">
                    Largest online photo album of people displaying a digital
                    certificate
                  </p>
                </div>
              </div>

              {/* Soft Reflection Beneath the Polished Plinth */}
              <div
                aria-hidden="true"
                className="mx-3 h-4"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(200,181,138,0.11) 0%, rgba(200,181,138,0.03) 45%, transparent 100%)',
                }}
              />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
