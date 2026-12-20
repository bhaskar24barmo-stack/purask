import videoManifestData from "@/public/video/video-manifest.json";
import framesManifestData from "@/public/frames/frames-manifest.json";
import {
  CHAPTER_FOCAL_POINTS,
  type FramesManifest,
  type ResolvedChapter,
  type VideoManifest,
} from "@/lib/manifest";
import { ScrollSequence } from "@/components/home/ScrollSequence";
import { TwoIdentities } from "@/components/home/TwoIdentities";
import { FeaturedCollection } from "@/components/home/FeaturedCollection";
import { BrandStatement } from "@/components/home/BrandStatement";
import { MobileStickyBar } from "@/components/layout/MobileStickyBar";

export default function HomePage() {
  const videoManifest = videoManifestData as VideoManifest;
  const framesManifest = framesManifestData as FramesManifest;

  const chapters: ResolvedChapter[] = videoManifest.chapters.map((ch) => ({
    ...ch,
    frames: framesManifest?.chapters?.[ch.id],
    focalPoint: CHAPTER_FOCAL_POINTS[ch.id] ?? { x: 0.5, y: 0.45 },
  }));

  return (
    <>
      <ScrollSequence chapters={chapters} />
      <TwoIdentities />
      <FeaturedCollection />
      <BrandStatement />
      <MobileStickyBar />
    </>
  );
}
