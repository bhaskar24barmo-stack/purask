import { cn } from "@/lib/utils";

interface EmblemSvgProps {
  className?: string;
}

/**
 * Original geometric PURASK chrome emblem — sharp monolithic blades + split orbital ring.
 * Functions independently of the wordmark.
 */
export function EmblemSvg({ className }: EmblemSvgProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("h-7 w-7", className)}
    >
      <defs>
        <linearGradient id="puraskChrome" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F1F0EC" />
          <stop offset="45%" stopColor="#C8C8C8" />
          <stop offset="70%" stopColor="#6E6E6E" />
          <stop offset="100%" stopColor="#F1F0EC" />
        </linearGradient>
      </defs>
      {/* Split orbital ring */}
      <path
        d="M11 23C15.5 13 26.5 8 38 10.5C47.5 12.5 54 20.5 54.5 30"
        stroke="url(#puraskChrome)"
        strokeWidth="1.75"
        strokeLinecap="square"
      />
      <path
        d="M53 41C48.5 51 37.5 56 26 53.5C16.5 51.5 10 43.5 9.5 34"
        stroke="url(#puraskChrome)"
        strokeWidth="1.75"
        strokeLinecap="square"
      />
      {/* Monolithic four-blade emblem */}
      <path
        d="M32 6L35.5 27.5L58 32L35.5 36.5L32 58L28.5 36.5L6 32L28.5 27.5L32 6Z"
        fill="url(#puraskChrome)"
      />
      {/* Inner obsidian diamond core */}
      <path d="M32 25L37 32L32 39L27 32L32 25Z" fill="#080808" />
      <path d="M32 28.5L34.5 32L32 35.5L29.5 32L32 28.5Z" fill="#F1F0EC" />
    </svg>
  );
}
