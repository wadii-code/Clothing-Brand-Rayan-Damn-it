// Size recommendation for the SKIRO catalog.
//
// Everything tunable lives in SIZE_CHARTS so new categories (hoodies, jackets, tees, pants…)
// can be dialled in without touching the UI. A size is picked from a 40% height / 60% body-width
// blend, then nudged one step for the chosen fit. The result is snapped to the sizes the product
// actually offers, so a product that only ships S–XL never recommends an XS/XXL.

export const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export type SizeName = (typeof SIZE_ORDER)[number];

export type MeasureMode = "weight" | "chest";
export type Fit = "slim" | "regular" | "oversized";

export type SizeChart = {
  // Upper bounds, one per SIZE_ORDER slot. A value below `height[0]` → XS, above `height[5]` → XXL.
  height: number[];
  weight: number[];
  chest: number[];
};

const hoodieChart: SizeChart = {
  height: [163, 170, 177, 184, 191, 999],
  weight: [55, 66, 78, 90, 103, 999],
  chest: [86, 94, 102, 110, 119, 999],
};

const pantsChart: SizeChart = {
  height: [161, 169, 176, 183, 190, 999],
  weight: [52, 63, 75, 88, 101, 999],
  chest: [84, 92, 100, 108, 117, 999],
};

const teeChart: SizeChart = {
  height: [162, 170, 177, 184, 191, 999],
  weight: [50, 61, 73, 86, 99, 999],
  chest: [82, 90, 98, 106, 115, 999],
};

export const SIZE_CHARTS: Record<string, SizeChart> = {
  hoodies: hoodieChart,
  jackets: hoodieChart,
  pack: hoodieChart,
  pants: pantsChart,
  jeans: pantsChart,
  tees: teeChart,
  tshirts: teeChart,
  default: hoodieChart,
};

export type Recommendation = {
  size: SizeName;
  between: [SizeName, SizeName] | null;
  betweenNote: string | null;
  explanation: string;
};

export type RecommendInput = {
  category?: string;
  heightCm: number;
  mode: MeasureMode;
  value: number; // kg when mode is "weight", cm when "chest"
  fit: Fit;
  availableSizes?: string[];
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function bracketIndex(value: number, thresholds: number[]): number {
  for (let i = 0; i < thresholds.length; i += 1) {
    if (value <= thresholds[i]) return i;
  }
  return thresholds.length - 1;
}

// Snap a canonical index onto whatever sizes the product actually sells.
function nearestAvailable(targetIndex: number, available?: string[]): SizeName {
  const canonical = SIZE_ORDER[clamp(targetIndex, 0, SIZE_ORDER.length - 1)];
  if (!available?.length) return canonical;

  const offered = available
    .map((size) => SIZE_ORDER.indexOf(size.trim().toUpperCase() as SizeName))
    .filter((index) => index >= 0);
  if (offered.length === 0) return canonical;

  let best = offered[0];
  for (const index of offered) {
    if (Math.abs(index - targetIndex) < Math.abs(best - targetIndex)) best = index;
  }
  return SIZE_ORDER[best];
}

export function recommendSize({ category, heightCm, mode, value, fit, availableSizes }: RecommendInput): Recommendation {
  const chart = SIZE_CHARTS[category ?? ""] ?? SIZE_CHARTS.default;
  const height = clamp(heightCm, 150, 210);
  const measured = clamp(value, mode === "weight" ? 35 : 65, mode === "weight" ? 150 : 145);

  const heightIndex = bracketIndex(height, chart.height);
  const widthIndex = bracketIndex(measured, mode === "weight" ? chart.weight : chart.chest);

  // Body width is the stronger signal for how a garment sits; height tunes the length.
  const blended = heightIndex * 0.4 + widthIndex * 0.6;
  const rounded = Math.round(blended);
  const fitDelta = fit === "slim" ? -1 : fit === "oversized" ? 1 : 0;
  const rawIndex = clamp(rounded + fitDelta, 0, SIZE_ORDER.length - 1);

  const size = nearestAvailable(rawIndex, availableSizes);

  const spread = Math.abs(heightIndex - widthIndex);
  const midStep = Math.abs(blended - rounded) > 0.33;
  let between: [SizeName, SizeName] | null = null;
  if (spread >= 1 || midStep) {
    const a = nearestAvailable(heightIndex, availableSizes);
    const b = nearestAvailable(widthIndex, availableSizes);
    if (a !== b) {
      between = SIZE_ORDER.indexOf(a) <= SIZE_ORDER.indexOf(b) ? [a, b] : [b, a];
    } else {
      const neighbor = nearestAvailable(clamp(rounded + (fitDelta >= 0 ? 1 : -1), 0, SIZE_ORDER.length - 1), availableSizes);
      if (neighbor !== size) {
        between = SIZE_ORDER.indexOf(size) <= SIZE_ORDER.indexOf(neighbor) ? [size, neighbor] : [neighbor, size];
      }
    }
  }

  const fitWord = fit === "slim" ? "clean, close" : fit === "oversized" ? "relaxed, oversized" : "comfortable regular";
  const build = mode === "weight" ? `${Math.round(measured)} kg` : `${Math.round(measured)} cm chest`;
  const explanation = `Ideal length for ${Math.round(height)} cm with a ${fitWord} drape at ${build}.`;

  const betweenNote = between
    ? `You sit between ${between[0]} and ${between[1]} — we picked ${size} for a ${fitWord} fit.`
    : null;

  return { size, between, betweenNote, explanation };
}

export function cmToFeetInches(cm: number): string {
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${inches}"`;
}
