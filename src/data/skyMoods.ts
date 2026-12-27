import type { SkyMood } from "../../worker/sky";

import { contrast, mix } from "../utils/color";

export type { SkyMood };

export interface Sky {
  phrase: string;
  mood: SkyMood;
}

// Real answers from the model, kept so they show at once and cost nothing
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
    phrase: "my code just passed review",
    mood: {
      moment: "day",
      weather: "clear",
      top: "#001a33",
      base: "#00ff95",
      accent: "#ffffff",
      wind: "calm",
      clouds: "none",
      intensity: "none",
    },
  },
  {
    phrase: "lazy Sunday morning",
    mood: {
      moment: "dawn",
      weather: "clear",
      top: "#ffafbd",
      base: "#ffc3a0",
      accent: "#fff9ae",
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
    phrase: "strawberry milkshake",
    mood: {
      moment: "day",
      weather: "clear",
      top: "#ffb7c5",
      base: "#fff0f5",
      accent: "#ffffff",
      wind: "calm",
      clouds: "few",
      intensity: "none",
    },
  },
  {
    phrase: "production is on fire",
    mood: {
      moment: "dusk",
      weather: "storm",
      top: "#4a0e0e",
      base: "#ff4500",
      accent: "#ffcc00",
      wind: "gale",
      clouds: "many",
      intensity: "heavy",
    },
  },
  {
    phrase: "cherry blossoms in Kyoto",
    mood: {
      moment: "dusk",
      weather: "snow",
      top: "#4b2c5e",
      base: "#ffb7c5",
      accent: "#ffefff",
      wind: "calm",
      clouds: "few",
      intensity: "light",
    },
  },
  {
    phrase: "storm at midnight",
    mood: {
      moment: "night",
      weather: "storm",
      top: "#0a0a1a",
      base: "#1a1a2e",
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
    phrase: "Monday, no umbrella",
    mood: {
      moment: "day",
      weather: "rain",
      top: "#2c3e50",
      base: "#4b6584",
      accent: "#bdc3c7",
      wind: "gale",
      clouds: "many",
      intensity: "heavy",
    },
  },
  {
    phrase: "last day of summer",
    mood: {
      moment: "dusk",
      weather: "clear",
      top: "#4a2c5a",
      base: "#ff9a8b",
      accent: "#ffdb58",
      wind: "calm",
      clouds: "few",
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
  {
    phrase: "a disco in the jungle",
    mood: {
      moment: "night",
      weather: "clear",
      top: "#1a0033",
      base: "#4b0082",
      accent: "#ff00ff",
      wind: "calm",
      clouds: "few",
      intensity: "none",
    },
  },
  {
    phrase: "a jazz bar at 2am",
    mood: {
      moment: "night",
      weather: "clear",
      top: "#0a0514",
      base: "#2d1b33",
      accent: "#ffaa00",
      wind: "calm",
      clouds: "none",
      intensity: "none",
    },
  },
];

// Same text colors as the ink variants of the hero
export const INKS = { dark: "#1a1a1f", light: "#f2f2f4" };
const MIN_CONTRAST = 4.5;
const LAST_BAND = 10;

const gradient = (top: string, base: string) =>
  Array.from({ length: LAST_BAND + 1 }, (_, band) => mix(top, base, band / LAST_BAND));

export const skyPalette = ({ accent, ...colors }: Pick<SkyMood, "top" | "base" | "accent">) => {
  let { top, base } = colors;
  const ink: keyof typeof INKS =
    contrast(INKS.dark, base) > contrast(INKS.light, base) ? "dark" : "light";
  const isReadable = (color: string) => contrast(INKS[ink], color) >= MIN_CONTRAST;

  while (contrast(INKS[ink], base) < MIN_CONTRAST + 0.5) {
    base = mix(base, ink === "dark" ? "#ffffff" : "#000000", 0.1);
  }
  // Blending into the base keeps the hues alive, where black or white would muddy them
  while (!gradient(top, base).every(isReadable)) top = mix(top, base, 0.1);

  return {
    ink,
    base,
    accent,
    bands: gradient(top, base),
    dimAccent: mix(base, accent, 0.65),
    cloud: mix(base, "#ffffff", ink === "dark" ? 0.75 : 0.22),
    shade: ink === "dark" ? mix(base, top, 0.4) : mix(base, "#ffffff", 0.12),
  };
};
