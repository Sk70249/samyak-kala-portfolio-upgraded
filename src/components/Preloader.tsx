import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { PROFILE } from '../data/portfolio';
import { lockBodyScroll } from '../utils/scrollLock';

const STORAGE_KEY = 'sk_editorial_preloader_seen';

interface PreloaderProps {
  isMobile: boolean;
  prefersReducedMotion: boolean;
  onComplete: () => void;
}

export function Preloader({
  isMobile,
  prefersReducedMotion,
  onComplete,
}: PreloaderProps) {
  const [shouldRender, setShouldRender] = useState<boolean>(() => {
    if (prefersReducedMotion) return false;
    try {
      return sessionStorage.getItem(STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });

  const overlayRef = useRef<HTMLDivElement>(null);
  const monogramRef = useRef<HTMLDivElement>(null);
  const hairlineRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    if (!shouldRender) {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete();
      }
      return;
    }

    const overlay = overlayRef.current;
    const monogram = monogramRef.current;
    const hairline = hairlineRef.current;
    const caption = captionRef.current;
    if (!overlay || !monogram || !hairline || !caption) return;

    const releaseScrollLock = lockBodyScroll();
    let unlocked = false;
    const safeUnlock = () => {
      if (!unlocked) {
        unlocked = true;
        releaseScrollLock();
      }
    };

    // Short ~1.15s sequence on mobile vs ~1.7s on desktop; never blocks scroll after ending
    const speed = isMobile ? 0.64 : 1;
    const yShift = isMobile ? 7 : 12;

    const tl = gsap.timeline({
      onComplete: () => {
        safeUnlock();
        try {
          sessionStorage.setItem(STORAGE_KEY, '1');
        } catch {
          // Ignore storage restrictions in private browsing
        }
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete();
        }
        setShouldRender(false);
      },
    });

    tl.fromTo(
      monogram,
      { opacity: 0, y: yShift },
      { opacity: 1, y: 0, duration: 0.36 * speed, ease: 'power3.out' }
    )
      .fromTo(
        caption,
        { opacity: 0 },
        { opacity: 1, duration: 0.28 * speed, ease: 'power2.out' },
        `-=${0.22 * speed}`
      )
      .fromTo(
        hairline,
        { scaleX: 0 },
        { scaleX: 1, duration: 0.72 * speed, ease: 'power2.inOut' },
        `-=${0.14 * speed}`
      )
      .to([monogram, caption], {
        opacity: 0,
        y: -yShift,
        duration: 0.26 * speed,
        ease: 'power2.in',
      })
      .to(
        overlay,
        {
          clipPath: 'inset(0% 0% 100% 0%)',
          duration: 0.46 * speed,
          ease: 'power4.inOut',
        },
        `-=${0.08 * speed}`
      );

    return () => {
      tl.kill();
      safeUnlock();
    };
  }, [shouldRender, isMobile, onComplete]);

  if (!shouldRender) return null;

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      className="fixed inset-0 z-[80] flex h-[100dvh] flex-col items-center justify-center bg-[var(--bg-canvas-deep)] px-6"
    >
      <div className="flex w-full max-w-[260px] flex-col items-center gap-6">
        <div
          ref={monogramRef}
          className="font-editorial text-6xl font-light italic tracking-[-0.03em] text-[var(--text-primary)]"
        >
          {PROFILE.monogram}
        </div>
        <div className="h-[1px] w-full overflow-hidden bg-[var(--hairline-subtle)]">
          <div
            ref={hairlineRef}
            className="h-full w-full origin-left bg-gradient-to-r from-[var(--accent)] via-[var(--accent-strong)] to-[var(--accent)]"
          />
        </div>
        <p
          ref={captionRef}
          className="font-mono-tech text-[11px] tracking-[0.22em] text-[var(--accent-strong)] uppercase"
        >
          {PROFILE.name}
        </p>
      </div>
    </div>
  );
}
