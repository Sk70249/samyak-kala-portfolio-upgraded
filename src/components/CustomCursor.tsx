import { useEffect, useRef } from 'react';

interface CustomCursorProps {
  enabled: boolean;
}

export function CustomCursor({ enabled }: CustomCursorProps) {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!enabled) return;

    const dot = dotRef.current;
    const ring = ringRef.current;
    const labelEl = labelRef.current;
    if (!dot || !ring || !labelEl) return;

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let isVisible = false;
    let isExpanded = false;
    let currentLabel = '';
    let rafId = 0;

    const interactiveSelector =
      'a, button, [role="button"], [data-cursor="expand"]';

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (!isVisible) {
        isVisible = true;
        ringX = mouseX;
        ringY = mouseY;
        dot.style.opacity = '1';
        ring.style.opacity = '1';
      }

      const target = e.target as HTMLElement | null;
      const labelHolder = target?.closest<HTMLElement>('[data-cursor-label]');
      const nextLabel = labelHolder?.dataset.cursorLabel ?? '';
      const expanded = Boolean(
        nextLabel || target?.closest(interactiveSelector)
      );

      if (expanded !== isExpanded) {
        isExpanded = expanded;
        ring.dataset.expanded = expanded ? 'true' : 'false';
        dot.dataset.expanded = expanded ? 'true' : 'false';
      }

      if (nextLabel !== currentLabel) {
        currentLabel = nextLabel;
        labelEl.textContent = nextLabel;
        ring.dataset.labeled = nextLabel ? 'true' : 'false';
        dot.dataset.labeled = nextLabel ? 'true' : 'false';
      }
    };

    const onPointerLeave = () => {
      isVisible = false;
      dot.style.opacity = '0';
      ring.style.opacity = '0';
    };

    const animate = () => {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;

      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      rafId = requestAnimationFrame(animate);
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId) {
        rafId = requestAnimationFrame(animate);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);
    rafId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <div
        ref={dotRef}
        aria-hidden="true"
        className="custom-cursor-layer pointer-events-none fixed left-0 top-0 z-[70] -ml-1 -mt-1 h-2 w-2 rounded-full bg-[var(--accent)] opacity-0 transition-[opacity,background-color] duration-200 will-change-transform data-[expanded=true]:bg-[var(--text-primary)] data-[labeled=true]:opacity-0"
      />
      <div
        ref={ringRef}
        aria-hidden="true"
        className="custom-cursor-layer pointer-events-none fixed left-0 top-0 z-[70] -ml-3.5 -mt-3.5 flex h-7 w-7 items-center justify-center rounded-full border border-[var(--accent)]/60 opacity-0 transition-[width,height,margin,border-color,opacity,background-color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform data-[expanded=true]:-ml-5 data-[expanded=true]:-mt-5 data-[expanded=true]:h-10 data-[expanded=true]:w-10 data-[expanded=true]:border-[var(--accent)] data-[expanded=true]:bg-[var(--accent-soft)] data-[labeled=true]:-ml-7 data-[labeled=true]:-mt-7 data-[labeled=true]:h-14 data-[labeled=true]:w-14 data-[labeled=true]:border-[var(--accent)] data-[labeled=true]:bg-[var(--bg-surface)]/95"
      >
        <span
          ref={labelRef}
          className="font-mono-tech text-[10px] tracking-[0.08em] text-[var(--accent-strong)] uppercase"
        />
      </div>
    </>
  );
}
