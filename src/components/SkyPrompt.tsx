import { useMutation } from "@tanstack/react-query";
import { ArrowUpIcon, XIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { styled } from "styled-system/jsx";

import type { Sky, SkyMood } from "../data/skyMoods";

import { copy } from "../data/copy";
import { SKY_EXAMPLES, skyPalette } from "../data/skyMoods";
import useMediaQuery from "../hooks/useMediaQuery";
import { fetchSky, SkyQuotaError } from "../utils/fetch";
import SkyCapsule, { SkyCoin } from "./SkyCapsule";

const ROTATE_MS = 3500;
const SLOW_MS = 4500;
const VISIBLE_EXAMPLES = 3;

const folded = {
  clipPath:
    "inset(0 calc(50% - var(--fold-width, 12rem) / 2) calc(100% - var(--fold-height, 2.75rem)) round 1.375rem)",
};

/** Unfolds from the capsule, in the sky, and never pushes the page around. */
const Panel = styled("div", {
  base: {
    position: "absolute",
    inset: "var(--panel-top, 0) 0 auto",
    gap: "0.25rem",
    width: "min(100vw - 2 * var(--gutter), 29rem)",
    margin: "0 auto",
    padding: "0.5rem",
    border: "none",
    borderRadius: "1.875rem",
    backgroundColor: "var(--text-color)",
    color: "var(--sheet-color)",
    fontSize: "1rem",
    transition:
      "clip-path 420ms cubic-bezier(0.3, 1.25, 0.4, 1), display 420ms allow-discrete, overlay 420ms allow-discrete",
    ...folded,
    "& > *": { opacity: 0, transition: "opacity 200ms ease" },
    "&:popover-open": {
      display: "grid",
      clipPath: "inset(0 0 0 0 round 1.875rem)",
      "& > *": { opacity: 1, transitionDelay: "80ms" },
      "@starting-style": { ...folded, "& > *": { opacity: 0 } },
    },
    "& :focus-visible": { outlineColor: "currentColor" },
    "@media (prefers-reduced-motion: reduce)": {
      transition: "none",
      "& > *": { transition: "none" },
    },
  },
});

const Form = styled("form", {
  base: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
    height: "2.75rem",
  },
});

const Field = styled("label", {
  base: { display: "grid", flex: 1, minWidth: 0, cursor: "text", lineHeight: 1.3 },
});

const Status = styled("span", {
  base: {
    overflow: "hidden",
    color: "color-mix(in srgb, currentColor 72%, transparent)",
    fontSize: "0.75rem",
    fontWeight: 500,
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
});

const Input = styled("input", {
  base: {
    width: "100%",
    padding: 0,
    border: "none",
    outline: "none",
    backgroundColor: "transparent",
    color: "inherit",
    font: "inherit",
    fontWeight: 600,
    textOverflow: "ellipsis",
    _placeholder: { color: "currentColor", opacity: 0.5, fontWeight: 500 },
    _selection: { backgroundColor: "var(--sheet-color)", color: "var(--text-color)" },
  },
});

const Action = styled("button", {
  base: {
    display: "grid",
    flexShrink: 0,
    placeItems: "center",
    width: "2.75rem",
    height: "2.75rem",
    border: "none",
    borderRadius: "50%",
    backgroundColor: "var(--sheet-color)",
    color: "var(--text-color)",
    cursor: "pointer",
    transition: "scale 160ms var(--ease-out), opacity 200ms ease",
    _active: { scale: 0.94 },
    _disabled: { opacity: 0.25, cursor: "default" },
  },
});

/** Examples, or what the model is deciding: always one line, so the panel never moves. */
const Line = styled("div", {
  base: {
    display: "flex",
    justifyContent: "center",
    gap: "0.4rem",
    height: "2.5rem",
    minWidth: 0,
  },
});

const chip = {
  display: "inline-flex",
  flexShrink: 0,
  alignItems: "center",
  gap: "0.45rem",
  height: "100%",
  padding: "0 0.85rem 0 0.5rem",
  border: "none",
  borderRadius: "var(--radius-full)",
  backgroundColor: "color-mix(in srgb, currentColor 13%, transparent)",
  color: "inherit",
  font: "inherit",
  fontSize: "0.875rem",
  fontWeight: 500,
  whiteSpace: "nowrap",
} as const;

const Example = styled("button", {
  base: {
    ...chip,
    cursor: "pointer",
    transition: "scale 160ms var(--ease-out), background-color 200ms ease",
    _active: { scale: 0.97 },
    _canHover: {
      _hover: { backgroundColor: "color-mix(in srgb, currentColor 24%, transparent)" },
    },
    mdDown: { "&:nth-child(3)": { display: "none" } },
    "& > *": {
      "@media (prefers-reduced-motion: no-preference)": { animation: "fadeIn 400ms ease-out" },
    },
  },
});

const Choice = styled("span", {
  base: {
    ...chip,
    paddingInline: "0.75rem",
    "@media (prefers-reduced-motion: no-preference)": { animation: "rise 300ms var(--ease-out)" },
  },
});

const Dot = styled("span", {
  base: {
    flexShrink: 0,
    width: "1.25rem",
    height: "1.25rem",
    borderRadius: "50%",
    boxShadow: "inset 0 0 0 1px color-mix(in srgb, currentColor 25%, transparent)",
    transition: "background-color 300ms ease",
    "&[data-waiting=true]": {
      backgroundColor: "color-mix(in srgb, currentColor 25%, transparent)",
      "@media (prefers-reduced-motion: no-preference)": {
        animation: "breathe 1.2s ease-in-out infinite",
      },
    },
  },
});

const skyGradient = (mood: SkyMood) => {
  const { top, base } = skyPalette(mood);
  return `linear-gradient(${top}, ${base})`;
};

/** The model's decisions as they come, colors first shown as empty dots. */
const Choices = ({ draft }: { draft: Partial<SkyMood> }) => (
  <Line aria-hidden>
    <Choice>
      {[draft.top, draft.base, draft.accent].map((color, index) => (
        <Dot key={index} data-waiting={!color} style={{ backgroundColor: color }} />
      ))}
    </Choice>
    {[draft.moment, draft.weather, draft.wind].map(
      (choice) => choice && <Choice key={choice}>{choice}</Choice>,
    )}
  </Line>
);

/** Swaps one of the visible examples for the next one in the list. */
const renewSlot = (slots: number[], slot: number) =>
  slots.map((position, index) => (index === slot ? Math.max(...slots) + 1 : position));

interface SkyPromptProps {
  sky: Sky | null;
  draft: Partial<SkyMood> | null;
  onDraft: (draft: Partial<SkyMood> | null) => void;
  onChange: (sky: Sky | null) => void;
}

/** Paints the visitor's own words with a model, or shows examples it painted earlier. */
const SkyPrompt = ({ sky, draft, onDraft, onChange }: SkyPromptProps) => {
  const panelId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const capsuleRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const supportsHover = useMediaQuery("(hover: hover)");
  const [phrase, setPhrase] = useState("");
  const [isEngaged, setIsEngaged] = useState(false);
  const [isSlow, setIsSlow] = useState(false);
  const [slots, setSlots] = useState(() => Array.from({ length: VISIBLE_EXAMPLES }, (_, i) => i));

  const { mutate, reset, isPending, error } = useMutation({
    mutationFn: (words: string) => fetchSky(words, onDraft),
    onMutate: () => onDraft({}),
    onSuccess: onChange,
    onSettled: () => onDraft(null),
  });
  const isSpent = error instanceof SkyQuotaError;
  const isShown = sky !== null && phrase === sky.phrase;

  const [teaserIndex, setTeaserIndex] = useState(0);
  const teaser = SKY_EXAMPLES[teaserIndex % SKY_EXAMPLES.length];
  useEffect(() => {
    if (isOpen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = window.setInterval(() => setTeaserIndex((index) => index + 1), ROTATE_MS);
    return () => window.clearInterval(interval);
  }, [isOpen]);

  /** Lays the panel over the capsule, and folds it to the same size. */
  const placePanel = () => {
    const capsule = capsuleRef.current;
    const panel = panelRef.current;
    if (!capsule || !panel) return;

    const { top } = capsule.getBoundingClientRect();
    panel.style.setProperty("--panel-top", `${top + window.scrollY}px`);
    panel.style.setProperty("--fold-width", `${capsule.offsetWidth}px`);
    panel.style.setProperty("--fold-height", `${capsule.offsetHeight}px`);
  };

  const isRotating = isOpen && !isEngaged && !isPending;
  useEffect(() => {
    if (!isRotating || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let turn = 0;
    const interval = window.setInterval(() => {
      const slot = turn++ % VISIBLE_EXAMPLES;
      setSlots((current) => renewSlot(current, slot));
    }, ROTATE_MS);
    return () => window.clearInterval(interval);
  }, [isRotating]);

  useEffect(() => {
    if (!isPending) return;
    const timeout = window.setTimeout(() => setIsSlow(true), SLOW_MS);
    return () => {
      window.clearTimeout(timeout);
      setIsSlow(false);
    };
  }, [isPending]);

  const getStatus = () => {
    if (isPending) return isSlow ? copy.sky.slow : copy.sky.painting;
    if (isShown) return SKY_EXAMPLES.includes(sky) ? copy.sky.example : copy.sky.painted;
    if (isSpent) return copy.sky.spent;
    return error ? copy.sky.failed : copy.sky.idle;
  };

  const showExample = (example: Sky, slot: number) => {
    if (!isSpent) reset();
    setPhrase(example.phrase);
    onChange(example);
    setSlots(renewSlot(slots, slot));
  };

  const clear = () => {
    setPhrase("");
    onChange(null);
  };

  const canClear = isShown || (sky !== null && !phrase);
  const submit = () => {
    if (isPending) return;
    if (canClear) clear();
    else if (phrase.trim()) {
      mutate(phrase.trim(), {
        onSuccess: ({ phrase: painted }) => {
          setPhrase(painted);
          // Leaves the whole sky to look at, once the capsule has its new name
          requestAnimationFrame(() => panelRef.current?.hidePopover());
        },
      });
      inputRef.current?.blur();
    } else {
      inputRef.current?.focus();
    }
  };

  return (
    <>
      <SkyCapsule
        ref={capsuleRef}
        panelId={panelId}
        isOpen={isOpen}
        status={isPending || sky || error ? getStatus() : copy.sky.hint}
        sky={sky}
        teaser={teaser}
        onClear={clear}
      />
      <Panel
        ref={panelRef}
        id={panelId}
        popover="auto"
        onBeforeToggle={placePanel}
        onToggle={(event) => {
          const opens = event.newState === "open";
          setIsOpen(opens);
          if (opens) setSlots(slots.map((_, slot) => teaserIndex + slot));
          // A phone would cover the examples with its keyboard
          if (opens && supportsHover) inputRef.current?.focus();
        }}
      >
        <Form
          aria-busy={isPending}
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <SkyCoin sky={sky ?? teaser} />
          <Field>
            <Status role="status">{getStatus()}</Status>
            <Input
              ref={inputRef}
              value={phrase}
              placeholder={copy.sky.placeholder}
              maxLength={80}
              readOnly={isPending || isSpent}
              enterKeyHint="go"
              autoComplete="off"
              onChange={(event) => {
                setPhrase(event.target.value);
                reset();
              }}
            />
          </Field>
          <Action
            disabled={isPending || (isSpent && !canClear)}
            aria-label={canClear ? copy.sky.clear : copy.sky.submit}
          >
            {canClear ? <XIcon size={18} aria-hidden /> : <ArrowUpIcon size={18} aria-hidden />}
          </Action>
        </Form>
        {draft ? (
          <Choices draft={draft} />
        ) : (
          <Line
            onFocus={() => setIsEngaged(true)}
            onBlur={() => setIsEngaged(false)}
            onPointerEnter={() => setIsEngaged(true)}
            onPointerLeave={() => setIsEngaged(false)}
          >
            {slots.map((position, slot) => {
              const example = SKY_EXAMPLES[position % SKY_EXAMPLES.length];
              return (
                <Example key={slot} type="button" onClick={() => showExample(example, slot)}>
                  <Dot
                    key={`dot-${position}`}
                    aria-hidden
                    style={{ backgroundImage: skyGradient(example.mood) }}
                  />
                  <span key={position}>{example.phrase}</span>
                </Example>
              );
            })}
          </Line>
        )}
      </Panel>
    </>
  );
};

export default SkyPrompt;
