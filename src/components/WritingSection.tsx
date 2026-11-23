import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import {
  BLOG_POSTS,
  MEDIUM_PROFILE_URL,
  type BlogPost,
} from '../data/blogs';

gsap.registerPlugin(ScrollTrigger);

interface WritingSectionProps {
  isTouchDevice: boolean;
  isMobile: boolean;
  prefersReducedMotion: boolean;
}

function getPublicationHint(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.pathname.startsWith('/analytics-vidhya/')) {
      return 'Medium · Analytics Vidhya';
    }
    if (parsed.pathname.startsWith('/swlh/')) {
      return 'Medium · The Startup';
    }
    return 'Medium';
  } catch {
    return 'Medium';
  }
}

export function WritingSection({
  isTouchDevice,
  isMobile,
  prefersReducedMotion,
}: WritingSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const [hoveredPost, setHoveredPost] = useState<{
    post: BlogPost;
    label: string;
  } | null>(null);

  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });

  const enableFloatingPreview = !isTouchDevice && !prefersReducedMotion;

  useEffect(() => {
    if (prefersReducedMotion || !contentRef.current) return;

    const ctx = gsap.context(() => {
      const items = contentRef.current?.querySelectorAll('.writing-reveal');
      if (items && items.length > 0) {
        gsap.fromTo(
          items,
          { opacity: 0, y: isMobile ? 11 : 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.08,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: contentRef.current,
              start: 'top 84%',
              once: true,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [isMobile, prefersReducedMotion]);

  useEffect(() => {
    if (!enableFloatingPreview) return;

    let rafId = 0;
    const animate = () => {
      const cur = pointerCurrentRef.current;
      const tgt = pointerTargetRef.current;
      cur.x += (tgt.x - cur.x) * 0.14;
      cur.y += (tgt.y - cur.y) * 0.14;

      if (previewRef.current) {
        previewRef.current.style.transform = `translate3d(${cur.x.toFixed(
          1
        )}px, ${cur.y.toFixed(1)}px, 0)`;
      }
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [enableFloatingPreview]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enableFloatingPreview) return;
    const cardWidth = 280;
    const cardHeight = 164;

    const clampedX = Math.min(
      window.innerWidth - cardWidth - 24,
      Math.max(24, e.clientX + 26)
    );
    const clampedY = Math.min(
      window.innerHeight - cardHeight - 24,
      Math.max(84, e.clientY - cardHeight / 2)
    );
    pointerTargetRef.current = { x: clampedX, y: clampedY };
  };

  const handleEnterPost = (
    e: React.MouseEvent<HTMLAnchorElement>,
    post: BlogPost,
    label: string
  ) => {
    if (!enableFloatingPreview) return;
    pointerTargetRef.current = {
      x: Math.min(window.innerWidth - 304, e.clientX + 26),
      y: Math.max(84, e.clientY - 82),
    };
    pointerCurrentRef.current = { ...pointerTargetRef.current };
    setHoveredPost({ post, label });
  };

  return (
    <section
      id="writing"
      ref={sectionRef}
      data-chapter="05"
      data-title="Blogs"
      aria-labelledby="writing-heading"
      className="landscape-compact-section relative border-t border-[var(--hairline-subtle)] py-18 sm:py-24 md:py-32"
    >
      <div
        ref={contentRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredPost(null)}
        className="mx-auto max-w-[1440px] px-5 sm:px-6 md:px-12 lg:px-16"
      >
        {/* Section Header */}
        <div data-chapter-numeral-host="true" className="relative">
          <div className="relative z-10 grid grid-cols-1 gap-6 pb-14 lg:grid-cols-12 lg:items-end lg:gap-12">
            <div className="lg:col-span-3">
              <h2
                id="writing-heading"
                className="text-[13px] font-medium tracking-[0.04em] text-[var(--accent)]"
              >
                <span className="font-mono-tech mr-2 text-xs text-[var(--accent)]">
                  04
                </span>
                Blogs
              </h2>
            </div>

            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end lg:col-span-9">
              <p
                data-chapter-heading="true"
                className="font-editorial text-[clamp(2.8rem,5.2vw,4.5rem)] leading-[0.98] font-light tracking-[-0.025em] text-[var(--text-primary)]"
              >
                Blogs<span className="italic text-[var(--accent-strong)]">.</span>
              </p>
              <p
                data-chapter-support="true"
                className="max-w-[38ch] text-sm leading-relaxed text-[var(--text-secondary)]"
              >
                Notes on Salesforce, integrations and building things that last.
              </p>
            </div>
          </div>
        </div>

        {/* Uniform Numbered Magazine Contents List */}
        {BLOG_POSTS.length > 0 && (
          <div className="divide-y divide-[var(--hairline-subtle)] border-t border-b border-[var(--hairline-subtle)]">
            {BLOG_POSTS.map((post, idx) => {
              const number = String(idx + 1).padStart(2, '0');
              return (
                <a
                  key={post.id}
                  href={post.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onMouseEnter={(e) => handleEnterPost(e, post, number)}
                  onFocus={() => setHoveredPost(null)}
                  className="writing-reveal sheen-surface group block min-h-[56px] py-5 transition-colors hover:bg-[var(--bg-surface-muted)] sm:py-7 md:py-9"
                >
                  <div className="grid grid-cols-1 gap-3.5 px-1 sm:gap-4 sm:px-2 lg:grid-cols-12 lg:items-baseline lg:gap-12">
                    {/* Index + Publication */}
                    <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)] lg:col-span-3">
                      <span className="font-mono-tech text-xs text-[var(--text-secondary)] transition-colors duration-300 group-hover:text-[var(--accent-strong)]">
                        {number}
                      </span>
                      <span aria-hidden="true" className="text-[var(--accent)]/60">
                        /
                      </span>
                      <span>{getPublicationHint(post.url)}</span>
                    </div>

                    {/* Title + Optional Excerpt (clamped to 2 lines) */}
                    <div className="space-y-2 lg:col-span-6">
                      <h3 className="font-editorial text-[clamp(1.6rem,5.2vw,2.65rem)] leading-[1.1] font-light tracking-[-0.015em] text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-strong)]">
                        <span className="writing-title-underline">
                          {post.title}
                        </span>
                      </h3>

                      {post.excerpt && (
                        <p className="line-clamp-2 max-w-[54ch] text-base leading-[1.6] text-[var(--text-secondary)]">
                          {post.excerpt}
                        </p>
                      )}
                    </div>

                    {/* Optional Metadata + Arrow */}
                    <div className="flex items-center justify-between gap-4 lg:col-span-3 lg:flex-col lg:items-end lg:justify-between">
                      {(post.date || post.readTime) && (
                        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                          {post.date && (
                            <span className="font-mono-tech">{post.date}</span>
                          )}
                          {post.date && post.readTime && (
                            <span aria-hidden="true" className="text-[var(--accent)]">
                              ·
                            </span>
                          )}
                          {post.readTime && <span>{post.readTime}</span>}
                        </div>
                      )}

                      {post.tags && post.tags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-[var(--text-secondary)] [font-variant:small-caps] lg:justify-end">
                          {post.tags.map((tag, tagIdx) => (
                            <span
                              key={tag}
                              className="inline-flex items-center gap-2"
                            >
                              <span>{tag}</span>
                              {tagIdx < post.tags!.length - 1 && (
                                <span
                                  aria-hidden="true"
                                  className="text-[var(--accent)]"
                                >
                                  ·
                                </span>
                              )}
                            </span>
                          ))}
                        </div>
                      )}

                      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] transition-colors duration-300 group-hover:text-[var(--accent-strong)] lg:ml-auto">
                        <span>Read on Medium</span>
                        <ArrowUpRight
                          className="h-4 w-4 text-[var(--text-secondary)] transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </div>
                </a>
              );
            })}
          </div>
        )}

        {/* Footer CTA Link to Medium */}
        <div
          data-chapter-stagger="true"
          className="mt-10 flex justify-start lg:justify-end"
        >
          <a
            href={MEDIUM_PROFILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="editorial-link inline-flex min-h-[44px] items-center gap-2 text-sm text-[var(--text-primary)] transition-colors hover:text-[var(--accent-strong)]"
          >
            <span>Read more on Medium</span>
            <ArrowUpRight className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Desktop Tonal Preview Card Following Cursor */}
      {enableFloatingPreview && (
        <div
          ref={previewRef}
          aria-hidden="true"
          className={`pointer-events-none fixed left-0 top-0 z-40 w-[280px] transition-opacity duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
            hoveredPost ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {hoveredPost && (
            <div className="luxury-panel relative overflow-hidden border border-[var(--hairline-strong)] p-5">
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(80% 70% at 85% 15%, var(--accent-soft) 0%, transparent 70%)',
                }}
              />
              <div className="relative space-y-3">
                <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                  <span className="font-mono-tech font-medium text-[var(--accent-strong)]">
                    {hoveredPost.label}
                  </span>
                  <span>{getPublicationHint(hoveredPost.post.url)}</span>
                </div>
                <p className="font-editorial text-xl leading-[1.16] font-light text-[var(--text-primary)]">
                  {hoveredPost.post.title}
                </p>
                <div className="flex items-center justify-between border-t border-[var(--hairline-subtle)] pt-3 text-[11px] text-[var(--accent-strong)]">
                  <span>External article</span>
                  <span>Open in new tab ↗</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
