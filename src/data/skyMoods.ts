import type { skyMoment } from "../utils/sun";

import { contrast, mix } from "../utils/color";

/** Amounts go from 0 to 1. */
export interface SkyMood {
  moment: ReturnType<typeof skyMoment>;
  weather: "clear" | "cloudy" | "rain" | "snow" | "storm";
  wind: number;
  clouds: number;
  /** How hard it rains or snows. */
  intensity: number;
  /** Replaces the colors of the moment, as #rrggbb. */
  colors?: { top: string; base: string };
}

export const SKY_PRESETS: { label: string; mood: SkyMood }[] = [
  {
    label: "Lazy Sunday morning",
    mood: { moment: "dawn", weather: "cloudy", wind: 0.1, clouds: 1, intensity: 0 },
  },
  {
    label: "Storm at midnight",
    mood: { moment: "night", weather: "storm", wind: 0.9, clouds: 1, intensity: 0.8 },
  },
  {
    label: "Last day of summer",
    mood: { moment: "dusk", weather: "clear", wind: 0.2, clouds: 0.3, intensity: 0 },
  },
  {
    label: "First snow",
    mood: { moment: "night", weather: "snow", wind: 0.25, clouds: 1, intensity: 0.5 },
  },
  {
    label: "Monday, no umbrella",
    mood: { moment: "day", weather: "rain", wind: 0.4, clouds: 1, intensity: 0.4 },
  },
];

const MOMENT_COLORS = {
  dawn: { top: "#f4a9bd", base: "#fdeadf" },
  day: { top: "#84bff5", base: "#e2f0fc" },
  dusk: { top: "#e8798c", base: "#ffd3a0" },
  night: { top: "#050817", base: "#1c2450" },
};
const GLOOM = "#566076";

export const INKS = { dark: "#1a1a1f", light: "#f2f2f4" };
const MIN_CONTRAST = 7;

/** The lowest contrast of an ink along a gradient. */
const legibility = (ink: string, top: string, base: string) =>
  Math.min(...[top, mix(top, base, 0.5), base].map((color) => contrast(ink, color)));

/** Everything a mood is painted with. Colors move away from the text until it is readable. */
export const skyPalette = ({ moment, weather, colors }: SkyMood) => {
  let { top, base } = colors ?? MOMENT_COLORS[moment];
  if (!colors && (weather === "rain" || weather === "storm")) {
    top = mix(top, GLOOM, 0.4);
    base = mix(base, GLOOM, 0.4);
  }

  const ink: keyof typeof INKS =
    legibility(INKS.dark, top, base) > legibility(INKS.light, top, base) ? "dark" : "light";
  while (legibility(INKS[ink], top, base) < MIN_CONTRAST) {
    const away = ink === "dark" ? "#ffffff" : "#000000";
    top = mix(top, away, 0.1);
    base = mix(base, away, 0.1);
  }

  return {
    ink,
    top,
    base,
    cloud: mix(base, "#ffffff", ink === "dark" ? 0.75 : 0.22),
    shade: ink === "dark" ? mix(base, top, 0.4) : mix(base, "#ffffff", 0.12),
    light: ink === "dark" ? "#fff3c0" : "#f4efd6",
    rain: ink === "dark" ? "#ffffff" : "#8c98c4",
  };
};
