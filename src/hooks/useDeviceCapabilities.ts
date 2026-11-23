import { useEffect, useState } from 'react';

export interface DeviceCapabilities {
  isTouchDevice: boolean;
  prefersReducedMotion: boolean;
  isDesktop: boolean;
  isMobile: boolean;
  isPortrait: boolean;
  isLandscapePhone: boolean;
  isLowPowerDevice: boolean;
  isTabVisible: boolean;
}

function measureCapabilities(): DeviceCapabilities {
  if (typeof window === 'undefined') {
    return {
      isTouchDevice: false,
      prefersReducedMotion: false,
      isDesktop: true,
      isMobile: false,
      isPortrait: false,
      isLandscapePhone: false,
      isLowPowerDevice: false,
      isTabVisible: true,
    };
  }

  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const noHover = window.matchMedia('(hover: none)').matches;
  const hasTouch = 'ontouchstart' in window && navigator.maxTouchPoints > 0;
  const isTouchDevice = coarsePointer || (noHover && hasTouch);
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
  const isDesktop = window.matchMedia('(min-width: 1024px)').matches;
  const isMobile = window.matchMedia('(max-width: 767px)').matches;
  const isPortrait = window.matchMedia('(orientation: portrait)').matches;
  const isLandscapePhone = window.matchMedia(
    '(max-height: 500px) and (orientation: landscape)'
  ).matches;

  const cores =
    typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number'
      ? navigator.hardwareConcurrency
      : 8;
  const isLowPowerDevice = cores <= 4 || isTouchDevice || !isDesktop;
  const isTabVisible =
    typeof document !== 'undefined' ? !document.hidden : true;

  return {
    isTouchDevice,
    prefersReducedMotion,
    isDesktop,
    isMobile,
    isPortrait,
    isLandscapePhone,
    isLowPowerDevice,
    isTabVisible,
  };
}

export function useDeviceCapabilities(): DeviceCapabilities {
  const [caps, setCaps] = useState<DeviceCapabilities>(measureCapabilities);

  useEffect(() => {
    const queries = [
      window.matchMedia('(pointer: coarse)'),
      window.matchMedia('(hover: none)'),
      window.matchMedia('(prefers-reduced-motion: reduce)'),
      window.matchMedia('(min-width: 1024px)'),
      window.matchMedia('(max-width: 767px)'),
      window.matchMedia('(orientation: portrait)'),
      window.matchMedia('(max-height: 500px) and (orientation: landscape)'),
    ];

    const update = () => {
      setCaps(measureCapabilities());
    };

    queries.forEach((mq) => mq.addEventListener('change', update));
    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('orientationchange', update);
    document.addEventListener('visibilitychange', update);

    return () => {
      queries.forEach((mq) => mq.removeEventListener('change', update));
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  return caps;
}
