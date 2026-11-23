import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BOOK_SHELVES,
  CERTIFICATES,
  CERTIFICATION_COUNT,
  RECOGNITION_COUNT,
  type BookShelf,
  type CertificateItem,
  type CertificateShelf,
} from '../data/certificates';
import { RecognitionCabinet } from './RecognitionCabinet';
import { lockBodyScroll } from '../utils/scrollLock';

interface CertificatesSectionProps {
  isTouchDevice: boolean;
  isMobile: boolean;
  isTabVisible: boolean;
  prefersReducedMotion: boolean;
}

// Restrained muted accent band per issuer (high contrast on both ivory & obsidian spines)
function getIssuerAccent(issuer: string): string {
  const key = issuer.toLowerCase();
  if (key.includes('salesforce')) return '#3B74A8'; // desaturated Salesforce blue
  if (key.includes('ibm')) return '#5B6F84'; // architectural steel
  if (key.includes('claude')) return '#A96B4F'; // warm clay
  return '#B39356'; // antique champagne for others
}

function formatShelfLabel(shelf: CertificateShelf): string {
  return shelf === 'recognition' ? 'Recognition' : shelf;
}

// Natural, curated archival monograph proportions per shelf position
const SPINE_DIMENSIONS = [
  { height: 288, width: 72 },
  { height: 270, width: 66 },
  { height: 296, width: 76 },
  { height: 264, width: 68 },
  { height: 280, width: 64 },
  { height: 274, width: 74 },
];

const SHELF_META: Record<
  BookShelf,
  { index: string; subtitle: string }
> = {
  Salesforce: {
    index: '01',
    subtitle: 'Platform development, Agentforce, JavaScript, and cloud architecture.',
  },
  'AI and Data': {
    index: '02',
    subtitle: 'Foundation models, applied AI engineering, and data science.',
  },
};

function getSpineStyle(index: number) {
  return SPINE_DIMENSIONS[index % SPINE_DIMENSIONS.length];
}

interface CertificateLightboxProps {
  certificates: CertificateItem[];
  activeIndex: number;
  prefersReducedMotion: boolean;
  onSelectIndex: (nextIndex: number) => void;
  onClose: () => void;
}

function CertificateLightbox({
  certificates,
  activeIndex,
  prefersReducedMotion,
  onSelectIndex,
  onClose,
}: CertificateLightboxProps) {
  const cert = certificates[activeIndex];
  const dialogRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [dragOffsetY, setDragOffsetY] = useState(0);

  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef<number>(1);
  const lastTapRef = useRef<number>(0);

  useEffect(() => {
    setImageLoaded(false);
    setImageError(false);
    setZoomScale(1);
    setDragOffsetY(0);
  }, [cert.id]);

  // Opening choreography + iOS-safe body scroll lock restoring exact scroll position on close
  useEffect(() => {
    const releaseLock = lockBodyScroll();
    closeBtnRef.current?.focus();

    if (cardRef.current) {
      if (prefersReducedMotion) {
        gsap.fromTo(
          cardRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.25, ease: 'power1.out' }
        );
      } else {
        gsap.fromTo(
          cardRef.current,
          {
            opacity: 0,
            y: 28,
            scale: 0.94,
            rotateY: -14,
            transformPerspective: 1200,
          },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            rotateY: 0,
            duration: 0.78,
            ease: 'expo.out',
          }
        );
      }
    }

    return () => {
      releaseLock();
    };
  }, [prefersReducedMotion]);

  const handleAnimatedClose = useCallback(() => {
    if (prefersReducedMotion || !cardRef.current) {
      onClose();
      return;
    }

    gsap.to(cardRef.current, {
      opacity: 0,
      y: 26,
      scale: 0.95,
      rotateY: 12,
      duration: 0.36,
      ease: 'power3.in',
      onComplete: onClose,
    });
  }, [onClose, prefersReducedMotion]);

  const goPrev = useCallback(() => {
    onSelectIndex(
      (activeIndex - 1 + certificates.length) % certificates.length
    );
  }, [activeIndex, certificates.length, onSelectIndex]);

  const goNext = useCallback(() => {
    onSelectIndex((activeIndex + 1) % certificates.length);
  }, [activeIndex, certificates.length, onSelectIndex]);

  // Keyboard navigation + focus trap inside dialog
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleAnimatedClose();
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, handleAnimatedClose]);

  const accent = getIssuerAccent(cert.issuer);
  const hasImage = Boolean(cert.image) && !imageError;

  const toggleZoom = () => {
    setZoomScale((prev) => (prev > 1.05 ? 1 : 1.85));
  };

  // Touch swipe left/right between certificates, swipe down to close, pinch-to-zoom, and double-tap zoom
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistRef.current = Math.hypot(dx, dy);
      pinchStartScaleRef.current = zoomScale;
      touchStartRef.current = null;
      setDragOffsetY(0);
    } else if (e.touches.length === 1) {
      touchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        time: Date.now(),
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const nextScale = Math.max(
        1,
        Math.min(2.6, pinchStartScaleRef.current * (dist / pinchStartDistRef.current))
      );
      setZoomScale(nextScale);
      return;
    }

    // Track downward pull-to-dismiss when not zoomed
    if (e.touches.length === 1 && touchStartRef.current && zoomScale <= 1.05) {
      const dx = e.touches[0].clientX - touchStartRef.current.x;
      const dy = e.touches[0].clientY - touchStartRef.current.y;
      if (dy > 14 && dy > Math.abs(dx) * 1.3) {
        setDragOffsetY(Math.min(180, dy * 0.65));
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (pinchStartDistRef.current && e.touches.length < 2) {
      pinchStartDistRef.current = null;
      return;
    }
    if (!touchStartRef.current || e.changedTouches.length !== 1) {
      setDragOffsetY(0);
      return;
    }

    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    const elapsed = Date.now() - touchStartRef.current.time;
    touchStartRef.current = null;

    // Swipe down to close when unzoomed
    if (zoomScale <= 1.05 && dy > 78 && dy > Math.abs(dx) * 1.35) {
      setDragOffsetY(0);
      handleAnimatedClose();
      return;
    }
    setDragOffsetY(0);

    // Horizontal swipe to browse previous/next
    if (zoomScale <= 1.05 && Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx > 0) goPrev();
      else goNext();
      return;
    }

    // Double-tap on image stage to zoom in/out
    const target = e.target as HTMLElement | null;
    if (
      hasImage &&
      target?.closest('[data-lightbox-image-stage="true"]') &&
      Math.abs(dx) < 12 &&
      Math.abs(dy) < 12 &&
      elapsed < 260
    ) {
      const now = Date.now();
      if (now - lastTapRef.current < 300) {
        lastTapRef.current = 0;
        toggleZoom();
      } else {
        lastTapRef.current = now;
      }
    }
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="certificate-lightbox-title"
      onClick={handleAnimatedClose}
      className="fixed inset-0 z-[95] flex h-[100dvh] items-center justify-center bg-black/78 p-0 backdrop-blur-sm sm:p-6 md:p-10 dark:bg-[#07090C]/92"
    >
      <div
        ref={cardRef}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          transform: dragOffsetY > 0 ? `translate3d(0, ${dragOffsetY}px, 0)` : undefined,
          transition: dragOffsetY === 0 ? 'transform 220ms ease-out' : 'none',
          paddingTop: 'env(safe-area-inset-top, 0px)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          paddingLeft: 'env(safe-area-inset-left, 0px)',
          paddingRight: 'env(safe-area-inset-right, 0px)',
        }}
        className="luxury-panel relative flex h-[100dvh] w-full max-w-6xl flex-col overflow-hidden border-0 sm:h-auto sm:max-h-[90dvh] sm:border sm:border-[var(--hairline-strong)]"
      >
        {/* Top Bar with Safe-Area-Aware 48px Close & 44px Controls */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--hairline-subtle)] px-4 py-3 sm:px-7 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5 text-xs text-[var(--text-secondary)]">
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: accent }}
            />
            <span className="truncate">{formatShelfLabel(cert.shelf)}</span>
            <span aria-hidden="true" className="text-[var(--accent)]">
              ·
            </span>
            <span className="font-mono-tech shrink-0">
              {String(activeIndex + 1).padStart(2, '0')} /{' '}
              {String(certificates.length).padStart(2, '0')}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasImage && (
              <button
                type="button"
                onClick={toggleZoom}
                aria-label={zoomScale > 1.05 ? 'Zoom out certificate' : 'Zoom in certificate'}
                className="inline-flex h-11 w-11 items-center justify-center border border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-strong)]"
              >
                {zoomScale > 1.05 ? (
                  <ZoomOut className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ZoomIn className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous certificate"
              className="inline-flex h-11 w-11 items-center justify-center border border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-strong)]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next certificate"
              className="inline-flex h-11 w-11 items-center justify-center border border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-strong)]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={handleAnimatedClose}
              aria-label="Close certificate lightbox"
              className="inline-flex h-12 w-12 items-center justify-center border border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-strong)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Main Body: Large Certificate Stage + Details Panel (side-by-side on desktop & landscape phones) */}
        <div className="lightbox-body-grid grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
          {/* Certificate Visual Stage (8 cols) */}
          <div
            data-lightbox-image-stage="true"
            className="lightbox-stage-col relative flex min-h-[260px] items-center justify-center overflow-auto border-b border-[var(--hairline-subtle)] bg-[var(--bg-stage)] p-4 sm:min-h-[400px] sm:p-8 lg:col-span-8 lg:border-r lg:border-b-0"
          >
            {hasImage ? (
              <div
                onClick={toggleZoom}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleZoom();
                  }
                }}
                aria-label={
                  zoomScale > 1.05
                    ? 'Reset certificate zoom'
                    : 'Zoom into certificate image'
                }
                className={`relative flex max-h-[58dvh] w-full items-center justify-center overflow-hidden ${
                  zoomScale > 1.05 ? 'cursor-zoom-out' : 'cursor-zoom-in'
                }`}
              >
                {/* Loading skeleton */}
                {!imageLoaded && (
                  <div
                    aria-hidden="true"
                    className="h-[260px] w-full max-w-[600px] border border-[var(--hairline-subtle)] bg-[var(--bg-surface-muted)] sm:h-[340px]"
                  />
                )}
                <img
                  src={cert.image}
                  alt={`${cert.title} certificate issued by ${cert.issuer} to Samyak Kala`}
                  width={1200}
                  height={800}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onLoad={() => setImageLoaded(true)}
                  onError={() => setImageError(true)}
                  style={{
                    transform: `scale(${zoomScale})`,
                    transition: prefersReducedMotion
                      ? 'none'
                      : 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                  className={`max-h-[56dvh] w-full object-contain will-change-transform ${
                    imageLoaded ? 'opacity-100' : 'absolute opacity-0'
                  }`}
                />
              </div>
            ) : cert.display === 'cabinet' ? (
              /* Engraved Museum Plaque View when a cabinet recognition has no attached image */
              <div
                className="cabinet-velvet relative flex aspect-[16/10] w-full max-w-[580px] flex-col justify-between border p-7 sm:p-10"
                style={{
                  borderColor:
                    'color-mix(in srgb, var(--brass) 38%, transparent)',
                  boxShadow:
                    'inset 0 1px 0 rgba(200,181,138,0.18), 0 20px 36px -22px rgba(0,0,0,0.85)',
                }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[8px] border"
                  style={{
                    borderColor:
                      'color-mix(in srgb, var(--brass) 22%, transparent)',
                  }}
                />
                <div className="relative flex items-center justify-between text-xs">
                  <span
                    className="font-medium tracking-[0.14em] [font-variant:small-caps]"
                    style={{ color: 'var(--brass)' }}
                  >
                    {cert.issuer}
                  </span>
                  <span className="font-mono-tech text-[11px] text-[#B9BEC6]">
                    Recognition
                  </span>
                </div>

                <div className="relative space-y-3 py-6">
                  <p className="text-xs text-[#B9BEC6]">Presented to Samyak Kala</p>
                  <p className="font-editorial text-3xl leading-[1.1] font-light text-[#ECE8E1] sm:text-4xl">
                    {cert.title}
                  </p>
                  {cert.description && (
                    <p className="max-w-[44ch] pt-1 text-sm leading-relaxed text-[#D7DBE3]">
                      {cert.description}
                    </p>
                  )}
                </div>

                <div className="relative flex items-center justify-between border-t border-[rgba(200,181,138,0.18)] pt-4 text-[11px] text-[#B9BEC6]">
                  <span>Cabinet Plaque Record</span>
                  <span className="font-mono-tech text-[var(--brass)]">
                    {cert.id === 'kaggle-bronze-medal'
                      ? 'Rank 149 / 2,200+'
                      : 'Participation'}
                  </span>
                </div>
              </div>
            ) : (
              /* Clean Editorial Archival Folio Plate when no image scan is attached yet */
              <div className="luxury-panel relative flex aspect-[16/10] w-full max-w-[580px] flex-col justify-between border border-[var(--hairline)] p-7 sm:p-10">
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
                  style={{ backgroundColor: accent }}
                />
                <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span className="font-medium tracking-[0.06em] text-[var(--accent-strong)] [font-variant:small-caps]">
                    {cert.issuer}
                  </span>
                  <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                    {formatShelfLabel(cert.shelf)}
                  </span>
                </div>

                <div className="space-y-3 py-6">
                  <p className="text-xs text-[var(--text-secondary)]">Presented to Samyak Kala</p>
                  <p className="font-editorial text-3xl leading-[1.1] font-light text-[var(--text-primary)] sm:text-4xl">
                    {cert.title}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-[var(--hairline-subtle)] pt-4 text-[11px] text-[var(--text-muted)]">
                  <span>Archival Record</span>
                  <span>Certificate image not yet uploaded</span>
                </div>
              </div>
            )}
          </div>

          {/* Details Column (4 cols) */}
          <div className="lightbox-details-col flex flex-col justify-between gap-6 p-5 sm:gap-8 sm:p-8 lg:col-span-4">
            <div className="space-y-6">
              <div className="space-y-2.5">
                <p className="text-xs font-medium tracking-[0.06em] text-[var(--accent)] [font-variant:small-caps]">
                  {cert.issuer}
                </p>
                <h3
                  id="certificate-lightbox-title"
                  className="font-editorial text-3xl leading-[1.08] font-light text-[var(--text-primary)] sm:text-4xl"
                >
                  {cert.title}
                </h3>
              </div>

              {cert.description && (
                <p className="max-w-[38ch] text-[15px] leading-[1.65] text-[var(--text-secondary)]">
                  {cert.description}
                </p>
              )}

              <dl className="divide-y divide-[var(--hairline-subtle)] border-t border-b border-[var(--hairline-subtle)] text-sm">
                <div className="flex items-center justify-between py-3">
                  <dt className="text-xs text-[var(--text-muted)]">Issuer</dt>
                  <dd className="text-[var(--text-primary)]">{cert.issuer}</dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-xs text-[var(--text-muted)]">
                    {cert.display === 'cabinet' ? 'Collection' : 'Shelf'}
                  </dt>
                  <dd className="text-[var(--text-primary)]">
                    {formatShelfLabel(cert.shelf)}
                  </dd>
                </div>
                {cert.year && (
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-xs text-[var(--text-muted)]">Issued</dt>
                    <dd className="font-mono-tech text-xs font-medium text-[var(--accent-strong)]">
                      {cert.year}
                    </dd>
                  </div>
                )}
              </dl>

              {cert.verifyUrl && (
                <a
                  href={cert.verifyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sheen-surface inline-flex min-h-[44px] items-center gap-2 border border-[var(--hairline)] bg-[var(--bg-surface-muted)] px-5 py-2.5 text-sm text-[var(--text-primary)] transition-colors hover:text-[var(--accent-strong)]"
                >
                  <span>Verify credential</span>
                  <ArrowUpRight className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                </a>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--hairline-subtle)] pt-4 text-[11px] text-[var(--text-muted)]">
              <span>
                {hasImage
                  ? 'Double-tap or pinch to zoom · Swipe down to close'
                  : 'Swipe left/right to browse · Swipe down to close'}
              </span>
              <span className="font-mono-tech hidden sm:inline">ESC</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CertificatesSection({
  isTouchDevice,
  isMobile,
  isTabVisible,
  prefersReducedMotion,
}: CertificatesSectionProps) {
  const [titleHovered, setTitleHovered] = useState(false);
  const [hoveredGlobalIndex, setHoveredGlobalIndex] = useState<number | null>(
    null
  );
  const [focusedGlobalIndex, setFocusedGlobalIndex] = useState<number>(0);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [dismissedSwipeHints, setDismissedSwipeHints] = useState<
    Record<string, boolean>
  >({});

  const bookRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const shelfSpotlightRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Group bookshelf items (display === 'book') and cabinet items (display === 'cabinet')
  // while keeping global indices aligned for the shared lightbox and unified keyboard grid
  const { bookShelfGroups, cabinetItems, keyboardRows } = useMemo(() => {
    const shelves: {
      shelf: BookShelf;
      items: { cert: CertificateItem; globalIndex: number }[];
    }[] = BOOK_SHELVES.map((shelf) => ({ shelf, items: [] }));

    const cabinet: { cert: CertificateItem; globalIndex: number }[] = [];

    CERTIFICATES.forEach((cert, globalIndex) => {
      if (cert.display === 'cabinet') {
        cabinet.push({ cert, globalIndex });
      } else {
        const target = shelves.find((g) => g.shelf === cert.shelf);
        if (target) target.items.push({ cert, globalIndex });
      }
    });

    const rows = [
      ...shelves.map((s) => s.items),
      ...(cabinet.length > 0 ? [cabinet] : []),
    ];

    return {
      bookShelfGroups: shelves,
      cabinetItems: cabinet,
      keyboardRows: rows,
    };
  }, []);

  const registerItemRef = useCallback(
    (globalIndex: number, el: HTMLButtonElement | null) => {
      bookRefs.current[globalIndex] = el;
    },
    []
  );

  const handleShelfPointerMove = (
    shelfIdx: number,
    e: React.MouseEvent<HTMLDivElement>
  ) => {
    if (isTouchDevice || prefersReducedMotion) return;
    const spot = shelfSpotlightRefs.current[shelfIdx];
    if (!spot) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    spot.style.setProperty('--spot-x', `${x.toFixed(0)}px`);
    spot.style.setProperty('--spot-y', `${y.toFixed(0)}px`);
    spot.style.opacity = '1';
  };

  const handleShelfPointerLeave = (shelfIdx: number) => {
    const spot = shelfSpotlightRefs.current[shelfIdx];
    if (spot) spot.style.opacity = '0';
    setHoveredGlobalIndex(null);
  };

  // Unified roving tabindex arrow key navigation across bookshelves and the recognition cabinet
  const handleBookKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    rowIdx: number,
    itemIdx: number
  ) => {
    const currentRow = keyboardRows[rowIdx];
    if (!currentRow || currentRow.length === 0) return;

    let nextRowIdx = rowIdx;
    let nextItemIdx = itemIdx;

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextItemIdx = (itemIdx + 1) % currentRow.length;
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      nextItemIdx = (itemIdx - 1 + currentRow.length) % currentRow.length;
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      nextRowIdx = (rowIdx + 1) % keyboardRows.length;
      nextItemIdx = Math.min(itemIdx, keyboardRows[nextRowIdx].length - 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      nextRowIdx = (rowIdx - 1 + keyboardRows.length) % keyboardRows.length;
      nextItemIdx = Math.min(itemIdx, keyboardRows[nextRowIdx].length - 1);
    } else {
      return;
    }

    const nextGlobal = keyboardRows[nextRowIdx][nextItemIdx]?.globalIndex;
    if (typeof nextGlobal === 'number') {
      setFocusedGlobalIndex(nextGlobal);
      bookRefs.current[nextGlobal]?.focus();
    }
  };

  return (
    <section
      id="certificates"
      aria-labelledby="certificates-heading"
      className="landscape-compact-section relative border-t border-[var(--hairline-subtle)] py-18 sm:py-24 md:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-6 md:px-12 lg:px-16">
        {/* Section Title Area with quiet hover count reveal */}
        <div
          onMouseEnter={() => setTitleHovered(true)}
          onMouseLeave={() => setTitleHovered(false)}
          className="grid grid-cols-1 gap-6 pb-20 lg:grid-cols-12 lg:items-end lg:gap-12"
        >
          <div className="lg:col-span-3">
            <h2
              id="certificates-heading"
              data-chapter-detail
              className="text-[13px] font-medium tracking-[0.04em] text-[var(--accent)]"
            >
              <span className="font-mono-tech mr-2 text-xs text-[var(--accent)]">
                06
              </span>
              Certificates
            </h2>
            <p
              data-chapter-detail
              className="mt-3 font-mono-tech text-xs text-[var(--text-muted)]"
            >
              {CERTIFICATION_COUNT} certificates · {RECOGNITION_COUNT} recognitions
            </p>
          </div>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end lg:col-span-9">
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline gap-5">
                <p
                  data-chapter-heading
                  data-parallax-heading
                  className="font-editorial text-[clamp(2.8rem,5.2vw,4.5rem)] leading-[0.98] font-light tracking-[-0.025em] text-[var(--text-primary)]"
                >
                  Certificates<span className="italic text-[var(--accent-strong)]">.</span>
                </p>
                <span
                  className={`font-mono-tech text-xs font-medium text-[var(--accent-strong)] transition-opacity duration-500 ${
                    titleHovered || isTouchDevice ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  {CERTIFICATION_COUNT} archived volumes
                </span>
              </div>
              <p
                data-chapter-support
                className="max-w-[46ch] text-[15px] leading-relaxed text-[var(--text-secondary)]"
              >
                A shelf of what I have learned and earned.
              </p>
            </div>

            <p
              data-chapter-detail
              className="text-xs font-medium text-[var(--text-secondary)]"
            >
              Select any spine or display bay to inspect.
            </p>
          </div>
        </div>

        {/* Two Pronounced Architectural Library Book Shelves (Salesforce & AI and Data) */}
        <div className="space-y-20 md:space-y-24">
          {bookShelfGroups.map((group, shelfIdx) => {
            const shelfMeta = SHELF_META[group.shelf];
            const activeOnShelf = group.items.find(
              (entry) => entry.globalIndex === hoveredGlobalIndex
            )?.cert;

            return (
              <div
                key={group.shelf}
                data-chapter-content
                onMouseMove={(e) => handleShelfPointerMove(shelfIdx, e)}
                onMouseLeave={() => handleShelfPointerLeave(shelfIdx)}
                className="relative"
              >
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-12">
                  {/* Shelf Label & Active Volume Readout Rail (3 cols) */}
                  <div className="flex flex-col justify-between gap-6 lg:col-span-3 lg:py-2">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2.5 text-xs text-[var(--text-muted)]">
                        <span className="font-mono-tech font-medium text-[var(--accent-strong)]">
                          Shelf {shelfMeta.index}
                        </span>
                        <span aria-hidden="true" className="text-[var(--accent)]">
                          ·
                        </span>
                        <span className="font-mono-tech">
                          {String(group.items.length).padStart(2, '0')} volumes
                        </span>
                      </div>

                      <h3 className="font-editorial text-[30px] leading-[1.06] font-light text-[var(--text-primary)] md:text-[34px]">
                        {group.shelf}
                      </h3>

                      <p className="max-w-[28ch] text-sm leading-[1.6] text-[var(--text-secondary)]">
                        {shelfMeta.subtitle}
                      </p>
                    </div>

                    {/* Quiet Live Spine Preview Readout (Desktop) */}
                    <div className="hidden min-h-[76px] flex-col justify-end border-t border-[var(--hairline-subtle)] pt-4 lg:flex">
                      {activeOnShelf ? (
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-[11px] font-medium text-[var(--accent-strong)]">
                            <span>{activeOnShelf.issuer}</span>
                            {activeOnShelf.year && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tech">
                                  {activeOnShelf.year}
                                </span>
                              </>
                            )}
                          </div>
                          <p className="font-editorial text-lg leading-snug font-medium text-[var(--text-primary)]">
                            {activeOnShelf.title}
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                          Hover or focus a spine to inspect title details, or click to view the certificate plate.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Recessed Library Alcove + Standing Volumes + Pronounced Satin-Metal Shelf Plank (9 cols) */}
                  <div className="lg:col-span-9">
                    <div className="shelf-alcove relative overflow-hidden border-x border-t border-[var(--hairline)] px-4 pt-10 pb-0 sm:px-8 sm:pt-12">
                      {/* Ambient overhead gallery spotlight following cursor (desktop only) */}
                      {!isTouchDevice && !prefersReducedMotion && (
                        <div
                          ref={(el) => {
                            shelfSpotlightRefs.current[shelfIdx] = el;
                          }}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500"
                          style={{
                            background:
                              'radial-gradient(320px circle at var(--spot-x, 50%) var(--spot-y, 50%), var(--accent-soft), transparent 72%)',
                          }}
                        />
                      )}

                      {/* Subtle recessed architectural back-wall rule + mobile swipe hint */}
                      <div
                        data-parallax-hairline
                        className="pointer-events-none absolute inset-x-4 top-4 flex items-center justify-between text-[10px] tracking-[0.14em] text-[var(--text-muted)] uppercase sm:inset-x-8"
                      >
                        <span className="font-mono-tech">
                          Archive {shelfMeta.index}
                        </span>
                        {!dismissedSwipeHints[group.shelf] ? (
                          <span className="font-mono-tech text-[var(--accent-strong)] md:hidden">
                            Swipe →
                          </span>
                        ) : null}
                        <span className="font-mono-tech hidden md:inline">
                          {group.shelf}
                        </span>
                      </div>

                      {/* Mobile edge fade masks indicating horizontal shelf scroll */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 left-0 top-10 z-20 w-5 bg-gradient-to-r from-[var(--bg-stage)]/80 to-transparent md:hidden"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 right-0 top-10 z-20 w-7 bg-gradient-to-l from-[var(--bg-stage)]/90 to-transparent md:hidden"
                      />

                      {/* Standing Book Spines Row (horizontal scroll-snap on mobile, ~20% smaller spines) */}
                      <div
                        role="list"
                        aria-label={`${group.shelf} certificates shelf`}
                        onScroll={() => {
                          if (!dismissedSwipeHints[group.shelf]) {
                            setDismissedSwipeHints((prev) => ({
                              ...prev,
                              [group.shelf]: true,
                            }));
                          }
                        }}
                        onTouchStart={() => {
                          if (!dismissedSwipeHints[group.shelf]) {
                            setDismissedSwipeHints((prev) => ({
                              ...prev,
                              [group.shelf]: true,
                            }));
                          }
                        }}
                        className="shelf-scroll-row relative z-10 flex items-end gap-2.5 overflow-x-auto px-1 pt-6 pb-0 [perspective:1100px] snap-x snap-mandatory sm:gap-4 sm:px-2 md:overflow-visible"
                      >
                        {group.items.map(({ cert, globalIndex }, itemIdx) => {
                          const dims = getSpineStyle(itemIdx + shelfIdx * 2);
                          const mobileHeight = Math.round(dims.height * 0.8);
                          const mobileWidth = Math.max(54, Math.round(dims.width * 0.82));
                          const accent = getIssuerAccent(cert.issuer);
                          const isActiveBook =
                            hoveredGlobalIndex === globalIndex;

                          const prevGlobal =
                            itemIdx > 0
                              ? group.items[itemIdx - 1].globalIndex
                              : -999;
                          const nextGlobal =
                            itemIdx < group.items.length - 1
                              ? group.items[itemIdx + 1].globalIndex
                              : -999;

                          let neighborShiftX = 0;
                          if (
                            !prefersReducedMotion &&
                            !isTouchDevice &&
                            hoveredGlobalIndex !== null
                          ) {
                            if (hoveredGlobalIndex === prevGlobal) {
                              neighborShiftX = 2.5;
                            } else if (hoveredGlobalIndex === nextGlobal) {
                              neighborShiftX = -2.5;
                            }
                          }

                          const transformStyle =
                            prefersReducedMotion || isTouchDevice
                              ? undefined
                              : isActiveBook
                                ? 'translate3d(0px, -10px, 28px) rotateY(-10deg) rotateX(1.5deg)'
                                : neighborShiftX !== 0
                                  ? `translate3d(${neighborShiftX}px, 0px, 0px)`
                                  : 'translate3d(0px, 0px, 0px)';

                          const spineCssVars = {
                            '--spine-h-mobile': `${mobileHeight}px`,
                            '--spine-w-mobile': `${mobileWidth}px`,
                            '--spine-h-desktop': `${dims.height}px`,
                            '--spine-w-desktop': `${dims.width}px`,
                            transform: transformStyle,
                            transformStyle: 'preserve-3d',
                          } as React.CSSProperties;

                          return (
                            <div
                              key={cert.id}
                              role="listitem"
                              className="shrink-0 snap-start"
                            >
                              <button
                                ref={(el) => {
                                  bookRefs.current[globalIndex] = el;
                                }}
                                type="button"
                                tabIndex={
                                  focusedGlobalIndex === globalIndex ? 0 : -1
                                }
                                aria-label={`Open certificate: ${cert.issuer} ${cert.title}`}
                                onMouseEnter={() => {
                                  if (!isTouchDevice) {
                                    setHoveredGlobalIndex(globalIndex);
                                  }
                                }}
                                onMouseLeave={() => setHoveredGlobalIndex(null)}
                                onFocus={() => {
                                  setFocusedGlobalIndex(globalIndex);
                                  if (!isTouchDevice) {
                                    setHoveredGlobalIndex(globalIndex);
                                  }
                                }}
                                onBlur={() => setHoveredGlobalIndex(null)}
                                onKeyDown={(e) =>
                                  handleBookKeyDown(e, shelfIdx, itemIdx)
                                }
                                onClick={() => setOpenIndex(globalIndex)}
                                style={spineCssVars}
                                className="book-spine sheen-surface group relative flex flex-col items-center justify-between border border-b-0 px-1.5 py-3 text-left transition-[transform,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform focus-visible:z-20 hover:z-20 md:px-2 md:py-3.5"
                              >
                                {/* Top Bookbinding Headband + Catalog Number + Embossed Foil Rule */}
                                <span className="flex w-full flex-col items-center gap-1.5 shrink-0 md:gap-2">
                                  <span
                                    aria-hidden="true"
                                    className="h-[4px] w-full"
                                    style={{ backgroundColor: accent }}
                                  />
                                  <span className="font-mono-tech text-[10px] font-medium tracking-[0.06em] text-[var(--text-muted)] transition-colors group-hover:text-[var(--accent-strong)]">
                                    {String(globalIndex + 1).padStart(2, '0')}
                                  </span>
                                  <span
                                    aria-hidden="true"
                                    className="h-[1px] w-6 bg-[var(--hairline-strong)] md:w-7"
                                  />
                                </span>

                                {/* High-Contrast Vertical Serif Title on Spine */}
                                <span
                                  className="font-editorial my-auto line-clamp-2 overflow-hidden px-0.5 text-[15px] leading-[1.15] font-semibold tracking-[0.012em] text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-strong)] md:text-[17px]"
                                  style={{
                                    writingMode: 'vertical-rl',
                                    transform: 'rotate(180deg)',
                                    maxHeight: `${(isMobile ? mobileHeight : dims.height) - 96}px`,
                                  }}
                                >
                                  {cert.title}
                                </span>

                                {/* Bottom Embossed Rule + Issuer in Small Caps */}
                                <span className="flex w-full flex-col items-center gap-1.5 shrink-0 md:gap-2">
                                  <span
                                    aria-hidden="true"
                                    className="h-[1.5px] w-4 md:w-5"
                                    style={{ backgroundColor: accent }}
                                  />
                                  <span className="max-w-full truncate text-[9.5px] font-semibold tracking-[0.09em] text-[var(--text-secondary)] [font-variant:small-caps] md:text-[10px]">
                                    {cert.issuer === 'Guinness World Records'
                                      ? 'GWR'
                                      : cert.issuer}
                                  </span>
                                </span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Pronounced Multi-Layered Satin-Metal Shelf Plank + Recessed Support Brackets */}
                    <div aria-hidden="true" className="relative -mx-1 sm:-mx-2">
                      {/* Specular Top Ledge Bevel Catching Gallery Light */}
                      <div
                        className="h-[2px] w-full"
                        style={{
                          background:
                            'linear-gradient(90deg, var(--hairline) 0%, var(--shelf-ledge-bevel) 38%, var(--shelf-ledge-bevel) 62%, var(--hairline) 100%)',
                        }}
                      />

                      {/* Dimensional Metallic Shelf Front Fascia */}
                      <div
                        className="relative h-4 w-full border-x border-b"
                        style={{
                          borderColor: 'var(--shelf-plank-lip)',
                          background:
                            'linear-gradient(180deg, var(--shelf-plank-top) 0%, var(--shelf-plank-mid) 58%, var(--shelf-plank-bottom) 100%)',
                        }}
                      >
                        {/* Subtle center satin sheen across shelf face */}
                        <div
                          className="h-full w-full"
                          style={{
                            background:
                              'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.08) 46%, transparent 100%)',
                          }}
                        />
                      </div>

                      {/* Architectural Under-Shelf Support Brackets & Grounded Cast Shadow */}
                      <div className="relative h-7 w-full">
                        <div
                          className="absolute inset-x-1 top-0 h-7"
                          style={{
                            background:
                              'linear-gradient(180deg, var(--shelf-shadow) 0%, var(--shelf-shadow-soft) 45%, transparent 100%)',
                          }}
                        />
                        <span
                          className="absolute left-7 top-0 h-3 w-2.5 border-x border-b border-[var(--shelf-plank-lip)] sm:left-10"
                          style={{ backgroundColor: 'var(--shelf-bracket-bg)' }}
                        />
                        <span
                          className="absolute right-7 top-0 h-3 w-2.5 border-x border-b border-[var(--shelf-plank-lip)] sm:right-10"
                          style={{ backgroundColor: 'var(--shelf-bracket-bg)' }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Museum Awards Cabinet ("The Cabinet") for Recognition items */}
        <div data-chapter-content>
          <RecognitionCabinet
            items={cabinetItems}
            cabinetRowIndex={bookShelfGroups.length}
            focusedGlobalIndex={focusedGlobalIndex}
            isTouchDevice={isTouchDevice}
            isMobile={isMobile}
            isTabVisible={isTabVisible}
            prefersReducedMotion={prefersReducedMotion}
            registerItemRef={registerItemRef}
            onFocusItem={setFocusedGlobalIndex}
            onKeyDownItem={handleBookKeyDown}
            onOpenItem={setOpenIndex}
          />
        </div>
      </div>

      {/* Lightbox Modal rendered via portal to stay above all ChapterShell stacking contexts */}
      {openIndex !== null &&
        typeof document !== 'undefined' &&
        createPortal(
          <CertificateLightbox
            certificates={CERTIFICATES}
            activeIndex={openIndex}
            prefersReducedMotion={prefersReducedMotion}
            onSelectIndex={setOpenIndex}
            onClose={() => {
              const returnTo = openIndex;
              setOpenIndex(null);
              window.setTimeout(() => {
                bookRefs.current[returnTo]?.focus();
              }, 40);
            }}
          />,
          document.body
        )}
    </section>
  );
}
