"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ChevronDown } from "lucide-react";
import { brand } from "@/config/brand.config";
import {
  formatFrameUrl,
  type FrameSetSpec,
  type ResolvedChapter,
} from "@/lib/manifest";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { ChromeText } from "@/components/ui/ChromeText";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Loader } from "@/components/ui/Loader";

gsap.registerPlugin(ScrollTrigger);

/** Adjustable scroll distance per chapter (250–350vh recommended on mobile) */
export const CHAPTER_SCROLL_VH_MOBILE = 280;
export const CHAPTER_SCROLL_VH_DESKTOP = 240;
const INITIAL_EAGER_FRAMES = 20;

interface ScrollSequenceProps {
  chapters: ResolvedChapter[];
}

type ChapterCache = Map<number, HTMLImageElement>;

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  canvasWidth: number,
  canvasHeight: number,
  focalX: number,
  focalY: number
) {
  const imgW = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
  const imgH = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
  if (!imgW || !imgH || !canvasWidth || !canvasHeight) return;

  const canvasRatio = canvasWidth / canvasHeight;
  const imgRatio = imgW / imgH;

  let drawW = canvasWidth;
  let drawH = canvasHeight;

  if (canvasRatio > imgRatio) {
    drawW = canvasWidth;
    drawH = canvasWidth / imgRatio;
  } else {
    drawH = canvasHeight;
    drawW = canvasHeight * imgRatio;
  }

  const overflowX = drawW - canvasWidth;
  const overflowY = drawH - canvasHeight;
  const offsetX = -overflowX * focalX;
  const offsetY = -overflowY * focalY;

  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

function findNearestFrame(
  cache: ChapterCache | undefined,
  targetIndex: number,
  totalFrames: number
): HTMLImageElement | null {
  if (!cache || cache.size === 0) return null;
  const exact = cache.get(targetIndex);
  if (exact) return exact;

  for (let offset = 1; offset < totalFrames; offset++) {
    const back = targetIndex - offset;
    if (back >= 1) {
      const img = cache.get(back);
      if (img) return img;
    }
    const fwd = targetIndex + offset;
    if (fwd <= totalFrames) {
      const img = cache.get(fwd);
      if (img) return img;
    }
  }
  return null;
}

export function ScrollSequence({ chapters }: ScrollSequenceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const frameCachesRef = useRef<Map<string, ChapterCache>>(new Map());
  const loadingChaptersRef = useRef<Set<string>>(new Set());
  const currentFrameIdxRef = useRef<number[]>(chapters.map(() => 1));

  const [isMobile, setIsMobile] = useState(false);
  const [staticMode, setStaticMode] = useState(false);
  const [canvasFailed, setCanvasFailed] = useState<Record<string, boolean>>({});
  const [loaderProgress, setLoaderProgress] = useState(0);
  const [loaderReady, setLoaderReady] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);
  const [chapterProgress, setChapterProgress] = useState<number[]>(
    chapters.map((_, i) => (i === 0 ? 0.5 : 0))
  );
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [allowParallax, setAllowParallax] = useState(false);

  // Detect viewport, reduced-motion, data-saver, and pointer capability
  useEffect(() => {
    const checkEnv = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const conn = (
        navigator as Navigator & { connection?: { saveData?: boolean } }
      ).connection;
      const saveData = Boolean(conn?.saveData);

      setStaticMode(reduced || saveData);

      const finePointer = window.matchMedia("(pointer: fine)").matches;
      setAllowParallax(finePointer && !reduced && !mobile);
    };

    checkEnv();
    window.addEventListener("resize", checkEnv);
    return () => window.removeEventListener("resize", checkEnv);
  }, []);

  const getSpec = useCallback(
    (chapter: ResolvedChapter): FrameSetSpec | undefined => {
      if (!chapter.frames) return undefined;
      return isMobile ? chapter.frames.mobile : chapter.frames.desktop;
    },
    [isMobile]
  );

  const drawChapterFrame = useCallback(
    (chapterIdx: number, frameOneBased: number) => {
      const chapter = chapters[chapterIdx];
      if (!chapter) return;
      const canvas = canvasRefs.current[chapterIdx];
      const spec = getSpec(chapter);
      if (!canvas || !spec) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        setCanvasFailed((prev) => ({ ...prev, [chapter.id]: true }));
        return;
      }

      const cache = frameCachesRef.current.get(chapter.id);
      const img = findNearestFrame(cache, frameOneBased, spec.frameCount);
      if (!img) return;

      drawCoverImage(
        ctx,
        img,
        canvas.width,
        canvas.height,
        chapter.focalPoint.x,
        chapter.focalPoint.y
      );
    },
    [chapters, getSpec]
  );

  // Resize canvases with capped DPR (1.5 on low-end phones, 2 max)
  useEffect(() => {
    if (staticMode) return;

    const resizeCanvases = () => {
      const nav = navigator as Navigator & { deviceMemory?: number };
      const lowEnd =
        window.innerWidth < 768 &&
        ((nav.hardwareConcurrency && nav.hardwareConcurrency <= 4) ||
          (nav.deviceMemory && nav.deviceMemory <= 4));
      const dpr = Math.min(window.devicePixelRatio || 1, lowEnd ? 1.5 : 2);

      canvasRefs.current.forEach((canvas, idx) => {
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(1, Math.round(rect.width * dpr));
        const h = Math.max(1, Math.round(rect.height * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          drawChapterFrame(idx, currentFrameIdxRef.current[idx] ?? 1);
        }
      });
    };

    resizeCanvases();
    window.addEventListener("resize", resizeCanvases);
    return () => window.removeEventListener("resize", resizeCanvases);
  }, [staticMode, drawChapterFrame]);

  // Progressive frame loader for a chapter
  const loadChapterFrames = useCallback(
    (chapterIdx: number, eagerOnlyFirstBatch = false) => {
      const chapter = chapters[chapterIdx];
      const spec = chapter ? getSpec(chapter) : undefined;
      if (!chapter || !spec) {
        if (chapterIdx === 0) {
          queueMicrotask(() => {
            setLoaderProgress(1);
            setLoaderReady(true);
          });
        }
        return;
      }

      const key = `${chapter.id}:${isMobile ? "m" : "d"}`;
      if (loadingChaptersRef.current.has(key)) return;
      loadingChaptersRef.current.add(key);

      let cache = frameCachesRef.current.get(chapter.id);
      if (!cache) {
        cache = new Map();
        frameCachesRef.current.set(chapter.id, cache);
      }

      const total = spec.frameCount;
      const firstBatch = Math.min(INITIAL_EAGER_FRAMES, total);
      let firstLoadedCount = 0;
      let firstBatchErrored = 0;

      const loadSingle = (index: number): Promise<void> =>
        new Promise((resolve) => {
          if (cache?.has(index)) {
            resolve();
            return;
          }
          const img = new Image();
          img.decoding = "async";
          img.onload = () => {
            cache?.set(index, img);
            if (index === 1 || index === currentFrameIdxRef.current[chapterIdx]) {
              drawChapterFrame(chapterIdx, currentFrameIdxRef.current[chapterIdx] ?? 1);
            }
            resolve();
          };
          img.onerror = () => {
            firstBatchErrored++;
            resolve();
          };
          img.src = formatFrameUrl(spec.pattern, index);
        });

      const run = async () => {
        // Phase 1: Eagerly load first 20 frames (reports progress for chapter 0)
        const batchPromises: Promise<void>[] = [];
        for (let i = 1; i <= firstBatch; i++) {
          batchPromises.push(
            loadSingle(i).then(() => {
              firstLoadedCount++;
              if (chapterIdx === 0) {
                setLoaderProgress(firstLoadedCount / firstBatch);
              }
            })
          );
        }
        await Promise.all(batchPromises);

        if (chapterIdx === 0) {
          if (firstBatchErrored >= firstBatch) {
            setCanvasFailed((prev) => ({ ...prev, [chapter.id]: true }));
          }
          setLoaderProgress(1);
          setLoaderReady(true);
        }

        if (eagerOnlyFirstBatch) return;

        // Phase 2: Load remaining frames in small chunks so main thread stays responsive
        const CHUNK_SIZE = 8;
        for (let start = firstBatch + 1; start <= total; start += CHUNK_SIZE) {
          const chunk: Promise<void>[] = [];
          for (let j = start; j < Math.min(start + CHUNK_SIZE, total + 1); j++) {
            chunk.push(loadSingle(j));
          }
          await Promise.all(chunk);
        }
      };

      void run();
    },
    [chapters, getSpec, isMobile, drawChapterFrame]
  );

  // Immediately load chapter 0 + preload chapter 1
  useEffect(() => {
    if (staticMode) return;
    loadChapterFrames(0);
    if (chapters.length > 1) {
      const t = window.setTimeout(() => loadChapterFrames(1), 600);
      return () => window.clearTimeout(t);
    }
  }, [staticMode, chapters.length, loadChapterFrames]);

  // Preload next chapter when activeChapter advances
  useEffect(() => {
    if (staticMode) return;
    loadChapterFrames(activeChapter);
    if (activeChapter + 1 < chapters.length) {
      loadChapterFrames(activeChapter + 1);
    }
  }, [activeChapter, chapters.length, staticMode, loadChapterFrames]);

  // GSAP ScrollTrigger pinning + scrubbing
  useEffect(() => {
    if (staticMode) return;

    ScrollTrigger.config({ ignoreMobileResize: true });

    const ctx = gsap.context(() => {
      sectionRefs.current.forEach((section, idx) => {
        if (!section) return;
        const chapter = chapters[idx];
        const spec = getSpec(chapter);
        const totalFrames = spec?.frameCount ?? 1;
        const scrollVh = isMobile ? CHAPTER_SCROLL_VH_MOBILE : CHAPTER_SCROLL_VH_DESKTOP;

        ScrollTrigger.create({
          trigger: section,
          start: "top top",
          end: `+=${scrollVh}%`,
          pin: true,
          pinSpacing: true,
          scrub: 0.3,
          anticipatePin: 1,
          onEnter: () => setActiveChapter(idx),
          onEnterBack: () => setActiveChapter(idx),
          onUpdate: (self) => {
            const p = self.progress;
            const frameIdx = Math.min(
              totalFrames,
              Math.max(1, Math.round(p * (totalFrames - 1)) + 1)
            );
            if (currentFrameIdxRef.current[idx] !== frameIdx) {
              currentFrameIdxRef.current[idx] = frameIdx;
              drawChapterFrame(idx, frameIdx);
            }
            setChapterProgress((prev) => {
              if (Math.abs(prev[idx] - p) < 0.015) return prev;
              const next = [...prev];
              next[idx] = p;
              return next;
            });
          },
        });
      });
    }, containerRef);

    return () => {
      ctx.revert();
    };
  }, [chapters, getSpec, isMobile, staticMode, drawChapterFrame]);

  // Subtle desktop-only mouse parallax on text overlays
  useEffect(() => {
    if (!allowParallax) return;
    const onMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 14;
      const ny = (e.clientY / window.innerHeight - 0.5) * 10;
      setParallax({ x: nx, y: ny });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [allowParallax]);

  const effectiveParallax = allowParallax ? parallax : { x: 0, y: 0 };

  return (
    <>
      <Loader
        progress={staticMode ? 1 : loaderProgress}
        ready={staticMode ? true : loaderReady}
      />

      <div ref={containerRef} className="relative bg-obsidian">
        {/* Thin vertical chapter progress indicator */}
        {!staticMode && (
          <aside
            aria-label="Chapter progress"
            className="pointer-events-none fixed right-3 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-2.5 sm:right-5 md:flex"
          >
            {chapters.map((ch, idx) => {
              const isActive = activeChapter === idx;
              return (
                <div key={ch.id} className="flex items-center gap-2">
                  <span
                    className={cn(
                      "text-[9px] font-semibold uppercase tracking-[0.26em] transition-opacity duration-200",
                      isActive ? "text-bone opacity-100" : "text-industrial opacity-0"
                    )}
                  >
                    0{idx + 1}
                  </span>
                  <div
                    className={cn(
                      "h-6 w-[2px] transition-all duration-300",
                      isActive ? "h-9 bg-burgundy" : "bg-industrial/40"
                    )}
                  />
                </div>
              );
            })}
          </aside>
        )}

        {chapters.map((chapter, idx) => {
          const posterSrc = chapter.frames?.poster ?? chapter.poster;
          const placeholderSrc = chapter.frames?.placeholder;
          const failed = Boolean(canvasFailed[chapter.id]);
          const prog = chapterProgress[idx] ?? 0;

          // Overlay visibility window during chapter scrub (intro visible immediately)
          const overlayVisible =
            staticMode ||
            (idx === 0 ? prog < 0.88 : prog > 0.08 && prog < 0.88);

          // Crossfade edges for smooth chapter transitions
          const stageOpacity = staticMode
            ? 1
            : idx === 0
              ? prog > 0.9
                ? Math.max(0.25, 1 - (prog - 0.9) * 7)
                : 1
              : prog < 0.08
                ? Math.max(0.25, prog / 0.08)
                : prog > 0.92
                  ? Math.max(0.25, 1 - (prog - 0.92) * 8)
                  : 1;

          return (
            <section
              key={chapter.id}
              ref={(el) => {
                sectionRefs.current[idx] = el;
              }}
              aria-label={chapter.title}
              className="relative h-[100svh] min-h-[100dvh] w-full overflow-hidden bg-obsidian touch-pan-y"
            >
              {/* Background visual layer */}
              <div
                className="absolute inset-0 transition-opacity duration-200"
                style={{ opacity: stageOpacity }}
              >
                {/* Tiny blurred placeholder */}
                {placeholderSrc && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={placeholderSrc}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full scale-105 object-cover blur-xl"
                    style={{
                      objectPosition: `${chapter.focalPoint.x * 100}% ${chapter.focalPoint.y * 100}%`,
                    }}
                  />
                )}

                {/* Poster fallback (always rendered underneath canvas, and sole visual in staticMode / failure) */}
                {posterSrc && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={posterSrc}
                    alt={chapter.title}
                    className={cn(
                      "absolute inset-0 h-full w-full object-cover transition-opacity duration-500",
                      staticMode || failed ? "opacity-100" : "opacity-90"
                    )}
                    style={{
                      objectPosition: `${chapter.focalPoint.x * 100}% ${chapter.focalPoint.y * 100}%`,
                    }}
                  />
                )}

                {/* Scrubbed Canvas */}
                {!staticMode && !failed && chapter.frames && (
                  <canvas
                    ref={(el) => {
                      canvasRefs.current[idx] = el;
                    }}
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full touch-pan-y"
                  />
                )}

                {/* Editorial vignette for text legibility */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-obsidian/90 via-obsidian/35 to-obsidian/55"
                />
              </div>

              {/* HTML Text Overlay */}
              <div
                className="relative z-10 mx-auto flex h-full w-full max-w-7xl flex-col justify-end px-4 pb-16 pt-24 sm:px-6 sm:pb-20 lg:px-10"
                style={{
                  paddingBottom: "max(4rem, calc(env(safe-area-inset-bottom) + 3.5rem))",
                  transform: allowParallax
                    ? `translate3d(${effectiveParallax.x}px, ${effectiveParallax.y}px, 0)`
                    : undefined,
                }}
              >
                <motion.div
                  initial={false}
                  animate={{
                    opacity: overlayVisible ? 1 : 0,
                    y: overlayVisible ? 0 : 18,
                  }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="max-w-3xl space-y-4"
                >
                  <div className="flex items-center gap-3">
                    {chapter.eyebrow && (
                      <SectionLabel accent={idx === 0}>
                        {chapter.eyebrow}
                      </SectionLabel>
                    )}
                    <span className="text-[10px] uppercase tracking-[0.26em] text-industrial">
                      0{idx + 1} / 0{chapters.length}
                    </span>
                  </div>

                  {idx === 0 ? (
                    <h1 className="font-[family-name:var(--font-display)] text-4xl font-extrabold uppercase leading-[0.95] tracking-[0.06em] sm:text-6xl md:text-7xl lg:text-8xl">
                      <ChromeText>{chapter.title}</ChromeText>
                    </h1>
                  ) : (
                    <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold uppercase leading-[1.02] tracking-[0.06em] text-bone sm:text-4xl md:text-5xl">
                      {chapter.title}
                    </h2>
                  )}

                  {chapter.subtitle && (
                    <p className="max-w-xl text-sm font-medium uppercase tracking-[0.24em] text-chrome sm:text-base">
                      {chapter.subtitle}
                    </p>
                  )}

                  {chapter.ctas && chapter.ctas.length > 0 && (
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      {chapter.ctas.map((cta, ctaIdx) => (
                        <Button
                          key={cta.href + cta.label}
                          href={cta.href}
                          variant={ctaIdx === 0 ? "primary" : "outline"}
                          size="md"
                        >
                          {cta.label}
                        </Button>
                      ))}
                    </div>
                  )}
                </motion.div>

                {/* Scroll hint & quick store jump on Chapter 1 */}
                {idx === 0 && (
                  <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-chrome/80">
                      <ChevronDown className="h-4 w-4 animate-bounce text-burgundy" />
                      <span>{brand.tagline} SCROLL TO EXPLORE</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Button href="/live-fit" variant="outline" size="sm">
                        TRY ON LIVE
                      </Button>
                      <a
                        href="#main-store"
                        className="inline-flex min-h-[44px] items-center px-3 text-[10px] font-semibold uppercase tracking-[0.26em] text-chrome underline underline-offset-4 hover:text-bone"
                      >
                        ENTER STORE ↓
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
