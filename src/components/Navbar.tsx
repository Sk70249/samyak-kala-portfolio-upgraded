import { useEffect, useState } from 'react';
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react';
import { NAV_ITEMS, RESUME_URL } from '../data/portfolio';

interface NavbarProps {
  activeSection: string;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onNavigate: (sectionId: string) => void;
}

export function Navbar({
  activeSection,
  theme,
  onToggleTheme,
  onNavigate,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string
  ) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(sectionId);
  };

  const isDark = theme === 'dark';

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-[var(--hairline-subtle)] bg-[var(--bg-canvas)]/95 backdrop-blur-md transition-colors duration-300">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-6 px-6 md:px-12 lg:px-16">
        {/* Zone 1: Single-line editorial wordmark */}
        <a
          href="#top"
          onClick={(e) => handleLinkClick(e, 'top')}
          className="font-editorial text-[26px] font-normal tracking-[-0.01em] text-[var(--text-primary)] transition-colors hover:text-[var(--accent-strong)] whitespace-nowrap shrink-0"
        >
          Samyak <span className="italic text-[var(--accent)]">Kala</span>
        </a>

        {/* Zone 2: Clean typographic navigation links */}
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

        {/* Zone 3: Theme Toggle + Resume Action + Mobile Menu Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="sheen-surface luxury-panel inline-flex h-10 items-center gap-2 border border-[var(--hairline)] px-3 text-[12px] tracking-[0.02em] text-[var(--text-primary)] transition-colors hover:text-[var(--accent-strong)] whitespace-nowrap shrink-0"
          >
            {isDark ? (
              <Sun className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
          </button>

          <a
            href={RESUME_URL}
            download="Samyak_Kala_Resume.pdf"
            className="sheen-surface luxury-panel hidden h-10 items-center gap-2 border border-[var(--hairline)] px-4 text-[13px] tracking-[0.02em] text-[var(--text-primary)] transition-colors hover:text-[var(--accent-strong)] whitespace-nowrap shrink-0 sm:inline-flex"
          >
            <span>Resume</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
          </a>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center border border-[var(--hairline-subtle)] text-[var(--text-primary)] transition-colors hover:border-[var(--hairline-strong)] lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[var(--hairline-subtle)] bg-[var(--bg-canvas)] px-6 py-6 lg:hidden">
          <nav
            aria-label="Mobile navigation"
            className="flex flex-col divide-y divide-[var(--hairline-subtle)]"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => handleLinkClick(e, item.id)}
                  className={`flex min-h-[48px] items-center justify-between text-base transition-colors ${
                    isActive
                      ? 'font-medium text-[var(--accent-strong)]'
                      : 'text-[var(--text-primary)]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="text-xs text-[var(--accent)]">Current</span>
                  )}
                </a>
              );
            })}
            <button
              type="button"
              onClick={onToggleTheme}
              className="flex min-h-[48px] w-full items-center justify-between text-left text-base text-[var(--text-primary)]"
            >
              <span>Appearance: {isDark ? 'Dark mode' : 'Light mode'}</span>
              {isDark ? (
                <Sun className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              )}
            </button>
            <a
              href={RESUME_URL}
              download="Samyak_Kala_Resume.pdf"
              className="flex min-h-[48px] items-center justify-between pt-3 text-base text-[var(--accent-strong)]"
            >
              <span>Download resume (PDF)</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
