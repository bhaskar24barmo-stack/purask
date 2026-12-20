export interface ChapterCTA {
  label: string;
  href: string;
}

export interface VideoChapterConfig {
  id: string;
  video?: string;
  mobile?: string;
  poster?: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  ctas?: ChapterCTA[];
}

export interface VideoManifest {
  note?: string;
  chapters: VideoChapterConfig[];
}

export interface FrameSetSpec {
  fps: number;
  width: number;
  height: number;
  frameCount: number;
  totalBytes: number;
  totalMB: number;
  pattern: string;
}

export interface FrameChapterSpec {
  sourceFile: string;
  poster: string;
  placeholder: string;
  mobile: FrameSetSpec;
  desktop: FrameSetSpec;
}

export interface FramesManifest {
  generatedAt: string;
  chapters: Record<string, FrameChapterSpec>;
  totals: {
    mobileBytes: number;
    desktopBytes: number;
    mobileMB: number;
    desktopMB: number;
  };
}

export interface ResolvedChapter extends VideoChapterConfig {
  frames?: FrameChapterSpec;
  focalPoint: { x: number; y: number };
}

// Per-chapter focal point (0..1) so portrait mobile screens keep the subject centered
export const CHAPTER_FOCAL_POINTS: Record<string, { x: number; y: number }> = {
  intro: { x: 0.5, y: 0.38 },
  walk: { x: 0.5, y: 0.42 },
  fabric: { x: 0.48, y: 0.45 },
  showroom: { x: 0.5, y: 0.44 },
  studio: { x: 0.5, y: 0.4 },
  final: { x: 0.5, y: 0.38 },
};

export function formatFrameUrl(pattern: string, indexOneBased: number): string {
  const padded = String(indexOneBased).padStart(4, "0");
  return pattern.replace("{index}", padded);
}
