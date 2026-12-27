import type { RefObject } from "react";

import { SparklesIcon, XIcon } from "lucide-react";
import { styled } from "styled-system/jsx";

import type { Sky } from "../data/skyMoods";

import { copy } from "../data/copy";
import { skyPalette } from "../data/skyMoods";

const Coin = styled("span", {
  base: {
    position: "relative",
    flexShrink: 0,
    width: "2.25rem",
    height: "2.25rem",
    overflow: "hidden",
    borderRadius: "50%",
  },
});

const Scene = styled("span", {
  base: {
    position: "absolute",
    inset: 0,
    "@media (prefers-reduced-motion: no-preference)": { animation: "fadeIn 700ms ease" },
  },
});

const Sun = styled("span", {
  base: { position: "absolute", top: "26%", left: "48%", width: "9px", height: "9px" },
});

/** A sky the size of a coin: its gradient and its sun. */
export const SkyCoin = ({ sky }: { sky: Sky }) => {
  const { top, base, accent } = skyPalette(sky.mood);
  return (
    <Coin aria-hidden>
      <Scene key={sky.phrase} style={{ backgroundImage: `linear-gradient(${top}, ${base})` }}>
        <Sun style={{ backgroundColor: accent }} />
      </Scene>
    </Coin>
  );
};

/** Out of the flow, between the location and the time, or under them on a phone. */
const Capsule = styled("div", {
  base: {
    position: "absolute",
    top: "-0.5rem",
    left: "50%",
    display: "flex",
    alignItems: "center",
    width: "max-content",
    maxWidth: "calc(100% - 15rem)",
    height: "2.75rem",
    borderRadius: "var(--radius-full)",
    backgroundColor: "var(--text-color)",
    color: "var(--sheet-color)",
    boxShadow: "0 6px 20px -8px rgba(0, 0, 0, 0.35)",
    translate: "-50% 0",
    transition: "scale 160ms var(--ease-out)",
    _active: { scale: 0.97 },
    _canHover: { _hover: { scale: 1.03 } },
    mdDown: { top: "2.25rem", maxWidth: "100%" },
    "&[data-open=true]": { visibility: "hidden" },
  },
});

const Open = styled("button", {
  base: {
    display: "flex",
    alignItems: "center",
    gap: "0.6rem",
    minWidth: 0,
    height: "100%",
    padding: "0 1rem 0 0.25rem",
    border: "none",
    borderRadius: "inherit",
    backgroundColor: "transparent",
    color: "inherit",
    font: "inherit",
    textAlign: "left",
    cursor: "pointer",
    "& svg": { flexShrink: 0, marginLeft: "0.2rem" },
  },
});

const Lines = styled("span", {
  base: {
    display: "grid",
    minWidth: 0,
    lineHeight: 1.25,
    "& > *": { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
    "& > :first-child": { fontSize: "0.6875rem", opacity: 0.7 },
    "& > :last-child": { fontSize: "0.9375rem", fontWeight: 600 },
  },
});

const Clear = styled("button", {
  base: {
    display: "grid",
    flexShrink: 0,
    placeItems: "center",
    width: "2.25rem",
    height: "2.25rem",
    marginRight: "0.25rem",
    border: "none",
    borderRadius: "50%",
    backgroundColor: "color-mix(in srgb, currentColor 16%, transparent)",
    color: "inherit",
    cursor: "pointer",
  },
});

interface SkyCapsuleProps {
  ref: RefObject<HTMLDivElement | null>;
  panelId: string;
  isOpen: boolean;
  status: string;
  sky: Sky | null;
  /** The example shown off while no sky is on. */
  teaser: Sky;
  onClear: () => void;
}

/** The folded state of the panel: an invitation, then the name of the sky on show. */
const SkyCapsule = ({ ref, panelId, isOpen, status, sky, teaser, onClear }: SkyCapsuleProps) => (
  <Capsule ref={ref} data-open={isOpen}>
    <Open type="button" popoverTarget={panelId}>
      <SkyCoin sky={sky ?? teaser} />
      <Lines>
        <span>{status}</span>
        <span>{sky?.phrase ?? copy.sky.open}</span>
      </Lines>
      {!sky && <SparklesIcon size={16} aria-hidden />}
    </Open>
    {sky && (
      <Clear type="button" aria-label={copy.sky.clear} onClick={onClear}>
        <XIcon size={15} aria-hidden />
      </Clear>
    )}
  </Capsule>
);

export default SkyCapsule;
