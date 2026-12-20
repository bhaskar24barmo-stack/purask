// SINGLE SOURCE OF TRUTH FOR BRANDING. Change here to rebrand globally.
export const brand = {
  name: "PURASK",
  registered: true,
  tagline: "BEYOND THE ORDINARY.",
  secondaryLine: "TWO IDENTITIES. ONE REBELLION. ZERO LIMITATIONS.",
  descriptor: ["FASHION", "STREETWEAR", "CULTURE"],
  established: "EST. 2026",
  divisions: {
    originals: { label: "PURASK ORIGINALS", href: "/shop" },
    studio: { label: "PURASK STUDIO", href: "/studio" },
  },
  logo: {
    lockup: "/brand/purask-chrome-lockup.jpg",
    mark: "/brand/purask-pk-mark.jpg",
    wordmark: "/brand/purask-wordmark-chrome.jpg",
    icon: "/brand/icon-star.png",
    badge: "/brand/badge-pik.png",
  },
  colors: {
    obsidian: "#080808",
    graphite: "#171717",
    bone: "#F1F0EC",
    industrial: "#6E6E6E",
    chrome: "#C8C8C8",
    burgundy: "#791E29",
  },
  contact: {
    email: "studio@purask.world",
    instagram: "https://instagram.com",
    x: "https://x.com",
  },
  currency: "INR",
  locale: "en-IN",
} as const;

export type Brand = typeof brand;
