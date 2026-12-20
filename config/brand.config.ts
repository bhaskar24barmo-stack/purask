// SINGLE SOURCE OF TRUTH FOR BRANDING. Change here to rebrand globally.
export const brand = {
  name: "PURASK",
  registered: true, // show ® in lockups
  tagline: "BREAK THE ORDINARY.",
  secondaryLine: "TWO IDENTITIES. ONE REBELLION. ZERO LIMITATIONS.",
  descriptor: ["FASHION", "STREETWEAR", "CULTURE"],
  established: "EST. 2026",
  divisions: {
    originals: { label: "PURASK ORIGINALS", href: "/shop" },
    studio: { label: "PURASK STUDIO", href: "/studio" },
  },
  logo: {
    lockup: "/brand/lockup-full.png",
    mark: "/brand/logo-mark-full.png",
    wordmark: "/brand/wordmark-full.png",
    icon: "/brand/icon-star.png",
    badge: "/brand/badge-pik.png",
  },
  colors: {
    obsidian: "#090909",
    bone: "#E8E7E3",
    industrial: "#777777",
    chrome: "#A8A8A8",
    burgundy: "#791E29", // sole accent
  },
  contact: { email: "hello@example.com", instagram: "" }, // replace later
  currency: "INR",
  locale: "en-IN",
} as const;
export type Brand = typeof brand;
