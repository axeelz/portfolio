const channels = (hex: string) =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

/** Blends two #rrggbb colors, from 0, all `from`, to 1, all `to`. */
export const mix = (from: string, to: string, amount: number) => {
  const target = channels(to);
  const blended = channels(from).map((value, index) =>
    Math.round(value + (target[index] - value) * amount)
      .toString(16)
      .padStart(2, "0"),
  );
  return `#${blended.join("")}`;
};

const luminance = (hex: string) => {
  const [red, green, blue] = channels(hex).map((value) => {
    const share = value / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

/** WCAG contrast ratio, from 1 to 21. */
export const contrast = (first: string, second: string) => {
  const [dark, light] = [luminance(first), luminance(second)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
};
