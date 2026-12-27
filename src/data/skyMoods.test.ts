import { expect, test } from "vite-plus/test";

import { contrast } from "../utils/color";
import { skyPalette } from "./skyMoods";

test("keeps text readable on any pair of colors", () => {
  const inks = { dark: "#1a1a1f", light: "#f2f2f4" };
  const samples = ["#000000", "#ffffff", "#808080", "#ff0000", "#00ff00", "#0000ff", "#7a5cff"];

  for (const top of samples) {
    for (const base of samples) {
      const palette = skyPalette({ top, base, accent: "#ffffff" });
      expect(contrast(inks[palette.ink], palette.top)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(inks[palette.ink], palette.base)).toBeGreaterThanOrEqual(4.5);
    }
  }
});
