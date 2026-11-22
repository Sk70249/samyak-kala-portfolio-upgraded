import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { PROFILE } from '../data/portfolio';

const STORAGE_KEY = 'sk_editorial_preloader_seen';

interface PreloaderProps {
  prefersReducedMotion: boolean;
  onComplete: () => void;
}

export function Preloader({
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

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const tl = gsap.timeline({
      onComplete: () => {
        document.body.style.overflow = prevOverflow;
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
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.36, ease: 'power3.out' }
    )
      .fromTo(
        caption,
        { opacity: 0 },
        { opacity: 1, duration: 0.28, ease: 'power2.out' },
        '-=0.22'
      )
      .fromTo(
        hairline,
        { scaleX: 0 },
        { scaleX: 1, duration: 0.78, ease: 'power2.inOut' },
        '-=0.14'
      )
      .to([monogram, caption], {
        opacity: 0,
        y: -10,
        duration: 0.28,
        ease: 'power2.in',
      })
      .to(
        overlay,
        {
          clipPath: 'inset(0% 0% 100% 0%)',
          duration: 0.52,
          ease: 'power4.inOut',
        },
        '-=0.1'
      );

    return () => {
      tl.kill();
      document.body.style.overflow = prevOverflow;
    };
  }, [shouldRender, onComplete]);

  if (!shouldRender) return null;

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[var(--bg-canvas-deep)] px-6"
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
