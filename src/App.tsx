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
import {
  AmbientBackdropShift,
  ChapterProgressHUD,
  ChapterShell,
} from './components/SectionTransitions';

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

  // Live ScrollTrigger refresh on preloader finish, fonts/images load, resize, and orientation change
  useEffect(() => {
    if (!heroReady) return;
    let rafTimer: number | null = null;
    let cancelled = false;

    const scheduleRefresh = () => {
      if (cancelled) return;
      if (rafTimer !== null) window.clearTimeout(rafTimer);
      rafTimer = window.setTimeout(() => {
        if (!cancelled) ScrollTrigger.refresh();
      }, 140);
    };

    scheduleRefresh();
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(scheduleRefresh).catch(() => {});
    }
    window.addEventListener('load', scheduleRefresh);
    window.addEventListener('orientationchange', scheduleRefresh);
    window.addEventListener('resize', scheduleRefresh, { passive: true });

    return () => {
      cancelled = true;
      if (rafTimer !== null) window.clearTimeout(rafTimer);
      window.removeEventListener('load', scheduleRefresh);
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

      {/* D. Ambient Moving Champagne Radial Glow (6% opacity, glides per chapter) */}
      <AmbientBackdropShift
        activeSection={activeSection}
        prefersReducedMotion={prefersReducedMotion}
      />

      {/* B. Transient Chapter Marker & Persistent Desktop Rail / Mobile 2px Top Bar */}
      <ChapterProgressHUD
        activeSection={activeSection}
        isMobile={isMobile}
        prefersReducedMotion={prefersReducedMotion}
      />

      {/* Main Content Chapters ("Turning Pages" unified transition system) */}
      <main id="main-content" className="relative">
        {/* Chapter 00: Hero -> About (E: Curtain wipe) */}
        <ChapterShell chapterId="top" tone="a" zIndex={1} transition="none">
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
        </ChapterShell>

        {/* Chapter 01: About (E: Curtain wipe in, A: Stacked overlap into Experience) */}
        <ChapterShell
          chapterId="about"
          tone="b"
          zIndex={2}
          transition="curtain"
          coveredByNextId="experience"
        >
          <AboutSection
            isMobile={isMobile}
            prefersReducedMotion={prefersReducedMotion}
          />
        </ChapterShell>

        {/* Chapter 02: Experience (A: Stacked overlap in & out; pinned stage preserved cleanly) */}
        <ChapterShell
          chapterId="experience"
          tone="a"
          zIndex={3}
          transition="overlap"
          coveredByNextId="projects"
          containsPinnedStage
        >
          <ExperienceSection
            isDesktop={isDesktop}
            isPortrait={isPortrait}
            isTouchDevice={isTouchDevice}
            prefersReducedMotion={prefersReducedMotion}
          />
        </ChapterShell>

        {/* Chapter 03: Projects (A: Stacked overlap in & out) */}
        <ChapterShell
          chapterId="projects"
          tone="b"
          zIndex={4}
          transition="overlap"
          coveredByNextId="writing"
        >
          <ProjectsSection
            isTouchDevice={isTouchDevice}
            isMobile={isMobile}
            isTabVisible={isTabVisible}
            prefersReducedMotion={prefersReducedMotion}
          />
        </ChapterShell>

        {/* Chapter 04: Blogs / Writing (A: Stacked overlap in & out) */}
        <ChapterShell
          chapterId="writing"
          tone="a"
          zIndex={5}
          transition="overlap"
          coveredByNextId="skills"
        >
          <WritingSection
            isTouchDevice={isTouchDevice}
            isMobile={isMobile}
            prefersReducedMotion={prefersReducedMotion}
          />
        </ChapterShell>

        {/* Chapter 05: Skills (A: Stacked overlap in; Skills -> Certificates uses E: Curtain wipe) */}
        <ChapterShell
          chapterId="skills"
          tone="b"
          zIndex={6}
          transition="overlap"
        >
          <SkillsSection
            isMobile={isMobile}
            prefersReducedMotion={prefersReducedMotion}
          />
        </ChapterShell>

        {/* Chapter 06: Certificates (E: Curtain wipe in, A: Stacked overlap into Contact) */}
        <ChapterShell
          chapterId="certificates"
          tone="a"
          zIndex={7}
          transition="curtain"
          coveredByNextId="contact"
        >
          <CertificatesSection
            isTouchDevice={isTouchDevice}
            isMobile={isMobile}
            isTabVisible={isTabVisible}
            prefersReducedMotion={prefersReducedMotion}
          />
        </ChapterShell>

        {/* Chapter 07: Contact & Editorial Footer (A: Stacked overlap + softer 1.2s arrival) */}
        <ChapterShell
          chapterId="contact"
          tone="b"
          zIndex={8}
          transition="overlap"
          softArrival
        >
          <ContactFooter
            isTouchDevice={isTouchDevice}
            isTabVisible={isTabVisible}
            prefersReducedMotion={prefersReducedMotion}
            onBackToTop={() => handleNavigate('top')}
            onNavigate={handleNavigate}
          />
        </ChapterShell>
      </main>
    </div>
  );
}
