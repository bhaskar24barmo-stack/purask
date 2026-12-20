import { Suspense } from "react";
import { LiveFitExperience } from "@/components/LiveFit/LiveFitExperience";

export default function LiveFitPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-obsidian text-xs uppercase tracking-[0.26em] text-chrome">
          INITIALIZING PURASK LIVE FIT...
        </div>
      }
    >
      <LiveFitExperience />
    </Suspense>
  );
}
