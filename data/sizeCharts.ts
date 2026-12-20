export type SizeCode = "XS" | "S" | "M" | "L" | "XL";
export type FitPreference = "fitted" | "regular" | "oversized";

export interface SizeMeasurement {
  size: SizeCode;
  chestIn: number;
  lengthIn: number;
  shoulderIn: number;
}

/**
 * Prototype garment reference chart (replace with final production mill specs).
 */
export const PROTOTYPE_SIZE_CHART: SizeMeasurement[] = [
  { size: "XS", chestIn: 42, lengthIn: 27, shoulderIn: 20.5 },
  { size: "S", chestIn: 44, lengthIn: 28, shoulderIn: 21.5 },
  { size: "M", chestIn: 46, lengthIn: 29, shoulderIn: 22.5 },
  { size: "L", chestIn: 48, lengthIn: 30, shoulderIn: 23.5 },
  { size: "XL", chestIn: 50, lengthIn: 31, shoulderIn: 24.5 },
];

const SIZE_ORDER: SizeCode[] = ["XS", "S", "M", "L", "XL"];

export interface SizeRecommendation {
  recommended: SizeCode;
  moreFitted: SizeCode;
  moreRelaxed: SizeCode;
  note: string;
}

export function recommendSize(
  usualSize: SizeCode,
  fitPreference: FitPreference,
  chestInches?: number
): SizeRecommendation {
  let idx = SIZE_ORDER.indexOf(usualSize);
  if (idx === -1) idx = 2;

  if (chestInches && chestInches > 0) {
    // PURASK garments are oversized; add 4-6" ease over body chest
    const targetGarmentChest = chestInches + (fitPreference === "fitted" ? 3 : fitPreference === "oversized" ? 7 : 5);
    let bestIdx = 0;
    let bestDiff = Infinity;
    PROTOTYPE_SIZE_CHART.forEach((row, i) => {
      const diff = Math.abs(row.chestIn - targetGarmentChest);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    });
    idx = bestIdx;
  } else {
    if (fitPreference === "fitted") idx = Math.max(0, idx - 1);
    if (fitPreference === "oversized") idx = Math.min(SIZE_ORDER.length - 1, idx + 1);
  }

  return {
    recommended: SIZE_ORDER[idx],
    moreFitted: SIZE_ORDER[Math.max(0, idx - 1)],
    moreRelaxed: SIZE_ORDER[Math.min(SIZE_ORDER.length - 1, idx + 1)],
    note: "Estimate based on PURASK prototype reference chart. Visual AR try-on does not measure physical fit.",
  };
}
