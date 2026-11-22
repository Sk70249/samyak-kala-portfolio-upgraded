import { useState } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Mail,
  Phone,
} from 'lucide-react';
import { PROFILE, RESUME_URL } from '../data/portfolio';
import { Magnetic } from './Magnetic';
import { SkillsMarquee } from './SkillsSection';

interface ContactFooterProps {
  isTouchDevice: boolean;
  prefersReducedMotion: boolean;
  onBackToTop: () => void;
  onNavigate: (sectionId: string) => void;
}

export function ContactFooter({
  isTouchDevice,
  prefersReducedMotion,
  onBackToTop,
  onNavigate,
}: ContactFooterProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard fallback not needed; mailto remains primary
    }
  };

  const disableInteractiveMotion = isTouchDevice || prefersReducedMotion;

  return (
    <footer
      id="contact"
      aria-labelledby="contact-heading"
      className="border-t border-[var(--hairline-subtle)] bg-[var(--bg-canvas)] transition-colors duration-300"
    >
      <div className="mx-auto max-w-[1440px] px-6 py-24 md:px-12 md:py-32 lg:px-16">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-12">
          {/* Left 7 columns: Editorial headline + direct contact channels */}
          <div className="space-y-10 lg:col-span-7">
            <div className="space-y-4">
              <p className="text-[13px] font-medium tracking-[0.04em] text-[var(--accent)]">
                <span className="font-mono-tech mr-2 text-xs text-[var(--accent)]">07</span>
                Contact
              </p>
              <h2
                id="contact-heading"
                className="font-editorial text-[clamp(3.8rem,8vw,7.4rem)] leading-[0.92] font-light tracking-[-0.025em] text-[var(--text-primary)]"
              >
                Let&apos;s <span className="italic text-[var(--accent-strong)]">talk.</span>
              </h2>
              <p className="max-w-[52ch] text-base leading-[1.7] text-[var(--text-secondary)]">
                Available for senior Salesforce engineering roles, CPQ and
                Agentforce architecture, and enterprise integration consulting.
              </p>
            </div>

            {/* Mailto CTA + Copy Email */}
            <div className="flex flex-wrap items-center gap-4">
              <Magnetic disabled={disableInteractiveMotion}>
                <a
                  href={`mailto:${PROFILE.email}`}
                  className="sheen-surface inline-flex min-h-[50px] items-center gap-3 border border-[var(--hairline-strong)] bg-[var(--btn-primary-bg)] px-8 py-3 text-sm font-medium text-[var(--btn-primary-text)] transition-colors hover:bg-[var(--btn-primary-bg-hover)] whitespace-nowrap shrink-0"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>{PROFILE.email}</span>
                </a>
              </Magnetic>

              <button
                type="button"
                onClick={handleCopyEmail}
                className="sheen-surface luxury-panel inline-flex min-h-[50px] items-center gap-2.5 border border-[var(--hairline)] px-6 py-3 text-sm text-[var(--text-primary)] transition-colors hover:text-[var(--accent-strong)] whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-[var(--accent-strong)]" aria-hidden="true" />
                    <span className="text-[var(--accent-strong)]">Copied email</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                    <span>Copy address</span>
                  </>
                )}
              </button>
            </div>

            {/* Phone & Social Editorial Links */}
            <div className="grid grid-cols-1 gap-6 border-t border-[var(--hairline-subtle)] pt-8 sm:grid-cols-2">
              <div className="space-y-2">
                <p className="text-xs font-medium text-[var(--accent)]">Direct line</p>
                <p className="font-mono-tech inline-flex items-center gap-2 text-[15px] text-[var(--text-primary)]">
                  <Phone className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  <span>{PROFILE.phone}</span>
                </p>
                <p className="text-xs text-[var(--text-secondary)]">{PROFILE.location}</p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[var(--accent)]">Profiles</p>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                  <a
                    href={PROFILE.socials.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="editorial-link inline-flex items-center gap-1.5 text-base text-[var(--text-primary)] transition-colors hover:text-[var(--accent-strong)]"
                  >
                    <span>LinkedIn</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  </a>
                  <a
                    href={PROFILE.socials.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="editorial-link inline-flex items-center gap-1.5 text-base text-[var(--text-primary)] transition-colors hover:text-[var(--accent-strong)]"
                  >
                    <span>GitHub</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  </a>
                  <a
                    href={PROFILE.socials.medium}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="editorial-link inline-flex items-center gap-1.5 text-base text-[var(--text-primary)] transition-colors hover:text-[var(--accent-strong)]"
                  >
                    <span>Medium</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Right 5 columns: Dedicated Download Resume (PDF) Panel */}
          <div className="flex flex-col justify-end lg:col-span-5">
            <a
              href={RESUME_URL}
              download="Samyak_Kala_Resume.pdf"
              className="sheen-surface luxury-panel group relative flex h-full min-h-[270px] flex-col justify-between border border-[var(--hairline)] p-8 md:p-9"
            >
              {/* Architectural corner ticks */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-2.5 h-3 w-3 border-l border-t border-[var(--accent)]/50"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 top-2.5 h-3 w-3 border-r border-t border-[var(--accent)]/50"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2.5 left-2.5 h-3 w-3 border-b border-l border-[var(--accent)]/50"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2.5 right-2.5 h-3 w-3 border-b border-r border-[var(--accent)]/50"
              />

              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[var(--accent)]">Curriculum Vitae</p>
                  <h3 className="font-editorial text-3xl font-light text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-strong)] md:text-4xl">
                    Download resume (PDF)
                  </h3>
                </div>
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[var(--hairline)] bg-[var(--bg-surface-muted)] text-[var(--accent)] transition-transform duration-300 group-hover:translate-y-0.5">
                  <Download className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              <div className="space-y-4 pt-10">
                <p className="max-w-[38ch] text-sm leading-[1.65] text-[var(--text-secondary)]">
                  Complete summary of experience across TCS and Accenture,
                  Salesforce certifications, technical stack, and selected
                  systems work.
                </p>
                <div className="flex items-center justify-between border-t border-[var(--hairline-subtle)] pt-4 text-xs text-[var(--text-secondary)]">
                  <span>{PROFILE.name} · Salesforce Developer</span>
                  <span className="font-mono-tech text-[11px] font-medium text-[var(--accent-strong)]">PDF</span>
                </div>
              </div>
            </a>
          </div>
        </div>
      </div>

      {/* Single Slow Low-Contrast Scrolling Line of Skills Near the Footer */}
      <SkillsMarquee />

      {/* Quiet Footer with Section Links & Back-to-Top */}
      <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-4 px-6 py-8 text-xs text-[var(--text-secondary)] sm:flex-row sm:items-center md:px-12 lg:px-16">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-medium text-[var(--text-primary)]">{PROFILE.name}</span>
          <span aria-hidden="true" className="text-[var(--accent)]">
            ·
          </span>
          <span>{PROFILE.location}</span>
          <span aria-hidden="true" className="text-[var(--accent)]">
            ·
          </span>
          <span className="tabular">© {new Date().getFullYear()}</span>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <a
            href="#writing"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('writing');
            }}
            className="editorial-link text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-strong)]"
          >
            Blogs
          </a>
          <a
            href="#certificates"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('certificates');
            }}
            className="editorial-link text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-strong)]"
          >
            Certificates
          </a>
          <button
            type="button"
            onClick={onBackToTop}
            className="editorial-link inline-flex min-h-[40px] items-center gap-2 text-[var(--text-primary)] transition-colors hover:text-[var(--accent-strong)]"
          >
            <span>Back to top</span>
            <ArrowUp className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
