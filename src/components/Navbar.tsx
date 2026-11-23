import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react';
import { NAV_ITEMS, PROFILE, RESUME_URL } from '../data/portfolio';
import { lockBodyScroll } from '../utils/scrollLock';

interface NavbarProps {
  activeSection: string;
  theme: 'dark' | 'light';
  prefersReducedMotion: boolean;
  onToggleTheme: () => void;
  onNavigate: (sectionId: string) => void;
}

export function Navbar({
  activeSection,
  theme,
  prefersReducedMotion,
  onToggleTheme,
  onNavigate,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [overlayVisible, setOverlayVisible] = useState(false);

  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback((restoreFocus = true) => {
    setMobileOpen(false);
    if (restoreFocus) {
      window.setTimeout(() => {
        menuButtonRef.current?.focus();
      }, 60);
    }
  }, []);

  // Coordinate clip-path open/close transition & iOS-safe body scroll lock
  useEffect(() => {
    if (!mobileOpen) {
      if (!overlayVisible) return;
      const delay = prefersReducedMotion ? 0 : 620;
      const timer = window.setTimeout(() => {
        setOverlayVisible(false);
      }, delay);
      return () => window.clearTimeout(timer);
    }

    setOverlayVisible(true);
    const unlock = lockBodyScroll();
    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 80);

    return () => {
      window.clearTimeout(focusTimer);
      unlock();
    };
  }, [mobileOpen, overlayVisible, prefersReducedMotion]);

  // Escape key & focus trap while mobile overlay is open
  useEffect(() => {
    if (!mobileOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu(true);
        return;
      }

      if (e.key === 'Tab' && overlayRef.current) {
        const focusables = overlayRef.current.querySelectorAll<HTMLElement>(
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
  }, [mobileOpen, closeMenu]);

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string
  ) => {
    e.preventDefault();
    const wasOpen = mobileOpen;
    setMobileOpen(false);
    // If closing the full-screen menu, navigate right after body scroll unlocks
    if (wasOpen) {
      window.setTimeout(() => {
        onNavigate(sectionId);
      }, 40);
    } else {
      onNavigate(sectionId);
    }
  };

  const isDark = theme === 'dark';

  return (
    <>
      <header
        className="fixed inset-x-0 top-0 z-50 border-b border-[var(--hairline-subtle)] bg-[var(--bg-canvas)]/95 backdrop-blur-md transition-colors duration-300"
        style={{
          paddingTop: 'env(safe-area-inset-top, 0px)',
          paddingLeft: 'env(safe-area-inset-left, 0px)',
          paddingRight: 'env(safe-area-inset-right, 0px)',
        }}
      >
        <div className="site-header-bar mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-5 sm:h-16 sm:px-6 md:px-12 lg:px-16">
          {/* Zone 1: Single-line editorial wordmark */}
          <a
            href="#top"
            onClick={(e) => handleLinkClick(e, 'top')}
            className="font-editorial inline-flex min-h-[44px] items-center text-[23px] font-normal tracking-[-0.01em] text-[var(--text-primary)] transition-colors hover:text-[var(--accent-strong)] whitespace-nowrap shrink-0 sm:text-[26px]"
          >
            Samyak <span className="ml-1.5 italic text-[var(--accent)]">Kala</span>
          </a>

          {/* Zone 2: Clean typographic navigation links (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 xl:gap-8 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  data-active={isActive ? 'true' : 'false'}
                  onClick={(e) => handleLinkClick(e, item.id)}
                  className={`editorial-link py-1 text-[13px] font-normal tracking-[0.03em] transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'font-medium text-[var(--accent-strong)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Theme Toggle + Resume Action + Mobile Menu Trigger (44x44px min) */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="sheen-surface luxury-panel inline-flex h-11 min-w-[44px] items-center justify-center gap-2 border border-[var(--hairline)] px-3 text-[12px] tracking-[0.02em] text-[var(--text-primary)] transition-colors hover:text-[var(--accent-strong)] whitespace-nowrap shrink-0"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
            </button>

            <a
              href={RESUME_URL}
              download="Samyak_Kala_Resume.pdf"
              className="sheen-surface luxury-panel hidden h-11 items-center gap-2 border border-[var(--hairline)] px-4 text-[13px] tracking-[0.02em] text-[var(--text-primary)] transition-colors hover:text-[var(--accent-strong)] whitespace-nowrap shrink-0 sm:inline-flex"
            >
              <span>Resume</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            </a>

            <button
              ref={menuButtonRef}
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-overlay"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-11 w-11 items-center justify-center border border-[var(--hairline-subtle)] text-[var(--text-primary)] transition-colors hover:border-[var(--hairline-strong)] lg:hidden"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen Mobile & Tablet Navigation Overlay (100dvh, 0.6s clip-path reveal) */}
      {(mobileOpen || overlayVisible) && (
        <div
          id="mobile-nav-overlay"
          ref={overlayRef}
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          data-open={mobileOpen ? 'true' : 'false'}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeMenu(true);
          }}
          style={{
            paddingTop: 'env(safe-area-inset-top, 0px)',
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
            paddingLeft: 'env(safe-area-inset-left, 0px)',
            paddingRight: 'env(safe-area-inset-right, 0px)',
          }}
          className="mobile-menu-overlay fixed inset-0 z-[90] flex h-[100dvh] flex-col bg-[var(--bg-canvas)] lg:hidden"
        >
          {/* Overlay Top Bar */}
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--hairline-subtle)] px-5 sm:h-16 sm:px-6">
            <a
              href="#top"
              onClick={(e) => handleLinkClick(e, 'top')}
              className="font-editorial inline-flex min-h-[44px] items-center text-[23px] font-normal tracking-[-0.01em] text-[var(--text-primary)]"
            >
              Samyak <span className="ml-1.5 italic text-[var(--accent)]">Kala</span>
            </a>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => closeMenu(true)}
              aria-label="Close navigation menu"
              className="inline-flex h-12 w-12 items-center justify-center border border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Scrollable Editorial Link Stack + Footer Actions */}
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) closeMenu(true);
            }}
            className="flex flex-1 flex-col justify-between overflow-y-auto px-5 py-6 sm:px-8 sm:py-8"
          >
            <nav aria-label="Mobile navigation" className="space-y-1">
              {NAV_ITEMS.map((item, idx) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => handleLinkClick(e, item.id)}
                    className={`flex min-h-[52px] items-baseline justify-between border-b border-[var(--hairline-subtle)] py-2.5 transition-colors ${
                      isActive
                        ? 'text-[var(--accent-strong)]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="flex items-baseline gap-4">
                      <span className="font-mono-tech text-xs text-[var(--accent)]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-editorial text-[30px] leading-tight font-light tracking-[-0.015em] sm:text-[36px]">
                        {item.label}
                      </span>
                    </span>
                    {isActive && (
                      <span className="font-mono-tech text-[11px] text-[var(--accent)]">
                        Current
                      </span>
                    )}
                  </a>
                );
              })}
            </nav>

            {/* Bottom Utility Row: Theme, Resume & Social Links */}
            <div className="mt-8 space-y-5 border-t border-[var(--hairline)] pt-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <a
                  href={RESUME_URL}
                  download="Samyak_Kala_Resume.pdf"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-[48px] w-full items-center justify-between border border-[var(--hairline-strong)] bg-[var(--btn-primary-bg)] px-5 py-3 text-sm font-medium text-[var(--btn-primary-text)]"
                >
                  <span>Download resume (PDF)</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="luxury-panel inline-flex min-h-[48px] w-full items-center justify-between border border-[var(--hairline)] px-5 py-3 text-sm text-[var(--text-primary)]"
                >
                  <span>Appearance: {isDark ? 'Dark' : 'Light'}</span>
                  {isDark ? (
                    <Sun className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  ) : (
                    <Moon className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={PROFILE.socials.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 border border-[var(--hairline-subtle)] px-4 text-sm text-[var(--text-secondary)]"
                >
                  <span>LinkedIn</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                </a>
                <a
                  href={PROFILE.socials.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 border border-[var(--hairline-subtle)] px-4 text-sm text-[var(--text-secondary)]"
                >
                  <span>GitHub</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                </a>
                <a
                  href={PROFILE.socials.medium}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 border border-[var(--hairline-subtle)] px-4 text-sm text-[var(--text-secondary)]"
                >
                  <span>Medium</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
