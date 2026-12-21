import type { Metadata, Viewport } from "next";
import { Oswald, Space_Grotesk, Syne } from "next/font/google";
import { brand } from "@/config/brand.config";
import { GrainOverlay } from "@/components/ui/GrainOverlay";
import { UniverseProvider } from "@/lib/universe-store";
import { LayoutChrome } from "@/components/layout/LayoutChrome";
import "./globals.css";

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["700", "800"],
  display: "swap",
});

const oswald = Oswald({
  variable: "--font-oswald",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: `${brand.name} — ${brand.tagline}`,
  description: `${brand.descriptor.join(" / ")}. ${brand.secondaryLine}`,
  openGraph: {
    title: `${brand.name} — ${brand.tagline}`,
    description: `${brand.descriptor.join(" / ")}. ${brand.secondaryLine}`,
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: brand.colors.obsidian,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${syne.variable} ${oswald.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-obsidian text-bone selection:bg-chrome selection:text-obsidian">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-bone focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:uppercase focus:tracking-[0.2em] focus:text-obsidian"
        >
          Skip to content
        </a>
        <UniverseProvider>
          <GrainOverlay />
          <LayoutChrome>{children}</LayoutChrome>
        </UniverseProvider>
      </body>
    </html>
  );
}
