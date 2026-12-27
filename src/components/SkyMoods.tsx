import { XIcon } from "lucide-react";
import { useRef } from "react";
import { styled } from "styled-system/jsx";

import { copy } from "../data/copy";
import { SKY_PRESETS, skyPalette, type SkyMood } from "../data/skyMoods";

const Row = styled("div", {
  base: {
    display: "flex",
    gap: "0.4rem",
    "@media (prefers-reduced-motion: no-preference)": {
      animation: "fadeIn 700ms ease-out 300ms both",
    },
  },
});

const Pill = styled("button", {
  base: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "0.6rem",
    minWidth: "2.75rem",
    height: "2.75rem",
    padding: 0,
    border: "none",
    borderRadius: "var(--radius-full)",
    backgroundColor: "color-mix(in srgb, var(--text-color) 9%, transparent)",
    color: "var(--text-color)",
    font: "inherit",
    fontSize: "0.9375rem",
    fontWeight: 500,
    whiteSpace: "nowrap",
    cursor: "pointer",
    transition: "scale 160ms var(--ease-out)",
    _active: { scale: 0.97 },
    _canHover: {
      _hover: { backgroundColor: "color-mix(in srgb, var(--text-color) 16%, transparent)" },
    },
  },
});

/** A glimpse of the sky the next click leads to. */
const Swatch = styled("span", {
  base: {
    width: "1.75rem",
    height: "1.75rem",
    borderRadius: "50%",
    boxShadow: "inset 0 0 0 1px var(--border-color)",
  },
});

const Label = styled("span", {
  base: {
    "@media (prefers-reduced-motion: no-preference)": { animation: "rise 250ms var(--ease-out)" },
  },
});

interface SkyMoodsProps {
  mood: SkyMood | null;
  onChange: (mood: SkyMood | null) => void;
}

const SkyMoods = ({ mood, onChange }: SkyMoodsProps) => {
  const changeRef = useRef<HTMLButtonElement>(null);
  const index = SKY_PRESETS.findIndex((preset) => preset.mood === mood);
  const label = SKY_PRESETS[index]?.label;
  const next = SKY_PRESETS[(index + 1) % SKY_PRESETS.length].mood;
  const { top, base } = skyPalette(next);

  const reset = () => {
    onChange(null);
    // The reset button is about to disappear with the focus it holds.
    changeRef.current?.focus();
  };

  return (
    <Row>
      <Pill
        ref={changeRef}
        type="button"
        aria-label={label && `${copy.sky.change}: ${label}`}
        onClick={() => onChange(next)}
        paddingInline="0.5rem 1.1rem"
      >
        <Swatch style={{ backgroundImage: `linear-gradient(${top}, ${base})` }} />
        <Label key={label}>{label ?? copy.sky.change}</Label>
      </Pill>
      {mood && (
        <Pill type="button" aria-label={copy.sky.reset} onClick={reset}>
          <XIcon size={16} aria-hidden />
        </Pill>
      )}
    </Row>
  );
};

export default SkyMoods;
