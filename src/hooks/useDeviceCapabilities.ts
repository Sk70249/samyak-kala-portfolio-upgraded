import { useEffect, useState } from 'react';

export interface DeviceCapabilities {
  isTouchDevice: boolean;
  prefersReducedMotion: boolean;
  isDesktop: boolean;
}

function getInitialCapabilities(): DeviceCapabilities {
  if (typeof window === 'undefined') {
    return {
      isTouchDevice: false,
      prefersReducedMotion: false,
      isDesktop: true,
    };
  }

  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const noHover = window.matchMedia('(hover: none)').matches;
  const hasTouch = 'ontouchstart' in window && navigator.maxTouchPoints > 0;
  const isTouchDevice = coarsePointer || (noHover && hasTouch);
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
  const isDesktop = window.innerWidth >= 1024;

  return {
    isTouchDevice,
    prefersReducedMotion,
    isDesktop,
  };
}

export function useDeviceCapabilities(): DeviceCapabilities {
  const [caps, setCaps] = useState<DeviceCapabilities>(getInitialCapabilities);

  useEffect(() => {
    const pointerQuery = window.matchMedia('(pointer: coarse)');
    const hoverQuery = window.matchMedia('(hover: none)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktopQuery = window.matchMedia('(min-width: 1024px)');

    const update = () => {
      const hasTouch = 'ontouchstart' in window && navigator.maxTouchPoints > 0;
      setCaps({
        isTouchDevice: pointerQuery.matches || (hoverQuery.matches && hasTouch),
        prefersReducedMotion: motionQuery.matches,
        isDesktop: desktopQuery.matches,
      });
    };

    pointerQuery.addEventListener('change', update);
    hoverQuery.addEventListener('change', update);
    motionQuery.addEventListener('change', update);
    desktopQuery.addEventListener('change', update);

    return () => {
      pointerQuery.removeEventListener('change', update);
      hoverQuery.removeEventListener('change', update);
      motionQuery.removeEventListener('change', update);
      desktopQuery.removeEventListener('change', update);
    };
  }, []);

  return caps;
}
