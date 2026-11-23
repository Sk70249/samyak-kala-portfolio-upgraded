import { useCallback, useEffect, useId, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { ArrowUpRight, RotateCcw, Shuffle } from 'lucide-react';
import { PROJECTS, type ProjectCardData } from '../data/projects';

gsap.registerPlugin(ScrollTrigger);

interface ProjectsSectionProps {
  isTouchDevice: boolean;
  isMobile: boolean;
  isTabVisible: boolean;
  prefersReducedMotion: boolean;
}

// Hand-placed resting stack offsets (1–2px shifts, under 1 deg rotation)
const RESTING_OFFSETS = [
  { x: -2, y: 3, rotate: -0.75 },
  { x: 1.5, y: 1.5, rotate: 0.55 },
  { x: -1, y: 0.5, rotate: -0.35 },
  { x: 0, y: 0, rotate: 0.2 },
];

function PlayingCardBack({ patternId }: { patternId: string }) {
  return (
    <div
      aria-hidden="true"
      className="relative h-full w-full overflow-hidden rounded-[16px] border border-[#D7C08E]/35 bg-[var(--card-back-bg)]"
      style={{
        boxShadow: '0 16px 32px -18px rgba(0, 0, 0, 0.55)',
      }}
    >
      {/* Fine repeated champagne diamond lattice SVG */}
      <svg
        className="pointer-events-none absolute inset-[10px] h-[calc(100%-20px)] w-[calc(100%-20px)] rounded-[8px]"
        width="100%"
        height="100%"
      >
        <defs>
          <pattern
            id={patternId}
            width="20"
            height="28"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M10 0 L20 14 L10 28 L0 14 Z"
              fill="none"
              stroke="#D7C08E"
              strokeOpacity="0.22"
              strokeWidth="0.65"
            />
            <circle cx="10" cy="14" r="0.85" fill="#D7C08E" fillOpacity="0.28" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>

      {/* Printed card inner frame inset 10px */}
      <div className="pointer-events-none absolute inset-[10px] rounded-[8px] border border-[#D7C08E]/28" />

      {/* Subtle corner diamond pips */}
      <span className="pointer-events-none absolute left-4 top-3.5 text-[9px] text-[#D7C08E]/70">
        ◆
      </span>
      <span className="pointer-events-none absolute bottom-3.5 right-4 text-[9px] text-[#D7C08E]/70">
        ◆
      </span>

      {/* Centered SK monogram inside a thin champagne ring */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="flex h-[74px] w-[74px] items-center justify-center rounded-full border border-[#D7C08E]/45 bg-[var(--card-back-bg)]">
          <div className="flex h-[62px] w-[62px] items-center justify-center rounded-full border border-[#D7C08E]/25">
            <span className="font-editorial text-[26px] font-light italic tracking-[-0.02em] text-[#F5F2EC]">
              SK
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function CardCornerPip({
  index,
  rotated = false,
}: {
  index: string;
  rotated?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none flex flex-col items-center leading-none ${
        rotated ? 'rotate-180' : ''
      }`}
    >
      <span className="font-mono-tech text-[11px] font-medium tracking-[0.06em] text-[var(--accent-strong)] [font-variant:small-caps]">
        {index}
      </span>
      <span className="mt-1 text-[8px] text-[var(--accent)]">◆</span>
    </div>
  );
}

function shuffleOrder(cards: ProjectCardData[]): ProjectCardData[] {
  const next = [...cards];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  // Ensure order visibly changes if random shuffle produced identical order
  if (next.every((c, idx) => c.id === cards[idx].id) && next.length > 1) {
    [next[0], next[1]] = [next[1], next[0]];
  }
  return next;
}

export function ProjectsSection({
  isTouchDevice,
  isMobile,
  isTabVisible,
  prefersReducedMotion,
}: ProjectsSectionProps) {
  const latticeBaseId = useId().replace(/:/g, '');
  const sectionRef = useRef<HTMLElement>(null);
  const deckWrapperRef = useRef<HTMLDivElement>(null);
  const deckButtonRef = useRef<HTMLButtonElement>(null);
  const detailHeadingRef = useRef<HTMLHeadingElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shuffleTlRef = useRef<gsap.core.Timeline | null>(null);
  const draggedRecentlyRef = useRef(false);

  const [deck, setDeck] = useState<ProjectCardData[]>(() => [...PROJECTS]);
  const [drawnCard, setDrawnCard] = useState<ProjectCardData | null>(null);
  const [drawnPosition, setDrawnPosition] = useState<number>(0); // 1-based cycle counter
  const [isShuffling, setIsShuffling] = useState(false);
  const [deckHovered, setDeckHovered] = useState(false);
  const [inView, setInView] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  // Track section visibility for breathing motion & one-time entrance riffle shuffle
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Reusable GSAP riffle shuffle animation (~1.35s, expo.out)
  const runRiffleShuffle = useCallback(
    (onMidpoint?: () => void) => {
      if (prefersReducedMotion) {
        onMidpoint?.();
        return;
      }

      const nodes = cardRefs.current.filter(Boolean) as HTMLDivElement[];
      if (nodes.length === 0) {
        onMidpoint?.();
        return;
      }

      shuffleTlRef.current?.kill();
      setIsShuffling(true);

      const tl = gsap.timeline({
        onComplete: () => {
          setIsShuffling(false);
        },
      });

      const leftHalf = nodes.slice(0, Math.ceil(nodes.length / 2));
      const rightHalf = nodes.slice(Math.ceil(nodes.length / 2));

      const splitOffset = isMobile ? 42 : 66;

      // Split into two neat halves
      tl.to(leftHalf, {
        x: -splitOffset,
        y: (i) => i * -2,
        rotation: -4.2,
        duration: 0.36,
        ease: 'expo.out',
      })
        .to(
          rightHalf,
          {
            x: splitOffset,
            y: (i) => i * -2,
            rotation: 4.2,
            duration: 0.36,
            ease: 'expo.out',
          },
          '<'
        )
        .call(() => {
          onMidpoint?.();
        })
        // Interleave back to center with soft 0.06s stagger
        .to(
          nodes,
          {
            x: (i) => RESTING_OFFSETS[i % RESTING_OFFSETS.length].x,
            y: (i) => RESTING_OFFSETS[i % RESTING_OFFSETS.length].y - 5,
            rotation: (i) => RESTING_OFFSETS[i % RESTING_OFFSETS.length].rotate,
            duration: 0.56,
            stagger: {
              each: 0.06,
              from: 'edges',
            },
            ease: 'expo.out',
          },
          '+=0.06'
        )
        // Square up crisply
        .to(nodes, {
          y: (i) => RESTING_OFFSETS[i % RESTING_OFFSETS.length].y,
          duration: 0.34,
          ease: 'expo.out',
        });

      shuffleTlRef.current = tl;
    },
    [prefersReducedMotion, isMobile]
  );

  // Subtle quick deck re-square pulse after cycling a card back to the bottom
  const pulseSquareDeck = useCallback(() => {
    if (prefersReducedMotion) return;
    const nodes = cardRefs.current.filter(Boolean) as HTMLDivElement[];
    if (nodes.length === 0) return;

    gsap.fromTo(
      nodes,
      { y: (i) => RESTING_OFFSETS[i % RESTING_OFFSETS.length].y + 3 },
      {
        y: (i) => RESTING_OFFSETS[i % RESTING_OFFSETS.length].y,
        duration: 0.32,
        stagger: 0.03,
        ease: 'expo.out',
      }
    );
  }, [prefersReducedMotion]);

  // One-time entrance riffle shuffle when scrolled into view
  useEffect(() => {
    if (prefersReducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top 74%',
        once: true,
        onEnter: () => {
          runRiffleShuffle();
        },
      });
    }, sectionRef);

    return () => {
      shuffleTlRef.current?.kill();
      ctx.revert();
    };
  }, [prefersReducedMotion, runRiffleShuffle]);

  // Draw the top card from the deck (or advance to next card)
  const drawNextCard = useCallback(() => {
    if (isShuffling) return;

    setDeck((prevDeck) => {
      const [top, ...rest] = prevDeck;
      if (!top) return prevDeck;

      const nextPos = drawnCard ? (drawnPosition % prevDeck.length) + 1 : 1;
      setDrawnCard(top);
      setDrawnPosition(nextPos);
      setAnnouncement(
        `Card ${nextPos} of ${prevDeck.length}: ${top.title}`
      );
      return [...rest, top];
    });

    if (drawnCard) {
      pulseSquareDeck();
    }
  }, [drawnCard, drawnPosition, isShuffling, pulseSquareDeck]);

  // Draw previous card in deck cycle
  const drawPrevCard = useCallback(() => {
    if (isShuffling) return;

    setDeck((prevDeck) => {
      if (prevDeck.length < 2) return prevDeck;
      // Currently displayed card sits at the end of prevDeck; previous card is before it
      const last = prevDeck[prevDeck.length - 1];
      const secondLast = prevDeck[prevDeck.length - 2];
      const nextOrder = [last, ...prevDeck.slice(0, prevDeck.length - 1)];

      const targetCard = drawnCard ? secondLast : last;
      const nextPos = drawnCard
        ? ((drawnPosition - 2 + prevDeck.length) % prevDeck.length) + 1
        : prevDeck.length;

      setDrawnCard(targetCard);
      setDrawnPosition(nextPos);
      setAnnouncement(
        `Card ${nextPos} of ${prevDeck.length}: ${targetCard.title}`
      );
      return nextOrder;
    });

    pulseSquareDeck();
  }, [drawnCard, drawnPosition, isShuffling, pulseSquareDeck]);

  const returnToDeck = useCallback(() => {
    if (!drawnCard) return;
    setDrawnCard(null);
    setDrawnPosition(0);
    setAnnouncement('Card returned to deck.');
    pulseSquareDeck();
    window.setTimeout(() => {
      deckButtonRef.current?.focus();
    }, 60);
  }, [drawnCard, pulseSquareDeck]);

  const handleShuffle = useCallback(() => {
    if (isShuffling) return;
    setDrawnCard(null);
    setDrawnPosition(0);
    runRiffleShuffle(() => {
      setDeck((prev) => shuffleOrder(prev));
      setAnnouncement(`Deck shuffled. ${PROJECTS.length} cards ready.`);
    });
  }, [isShuffling, runRiffleShuffle]);

  // Move focus cleanly to detail card heading when a card is drawn
  useEffect(() => {
    if (!drawnCard) return;
    const timer = window.setTimeout(() => {
      detailHeadingRef.current?.focus({ preventScroll: true });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [drawnCard]);

  // Keyboard support: ArrowLeft/ArrowRight draw previous/next, Esc returns to deck
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const section = sectionRef.current;
      if (!section) return;
      const focusInside = section.contains(document.activeElement);
      if (!focusInside && !drawnCard) return;

      if (e.key === 'Escape' && drawnCard) {
        e.preventDefault();
        returnToDeck();
      } else if (e.key === 'ArrowRight' && (focusInside || drawnCard)) {
        // Avoid interfering with input fields or modals elsewhere
        if (
          document.activeElement?.closest('[role="dialog"]') ||
          document.activeElement?.tagName === 'INPUT'
        ) {
          return;
        }
        e.preventDefault();
        drawNextCard();
      } else if (e.key === 'ArrowLeft' && (focusInside || drawnCard)) {
        if (
          document.activeElement?.closest('[role="dialog"]') ||
          document.activeElement?.tagName === 'INPUT'
        ) {
          return;
        }
        e.preventDefault();
        drawPrevCard();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawnCard, drawNextCard, drawPrevCard, returnToDeck]);

  // Drag/swipe top card left or right (threshold 60px) to draw
  const handleTopCardDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (Math.abs(info.offset.x) >= 60 || Math.abs(info.velocity.x) >= 420) {
      draggedRecentlyRef.current = true;
      window.setTimeout(() => {
        draggedRecentlyRef.current = false;
      }, 220);

      if (info.offset.x < 0) {
        drawNextCard();
      } else {
        drawPrevCard();
      }
    }
  };

  const handleDeckClick = () => {
    if (draggedRecentlyRef.current) return;
    drawNextCard();
  };

  const breathingActive =
    inView && isTabVisible && !prefersReducedMotion && !isShuffling;

  return (
    <section
      id="projects"
      ref={sectionRef}
      aria-labelledby="projects-heading"
      className="landscape-compact-section relative border-t border-[var(--hairline-subtle)] py-18 sm:py-24 md:py-32"
    >
      {/* Polite screen-reader live status region */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <div className="mx-auto max-w-[1440px] px-5 sm:px-6 md:px-12 lg:px-16">
        {/* Section Header */}
        <div className="grid grid-cols-1 gap-6 pb-14 lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className="lg:col-span-3">
            <h2
              id="projects-heading"
              data-chapter-detail
              className="text-[13px] font-medium tracking-[0.04em] text-[var(--accent)]"
            >
              <span className="font-mono-tech mr-2 text-xs text-[var(--accent)]">
                03
              </span>
              Projects
            </h2>
          </div>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end lg:col-span-9">
            <div className="space-y-2.5">
              <p
                data-chapter-heading
                data-parallax-heading
                className="font-editorial text-[clamp(2.8rem,5.2vw,4.5rem)] leading-[0.98] font-light tracking-[-0.025em] text-[var(--text-primary)]"
              >
                Projects<span className="italic text-[var(--accent-strong)]">.</span>
              </p>
              <p
                data-chapter-support
                className="text-sm text-[var(--text-secondary)]"
              >
                Pick a card.
              </p>
            </div>

            <p
              data-chapter-detail
              className="font-mono-tech text-xs text-[var(--text-muted)]"
            >
              {PROJECTS.length} cards in deck
            </p>
          </div>
        </div>

        {/* Two-Zone Asymmetric Layout: Left Deck (5 cols) + Right Drawn Card Stage (7 cols) */}
        <div className="projects-deck-grid grid grid-cols-1 items-center gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Zone: Felt-Like Spotlight Stage + Deck + Shuffle Button */}
          <div
            data-chapter-content
            className="projects-deck-col relative flex flex-col items-center justify-center rounded-[16px] border border-[var(--hairline)] bg-[var(--bg-stage)] px-5 py-10 sm:px-6 sm:py-14 lg:col-span-5 lg:min-h-[540px]"
          >
            {/* Subtle radial studio spotlight glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[16px]"
              style={{
                background:
                  'radial-gradient(58% 58% at 50% 44%, var(--accent-soft) 0%, transparent 78%)',
              }}
            />

            {/* Tactile Card Stack (5:7 playing-card proportions) */}
            <div
              ref={deckWrapperRef}
              className={`relative z-10 aspect-[5/7] w-[198px] sm:w-[236px] ${
                breathingActive ? 'deck-breathing' : 'anim-paused'
              }`}
            >
              {/* Single accessible button representing the deck */}
              <button
                ref={deckButtonRef}
                type="button"
                aria-label={`Project deck, ${PROJECTS.length} cards. Draw a card.`}
                data-cursor-label={!isTouchDevice ? 'Draw' : undefined}
                onClick={handleDeckClick}
                onMouseEnter={() => {
                  if (!isTouchDevice) setDeckHovered(true);
                }}
                onMouseLeave={() => setDeckHovered(false)}
                onFocus={() => setDeckHovered(true)}
                onBlur={() => setDeckHovered(false)}
                className="group relative block h-full w-full cursor-pointer rounded-[16px] text-left focus-visible:outline-1 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-8"
              >
                {deck.map((card, idx) => {
                  const isTop = idx === deck.length - 1;
                  const rest = RESTING_OFFSETS[idx % RESTING_OFFSETS.length];

                  // On desktop hover, top card lifts 8px and fans very slightly
                  const liftY =
                    isTop && deckHovered && !prefersReducedMotion && !isShuffling
                      ? -8
                      : 0;
                  const fanRot =
                    isTop && deckHovered && !prefersReducedMotion && !isShuffling
                      ? -1.6
                      : 0;

                  const cardBody = (
                    <div
                      ref={(el) => {
                        cardRefs.current[idx] = el;
                      }}
                      style={{
                        transform: `translate3d(${rest.x}px, ${
                          rest.y + liftY
                        }px, 0) rotate(${rest.rotate + fanRot}deg)`,
                        zIndex: idx + 1,
                      }}
                      className="absolute inset-0 rounded-[16px] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    >
                      <PlayingCardBack
                        patternId={`lattice-${latticeBaseId}-${card.id}`}
                      />
                    </div>
                  );

                  if (isTop && !isShuffling) {
                    return (
                      <motion.div
                        key={`top-${card.id}`}
                        drag="x"
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={0.42}
                        dragSnapToOrigin
                        onDragEnd={handleTopCardDragEnd}
                        whileDrag={
                          prefersReducedMotion
                            ? undefined
                            : { rotate: -3, scale: 1.02 }
                        }
                        style={{ zIndex: deck.length + 2 }}
                        className="absolute inset-0 touch-pan-y"
                      >
                        {cardBody}
                      </motion.div>
                    );
                  }

                  return (
                    <div key={`stack-${card.id}`} className="contents">
                      {cardBody}
                    </div>
                  );
                })}
              </button>
            </div>

            {/* Deck Controls: 48px Touch Targets for Draw & Shuffle + Quiet Hint */}
            <div className="relative z-10 mt-8 flex w-full flex-col items-center gap-3 sm:mt-9">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={drawNextCard}
                  disabled={isShuffling}
                  className="sheen-surface inline-flex min-h-[48px] items-center gap-2 border border-[var(--hairline-strong)] bg-[var(--btn-primary-bg)] px-5 py-2.5 text-sm font-medium tracking-[0.02em] text-[var(--btn-primary-text)] transition-colors hover:bg-[var(--btn-primary-bg-hover)] disabled:opacity-50 whitespace-nowrap shrink-0 sm:hidden"
                >
                  <span>{drawnCard ? 'Draw next' : 'Draw card'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShuffle}
                  disabled={isShuffling}
                  className="sheen-surface luxury-panel inline-flex min-h-[48px] items-center gap-2 border border-[var(--hairline)] px-5 py-2.5 text-sm tracking-[0.02em] text-[var(--text-primary)] transition-colors hover:text-[var(--accent-strong)] disabled:opacity-50 whitespace-nowrap shrink-0 sm:text-xs"
                >
                  <Shuffle className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  <span>Shuffle</span>
                </button>

                <span className="font-mono-tech text-xs text-[var(--text-secondary)]">
                  {drawnPosition > 0
                    ? `${String(drawnPosition).padStart(2, '0')} / ${String(
                        PROJECTS.length
                      ).padStart(2, '0')}`
                    : `00 / ${String(PROJECTS.length).padStart(2, '0')}`}
                </span>
              </div>

              <p className="text-center text-xs text-[var(--text-muted)]">
                {isTouchDevice
                  ? 'Tap or swipe card left/right to draw'
                  : 'Click, drag, or use arrow keys to draw'}
              </p>
            </div>
          </div>

          {/* Right Zone: Reserved Drawn Card Detail Stage (7 cols, zero layout shift) */}
          <div
            data-chapter-content
            className="projects-detail-col relative flex min-h-[450px] items-stretch sm:min-h-[470px] lg:col-span-7 lg:min-h-[540px] [perspective:1200px]"
          >
            <AnimatePresence mode="wait" initial={false}>
              {!drawnCard ? (
                /* Empty Drawn-Card Outline State */
                <motion.div
                  key="empty-slot"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="flex w-full flex-col items-center justify-center rounded-[16px] border border-dashed border-[var(--hairline-strong)] bg-[var(--bg-stage)]/65 p-10 text-center"
                >
                  <div className="space-y-4">
                    <span
                      aria-hidden="true"
                      className="block text-sm text-[var(--accent)]"
                    >
                      ◆
                    </span>
                    <p className="font-editorial text-2xl font-light text-[var(--text-primary)] sm:text-3xl">
                      Draw a card to see the project.
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Four selected works in Salesforce architecture, web
                      engineering, and deep learning.
                    </p>
                  </div>
                </motion.div>
              ) : (
                /* Drawn Project Card — 3D Arc & Flip into Playing-Card Detail View */
                <motion.article
                  key={drawnCard.id}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : {
                          opacity: 0.4,
                          x: isMobile || isTouchDevice ? 0 : -110,
                          y: isMobile || isTouchDevice ? -25 : -22,
                          rotateY: 168,
                          rotateZ: isMobile || isTouchDevice ? 0 : -5,
                          scale: 0.78,
                        }
                  }
                  animate={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : {
                          opacity: 1,
                          x: 0,
                          y: 0,
                          rotateY: 0,
                          rotateZ: 0,
                          scale: 1,
                        }
                  }
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          x: isMobile || isTouchDevice ? 0 : -85,
                          y: isMobile || isTouchDevice ? -17 : 18,
                          rotateY: -152,
                          scale: 0.82,
                        }
                  }
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.24 }
                      : { duration: isMobile ? 0.72 : 0.88, ease: [0.16, 1, 0.3, 1] }
                  }
                  style={{
                    transformStyle: 'preserve-3d',
                  }}
                  className="relative flex w-full"
                >
                  {/* Back face visible during first half of 3D flip */}
                  {!prefersReducedMotion && (
                    <div
                      aria-hidden="true"
                      style={{
                        backfaceVisibility: 'hidden',
                        transform: 'rotateY(180deg)',
                      }}
                      className="pointer-events-none absolute inset-0 rounded-[16px]"
                    >
                      <PlayingCardBack
                        patternId={`flip-back-${latticeBaseId}-${drawnCard.id}`}
                      />
                    </div>
                  )}

                  {/* Front Playing-Card Detail Face */}
                  <div
                    style={{
                      backfaceVisibility: 'hidden',
                      boxShadow: '0 22px 42px -26px var(--shelf-shadow)',
                    }}
                    className="sheen-surface luxury-panel relative flex w-full flex-col justify-between overflow-hidden rounded-[16px] border border-[var(--hairline-strong)] p-7 sm:p-9 md:p-10"
                  >
                    {/* Printed Playing-Card Inner Border Inset 10px */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-[10px] rounded-[8px] border border-[var(--hairline)]"
                    />

                    {/* Top Row: Top-left Card Index Pip + Counter */}
                    <div className="relative z-10 flex items-start justify-between gap-4">
                      <CardCornerPip index={drawnCard.index} />
                      <span className="font-mono-tech text-xs text-[var(--text-secondary)]">
                        {String(drawnPosition).padStart(2, '0')} /{' '}
                        {String(PROJECTS.length).padStart(2, '0')}
                      </span>
                    </div>

                    {/* Center Editorial Content */}
                    <div className="relative z-10 my-5 space-y-5 px-0.5 sm:my-6 sm:space-y-6 sm:px-3">
                      <div className="space-y-2.5">
                        <h3
                          ref={detailHeadingRef}
                          tabIndex={-1}
                          className="font-editorial text-[clamp(1.85rem,5.4vw,3.1rem)] leading-[1.06] font-light tracking-[-0.02em] text-[var(--text-primary)] focus:outline-none"
                        >
                          {drawnCard.title}
                        </h3>
                        {drawnCard.descriptor && (
                          <p className="max-w-[54ch] text-base leading-relaxed text-[var(--text-secondary)]">
                            {drawnCard.descriptor}
                          </p>
                        )}
                      </div>

                      {/* Problem / Solution / Impact Rows (min 16px body text) */}
                      <dl className="divide-y divide-[var(--hairline-subtle)] border-t border-b border-[var(--hairline-subtle)] text-base">
                        {drawnCard.problem && (
                          <div className="grid grid-cols-1 gap-1.5 py-3.5 sm:grid-cols-12 sm:gap-4">
                            <dt className="font-mono-tech text-[11px] font-medium text-[var(--accent)] sm:col-span-3 sm:pt-0.5">
                              Problem
                            </dt>
                            <dd className="leading-[1.6] text-[var(--text-primary)] sm:col-span-9">
                              {drawnCard.problem}
                            </dd>
                          </div>
                        )}

                        {drawnCard.solution && (
                          <div className="grid grid-cols-1 gap-1.5 py-3.5 sm:grid-cols-12 sm:gap-4">
                            <dt className="font-mono-tech text-[11px] font-medium text-[var(--accent)] sm:col-span-3 sm:pt-0.5">
                              Solution
                            </dt>
                            <dd className="leading-[1.6] text-[var(--text-primary)] sm:col-span-9">
                              {drawnCard.solution}
                            </dd>
                          </div>
                        )}

                        {drawnCard.impact && (
                          <div className="grid grid-cols-1 gap-1.5 py-3.5 sm:grid-cols-12 sm:gap-4">
                            <dt className="font-mono-tech text-[11px] font-medium text-[var(--accent)] sm:col-span-3 sm:pt-0.5">
                              Impact
                            </dt>
                            <dd className="leading-[1.6] font-medium text-[var(--accent-strong)] sm:col-span-9">
                              {drawnCard.impact}
                            </dd>
                          </div>
                        )}
                      </dl>

                      {/* Hairline Tech Chips */}
                      {drawnCard.tech.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          {drawnCard.tech.map((item) => (
                            <span
                              key={item}
                              className="border border-[var(--hairline)] bg-[var(--bg-surface-muted)] px-2.5 py-1 text-[11px] tracking-[0.02em] text-[var(--text-primary)]"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Links Row — strictly hidden when links[] is empty */}
                      {drawnCard.links.length > 0 && (
                        <div className="flex flex-wrap items-center gap-5 pt-1">
                          {drawnCard.links.map((link) => (
                            <a
                              key={link.url}
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="editorial-link inline-flex items-center gap-1.5 text-sm text-[var(--text-primary)] transition-colors hover:text-[var(--accent-strong)]"
                            >
                              <span>{link.label}</span>
                              <ArrowUpRight
                                className="h-3.5 w-3.5 text-[var(--accent)]"
                                aria-hidden="true"
                              />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Bottom Controls (48px min touch targets) + Rotated Bottom-Right Pip */}
                    <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 pt-2">
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={drawNextCard}
                          className="sheen-surface inline-flex min-h-[48px] items-center gap-2 border border-[var(--hairline-strong)] bg-[var(--btn-primary-bg)] px-5 py-2.5 text-sm font-medium tracking-[0.02em] text-[var(--btn-primary-text)] transition-colors hover:bg-[var(--btn-primary-bg-hover)] whitespace-nowrap shrink-0 sm:text-xs"
                        >
                          <span>Draw next</span>
                        </button>

                        <button
                          type="button"
                          onClick={returnToDeck}
                          className="sheen-surface inline-flex min-h-[48px] items-center gap-1.5 border border-[var(--hairline)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm text-[var(--text-primary)] transition-colors hover:text-[var(--accent-strong)] whitespace-nowrap shrink-0 sm:text-xs"
                        >
                          <RotateCcw className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                          <span>Back to deck</span>
                        </button>
                      </div>

                      <CardCornerPip index={drawnCard.index} rotated />
                    </div>
                  </div>
                </motion.article>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
