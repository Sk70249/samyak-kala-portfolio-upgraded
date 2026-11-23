import { Component, useEffect, useState, type ReactNode } from 'react';
import { PROFILE } from '../data/portfolio';
import { AVATAR_IMAGE_URL, loadKeyedAvatar } from '../utils/avatarCutout';

export const PORTRAIT_IMAGE_URL = AVATAR_IMAGE_URL;

interface ObsidianStaticSurfaceProps {
  theme?: 'dark' | 'light';
}

export function ObsidianStaticSurface({
  theme = 'dark',
}: ObsidianStaticSurfaceProps) {
  const [avatarSrc, setAvatarSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadKeyedAvatar()
      .then((asset) => {
        if (active) setAvatarSrc(asset.dataUrl);
      })
      .catch(() => {
        if (active) setAvatarSrc(AVATAR_IMAGE_URL);
      });
    return () => {
      active = false;
    };
  }, []);

  const isDark = theme === 'dark';

  const circularMaskStyle = {
    WebkitMaskImage:
      'radial-gradient(closest-side circle at 50% 49%, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 66%, rgba(0,0,0,0.72) 79%, rgba(0,0,0,0.16) 90%, rgba(0,0,0,0) 98%)',
    maskImage:
      'radial-gradient(closest-side circle at 50% 49%, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 66%, rgba(0,0,0,0.72) 79%, rgba(0,0,0,0.16) 90%, rgba(0,0,0,0) 98%)',
  } as const;

  return (
    <div className="relative mx-auto flex aspect-square w-full max-w-[330px] items-center justify-center sm:max-w-[450px] lg:w-[96%] lg:max-w-[628px]">
      {/* Organic circular ambient halo — zero rectangular frame or edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-full"
        style={{
          background: isDark
            ? 'radial-gradient(closest-side circle at 50% 49%, rgba(215,192,142,0.11) 0%, rgba(47,160,255,0.032) 38%, rgba(15,18,24,0) 74%)'
            : 'radial-gradient(closest-side circle at 50% 49%, rgba(140,109,56,0.10) 0%, rgba(13,125,229,0.025) 40%, rgba(245,242,236,0) 74%)',
        }}
      />

      {/* Whisper-thin circular orbital hairline behind the avatar */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 400"
        className="pointer-events-none absolute inset-0 m-auto h-[82%] w-[82%] opacity-35"
        fill="none"
      >
        <circle
          cx="200"
          cy="200"
          r="158"
          stroke="currentColor"
          className="text-[var(--accent)]/45"
          strokeWidth="0.9"
        />
      </svg>

      {/* Soft diffused contact shadow grounding the avatar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[12%] left-1/2 h-10 w-[62%] -translate-x-1/2 rounded-full blur-xl"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse at center, rgba(4, 6, 10, 0.52) 0%, rgba(4, 6, 10, 0) 72%)'
            : 'radial-gradient(ellipse at center, rgba(18, 21, 28, 0.13) 0%, rgba(18, 21, 28, 0) 72%)',
        }}
      />

      {/* Circular radial-masked, theme-blended avatar with reduced saturation & contrast */}
      {avatarSrc && (
        <div
          className={`relative flex h-full w-full items-center justify-center ${
            isDark ? 'mix-blend-lighten' : 'mix-blend-multiply'
          }`}
          style={circularMaskStyle}
        >
          <img
            src={avatarSrc}
            alt={`${PROFILE.name}, ${PROFILE.role}`}
            width={640}
            height={640}
            decoding="async"
            referrerPolicy="no-referrer"
            className={`h-[94%] w-[94%] object-contain object-center transition-opacity duration-500 ${
              isDark
                ? 'saturate-[0.68] contrast-[0.82] brightness-[0.86] opacity-[0.94]'
                : 'saturate-[0.74] contrast-[0.86] brightness-[1.0] opacity-[0.96]'
            }`}
            style={{
              WebkitMaskImage:
                'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 78%, rgba(0,0,0,0.72) 86%, rgba(0,0,0,0) 94%)',
              maskImage:
                'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 78%, rgba(0,0,0,0.72) 86%, rgba(0,0,0,0) 94%)',
            }}
          />
        </div>
      )}
    </div>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class SculptureErrorBoundary extends Component<
  { children: ReactNode; theme?: 'dark' | 'light' },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <ObsidianStaticSurface theme={this.props.theme} />;
    }
    return this.props.children;
  }
}
