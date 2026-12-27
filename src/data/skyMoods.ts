import type { SkyMood } from "../../worker/sky";

import { contrast, mix } from "../utils/color";

export type { SkyMood };

export interface Sky {
  phrase: string;
  mood: SkyMood;
}

/** Answers the model really gave, kept so they show at once and cost nothing. */
export const SKY_EXAMPLES: Sky[] = [
  {
    phrase: "matcha latte",
    mood: {
      moment: "day",
      weather: "clear",
      top: "#a8c69f",
      base: "#f5f5dc",
      accent: "#77a672",
      wind: "calm",
      clouds: "few",
      intensity: "none",
    },
  },
  {
    phrase: "Blade Runner",
    mood: {
      moment: "dusk",
      weather: "rain",
      top: "#1a0a1a",
      base: "#3d1225",
      accent: "#ff0055",
      wind: "gale",
      clouds: "many",
      intensity: "heavy",
    },
  },
  {
    phrase: "Sunday morning",
    mood: {
      moment: "dawn",
      weather: "clear",
      top: "#ffecd2",
      base: "#ff9a8b",
      accent: "#ffffff",
      wind: "calm",
      clouds: "few",
      intensity: "none",
    },
  },
  {
    phrase: "the Matrix",
    mood: {
      moment: "night",
      weather: "rain",
      top: "#050a05",
      base: "#0a1a0a",
      accent: "#00ff41",
      wind: "calm",
      clouds: "none",
      intensity: "heavy",
    },
  },
  {
    phrase: "spring in Kyoto",
    mood: {
      moment: "dawn",
      weather: "snow",
      top: "#4a3b52",
      base: "#f8c8dc",
      accent: "#ffb7c5",
      wind: "calm",
      clouds: "few",
      intensity: "light",
    },
  },
  {
    phrase: "prod is on fire",
    mood: {
      moment: "dusk",
      weather: "storm",
      top: "#2b0505",
      base: "#7a0d0d",
      accent: "#ff4500",
      wind: "gale",
      clouds: "many",
      intensity: "heavy",
    },
  },
  {
    phrase: "strawberry milk",
    mood: {
      moment: "dawn",
      weather: "clear",
      top: "#ffb7c5",
      base: "#fff0f5",
      accent: "#ff69b4",
      wind: "calm",
      clouds: "few",
      intensity: "none",
    },
  },
  {
    phrase: "northern lights",
    mood: {
      moment: "night",
      weather: "clear",
      top: "#050a1a",
      base: "#1b2a4e",
      accent: "#00ffcc",
      wind: "calm",
      clouds: "none",
      intensity: "none",
    },
  },
  {
    phrase: "end of summer",
    mood: {
      moment: "dusk",
      weather: "clear",
      top: "#4a2c40",
      base: "#ff9e7d",
      accent: "#ffcc33",
      wind: "calm",
      clouds: "few",
      intensity: "none",
    },
  },
  {
    phrase: "midnight storm",
    mood: {
      moment: "night",
      weather: "storm",
      top: "#05051a",
      base: "#1a1a3a",
      accent: "#7df9ff",
      wind: "gale",
      clouds: "many",
      intensity: "heavy",
    },
  },
  {
    phrase: "Dune",
    mood: {
      moment: "dusk",
      weather: "clear",
      top: "#c27e3a",
      base: "#e8b471",
      accent: "#ffcc33",
      wind: "gale",
      clouds: "none",
      intensity: "none",
    },
  },
  {
    phrase: "first snow",
    mood: {
      moment: "dawn",
      weather: "snow",
      top: "#4a5d7e",
      base: "#e2d1c3",
      accent: "#ffffff",
      wind: "calm",
      clouds: "many",
      intensity: "light",
    },
  },
];

/** Must match the text colors of the hero. */
const INKS = { dark: "#1a1a1f", light: "#f2f2f4" };
const MIN_CONTRAST = 4.5;

/** The lowest contrast of an ink along a gradient. */
const legibility = (ink: string, top: string, base: string) =>
  Math.min(...[top, mix(top, base, 0.5), base].map((color) => contrast(ink, color)));

/** What a mood is painted with. Text must stay readable on it, and most of it sits on the base. */
export const skyPalette = ({ accent, ...colors }: Pick<SkyMood, "top" | "base" | "accent">) => {
  let { top, base } = colors;
  const ink: keyof typeof INKS =
    contrast(INKS.dark, base) > contrast(INKS.light, base) ? "dark" : "light";

  while (contrast(INKS[ink], base) < MIN_CONTRAST + 0.5) {
    base = mix(base, ink === "dark" ? "#ffffff" : "#000000", 0.1);
  }
  // Blending into the base keeps the hues alive, where black or white would muddy them
  while (legibility(INKS[ink], top, base) < MIN_CONTRAST) top = mix(top, base, 0.1);

  return {
    ink,
    top,
    base,
    accent,
    dimAccent: mix(base, accent, 0.65),
    cloud: mix(base, "#ffffff", ink === "dark" ? 0.75 : 0.22),
    shade: ink === "dark" ? mix(base, top, 0.4) : mix(base, "#ffffff", 0.12),
  };
};
