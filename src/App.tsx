/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { NAV_ITEMS, RESUME_URL } from './data/portfolio';
import { useDeviceCapabilities } from './hooks/useDeviceCapabilities';
import { Preloader } from './components/Preloader';
import { CustomCursor } from './components/CustomCursor';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { AboutSection } from './components/AboutSection';
import { ExperienceSection } from './components/ExperienceSection';
import { ProjectsSection } from './components/ProjectsSection';
import { WritingSection } from './components/WritingSection';
import { SkillsSection } from './components/SkillsSection';
import { CertificatesSection } from './components/CertificatesSection';
import { ContactFooter } from './components/ContactFooter';
import { initChapters } from './motion/chapters';

gsap.registerPlugin(ScrollTrigger);

export { RESUME_URL };

export type ThemeMode = 'dark' | 'light';

export default function App() {
  const {
    isTouchDevice,
    prefersReducedMotion,
    isDesktop,
    isMobile,
    isPortrait,
    isLowPowerDevice,
    isTabVisible,
  } = useDeviceCapabilities();

  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof document === 'undefined') return 'dark';
    return document.documentElement.classList.contains('dark')
      ? 'dark'
      : 'light';
  });
  const [heroReady, setHeroReady] = useState(prefersReducedMotion);
  const [activeSection, setActiveSection] = useState<string>('about');
  const lenisRef = useRef<Lenis | null>(null);

  // Sync dark/light class, localStorage, and mobile browser theme-color (#0A0C10 in dark mode)
  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('sk_theme', theme);
    } catch {
      // Ignore storage restrictions
    }
    const metaTheme = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    );
    if (metaTheme) {
      metaTheme.content = isDark ? '#0A0C10' : '#F5F2EC';
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Smooth scrolling with Lenis on fine-pointer desktop; preserve native momentum scroll on touch devices
  useEffect(() => {
    if (prefersReducedMotion || isTouchDevice) {
      lenisRef.current = null;
      return;
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [prefersReducedMotion, isTouchDevice]);

  // Live ScrollTrigger refresh on preloader finish, resize, and orientation change without reload
  useEffect(() => {
    if (!heroReady) return;
    let rafTimer: number | null = null;

    const scheduleRefresh = () => {
      if (rafTimer !== null) window.clearTimeout(rafTimer);
      rafTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 140);
    };

    scheduleRefresh();
    window.addEventListener('orientationchange', scheduleRefresh);
    window.addEventListener('resize', scheduleRefresh, { passive: true });

    return () => {
      if (rafTimer !== null) window.clearTimeout(rafTimer);
      window.removeEventListener('orientationchange', scheduleRefresh);
      window.removeEventListener('resize', scheduleRefresh);
    };
  }, [heroReady, isDesktop, isPortrait]);

  // Active section tracking for champagne nav highlight
  useEffect(() => {
    const sectionIds = NAV_ITEMS.map((item) => item.id);
    const triggers: ScrollTrigger[] = [];

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      triggers.push(
        ScrollTrigger.create({
          trigger: el,
          start: 'top 42%',
          end: 'bottom 42%',
          onEnter: () => setActiveSection(id),
          onEnterBack: () => setActiveSection(id),
        })
      );
    });

    return () => {
      triggers.forEach((t) => t.kill());
    };
  }, [isDesktop, isPortrait, prefersReducedMotion]);

  const handleNavigate = useCallback(
    (sectionId: string) => {
      if (sectionId === 'top') {
        if (lenisRef.current && !prefersReducedMotion) {
          lenisRef.current.scrollTo(0, { duration: 1.05 });
        } else {
          window.scrollTo({
            top: 0,
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
          });
        }
        return;
      }

      const target = document.getElementById(sectionId);
      if (!target) return;

      if (lenisRef.current && !prefersReducedMotion) {
        lenisRef.current.scrollTo(target, { offset: -64, duration: 1.05 });
      } else {
        target.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    },
    [prefersReducedMotion]
  );

  const handlePreloaderComplete = useCallback(() => {
    setHeroReady(true);
  }, []);

  // Additive "Chapter Lines" section transition layer (runs after child ScrollTriggers/pins mount)
  useEffect(() => {
    return initChapters({
      isMobile,
      isTouchDevice,
      prefersReducedMotion,
      onNavigate: handleNavigate,
    });
  }, [
    isMobile,
    isTouchDevice,
    isDesktop,
    isPortrait,
    prefersReducedMotion,
    handleNavigate,
  ]);

  return (
    <div className="relative min-h-[100dvh] bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-300">
      {/* Accessible Skip Link */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Subtle 3% Film Grain */}
      <div className="film-grain" aria-hidden="true" />

      {/* Desktop fine-pointer champagne cursor */}
      <CustomCursor enabled={!isTouchDevice && !prefersReducedMotion} />

      {/* First-visit Editorial Preloader (~1.2s on mobile) */}
      <Preloader
        isMobile={isMobile}
        prefersReducedMotion={prefersReducedMotion}
        onComplete={handlePreloaderComplete}
      />

      {/* Minimal Fixed Navigation + Full-Screen Mobile Clip-Path Overlay */}
      <Navbar
        activeSection={activeSection}
        theme={theme}
        prefersReducedMotion={prefersReducedMotion}
        onToggleTheme={handleToggleTheme}
        onNavigate={handleNavigate}
      />

      {/* Main Content */}
      <main id="main-content">
        <Hero
          ready={heroReady}
          theme={theme}
          isDesktop={isDesktop}
          isMobile={isMobile}
          isTouchDevice={isTouchDevice}
          isLowPowerDevice={isLowPowerDevice}
          prefersReducedMotion={prefersReducedMotion}
          onViewProjects={() => handleNavigate('projects')}
        />

        <AboutSection
          isMobile={isMobile}
          prefersReducedMotion={prefersReducedMotion}
        />

        <ExperienceSection
          isDesktop={isDesktop}
          isPortrait={isPortrait}
          isTouchDevice={isTouchDevice}
          prefersReducedMotion={prefersReducedMotion}
        />

        <ProjectsSection
          isTouchDevice={isTouchDevice}
          isMobile={isMobile}
          isTabVisible={isTabVisible}
          prefersReducedMotion={prefersReducedMotion}
        />

        <WritingSection
          isTouchDevice={isTouchDevice}
          isMobile={isMobile}
          prefersReducedMotion={prefersReducedMotion}
        />

        <SkillsSection
          isMobile={isMobile}
          prefersReducedMotion={prefersReducedMotion}
        />

        <CertificatesSection
          isTouchDevice={isTouchDevice}
          isMobile={isMobile}
          isTabVisible={isTabVisible}
          prefersReducedMotion={prefersReducedMotion}
        />
      </main>

      {/* Contact & Editorial Footer */}
      <ContactFooter
        isTouchDevice={isTouchDevice}
        isTabVisible={isTabVisible}
        prefersReducedMotion={prefersReducedMotion}
        onBackToTop={() => handleNavigate('top')}
        onNavigate={handleNavigate}
      />
    </div>
  );
}
