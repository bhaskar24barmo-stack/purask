"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface CampaignSlide {
  id: string;
  title: string;
  subtitle: string;
  image: string;
}

const CAMPAIGNS: CampaignSlide[] = [
  {
    id: "void-01",
    title: "DARK LUXURY",
    subtitle: "VOID 01 // ARCHITECTURAL SILHOUETTES",
    image: "/catalog/cat-dark-luxury.jpg",
  },
  {
    id: "techwear",
    title: "TECHWEAR",
    subtitle: "MODULAR SHELLS & UTILITY",
    image: "/catalog/cat-techwear.jpg",
  },
  {
    id: "women",
    title: "WOMEN'S EDIT",
    subtitle: "SCULPTED STREET PROPORTIONS",
    image: "/catalog/cat-women-street.jpg",
  },
  {
    id: "grunge",
    title: "ACID WASH",
    subtitle: "LIMITED DROP // DISTRESSED ARCHIVE",
    image: "/catalog/cat-vintage-grunge.jpg",
  },
  {
    id: "portal",
    title: "THE PORTAL",
    subtitle: "BEYOND THE ORDINARY",
    image: "/catalog/campaign-portal-back.jpg",
  },
];

export function ImageAccordion() {
  const [activeId, setActiveId] = useState<string>(CAMPAIGNS[0].id);
  const [lightbox, setLightbox] = useState<CampaignSlide | null>(null);

  return (
    <>
      <div className="flex h-[420px] w-full flex-col gap-2 sm:h-[480px] sm:flex-row">
        {CAMPAIGNS.map((slide) => {
          const isActive = activeId === slide.id;
          return (
            <button
              key={slide.id}
              type="button"
              onMouseEnter={() => setActiveId(slide.id)}
              onClick={() => {
                if (isActive) {
                  setLightbox(slide);
                } else {
                  setActiveId(slide.id);
                }
              }}
              className={cn(
                "group relative cursor-pointer overflow-hidden border border-industrial/30 bg-obsidian text-left transition-[flex] duration-500 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone",
                isActive ? "flex-[4]" : "flex-[1]"
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={slide.image}
                alt={slide.title}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/20 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4">
                <p className="text-[9px] font-semibold uppercase tracking-[0.24em] text-chrome">
                  {slide.subtitle}
                </p>
                <h4 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.06em] text-bone sm:text-3xl">
                  {slide.title}
                </h4>
              </div>
            </button>
          );
        })}
      </div>

      {lightbox && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-obsidian/90 p-4 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative max-h-[90svh] max-w-3xl overflow-hidden border border-chrome/40 bg-obsidian"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close campaign preview"
              onClick={() => setLightbox(null)}
              className="absolute right-3 top-3 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center bg-obsidian/80 text-bone"
            >
              <X className="h-5 w-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightbox.image}
              alt={lightbox.title}
              className="max-h-[75svh] w-full object-cover"
            />
            <div className="border-t border-industrial/25 p-4">
              <p className="text-[10px] uppercase tracking-[0.24em] text-chrome">
                {lightbox.subtitle}
              </p>
              <h4 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase text-bone">
                {lightbox.title}
              </h4>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
