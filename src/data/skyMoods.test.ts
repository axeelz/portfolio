import { expect, test } from "vite-plus/test";

import { contrast } from "../utils/color";
import { INKS, skyPalette } from "./skyMoods";

test("keeps text readable on any pair of colors", () => {
  const samples = ["#000000", "#ffffff", "#808080", "#ff0000", "#00ff00", "#0000ff", "#7a5cff"];

  for (const top of samples) {
    for (const base of samples) {
      const palette = skyPalette({
        moment: "day",
        weather: "clear",
        wind: 0,
        clouds: 0,
        intensity: 0,
        colors: { top, base },
      });
      expect(contrast(INKS[palette.ink], palette.top)).toBeGreaterThanOrEqual(7);
      expect(contrast(INKS[palette.ink], palette.base)).toBeGreaterThanOrEqual(7);
    }
  }
});
