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

gsap.registerPlugin(ScrollTrigger);

export { RESUME_URL };

export type ThemeMode = 'dark' | 'light';

export default function App() {
  const { isTouchDevice, prefersReducedMotion, isDesktop } =
    useDeviceCapabilities();
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof document === 'undefined') return 'dark';
    return document.documentElement.classList.contains('dark')
      ? 'dark'
      : 'light';
  });
  const [heroReady, setHeroReady] = useState(prefersReducedMotion);
  const [activeSection, setActiveSection] = useState<string>('about');
  const lenisRef = useRef<Lenis | null>(null);

  // Sync dark/light class, localStorage, and mobile browser theme-color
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
      metaTheme.content = isDark ? '#0F1218' : '#F5F2EC';
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Smooth scrolling with Lenis synced to GSAP ScrollTrigger
  useEffect(() => {
    if (prefersReducedMotion) {
      lenisRef.current = null;
      return;
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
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
  }, [prefersReducedMotion]);

  // Refresh ScrollTrigger once preloader finishes or viewport breakpoint changes
  useEffect(() => {
    if (!heroReady) return;
    const id = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 120);
    return () => window.clearTimeout(id);
  }, [heroReady, isDesktop]);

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
  }, [isDesktop, prefersReducedMotion]);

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
    <div className="relative min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-300">
      {/* Accessible Skip Link */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Subtle 3% Film Grain */}
      <div className="film-grain" aria-hidden="true" />

      {/* Desktop-only champagne cursor */}
      <CustomCursor enabled={!isTouchDevice && !prefersReducedMotion} />

      {/* First-visit Editorial Preloader */}
      <Preloader
        prefersReducedMotion={prefersReducedMotion}
        onComplete={handlePreloaderComplete}
      />

      {/* Minimal Fixed Navigation with Light/Dark Toggle */}
      <Navbar
        activeSection={activeSection}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onNavigate={handleNavigate}
      />

      {/* Main Content */}
      <main id="main-content">
        <Hero
          ready={heroReady}
          theme={theme}
          isTouchDevice={isTouchDevice}
          prefersReducedMotion={prefersReducedMotion}
          onViewProjects={() => handleNavigate('projects')}
        />

        <AboutSection prefersReducedMotion={prefersReducedMotion} />

        <ExperienceSection
          isDesktop={isDesktop}
          prefersReducedMotion={prefersReducedMotion}
        />

        <ProjectsSection
          isTouchDevice={isTouchDevice}
          prefersReducedMotion={prefersReducedMotion}
        />

        <WritingSection
          isTouchDevice={isTouchDevice}
          prefersReducedMotion={prefersReducedMotion}
        />

        <SkillsSection prefersReducedMotion={prefersReducedMotion} />

        <CertificatesSection
          isTouchDevice={isTouchDevice}
          prefersReducedMotion={prefersReducedMotion}
        />
      </main>

      {/* Contact & Editorial Footer */}
      <ContactFooter
        isTouchDevice={isTouchDevice}
        prefersReducedMotion={prefersReducedMotion}
        onBackToTop={() => handleNavigate('top')}
        onNavigate={handleNavigate}
      />
    </div>
  );
}
