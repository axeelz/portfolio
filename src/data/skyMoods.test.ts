import { expect, test } from "vite-plus/test";

import { contrast } from "../utils/color";
import { INKS, skyPalette } from "./skyMoods";

test("keeps text readable on any pair of colors", () => {
  const samples = ["#000000", "#ffffff", "#808080", "#ff0000", "#00ff00", "#0000ff", "#ff00ff"];

  for (const top of samples) {
    for (const base of samples) {
      const { ink, bands } = skyPalette({ top, base, accent: "#ffffff" });
      const lowest = Math.min(...bands.map((band) => contrast(INKS[ink], band)));
      expect(lowest, `${top} to ${base}`).toBeGreaterThanOrEqual(4.5);
    }
  }
});
