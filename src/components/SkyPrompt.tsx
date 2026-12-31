import { useMutation } from "@tanstack/react-query";
import { ArrowUpIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import type { Sky, SkyMood } from "../data/skyMoods";

import { MAX_PHRASE_LENGTH } from "../../worker/sky";
import { copy } from "../data/copy";
import { SKY_EXAMPLES } from "../data/skyMoods";
import useMediaQuery from "../hooks/useMediaQuery";
import { fetchSky, SkyQuotaError } from "../utils/fetch";
import SkyCapsule, { SkyCoin } from "./SkyCapsule";

const ROTATE_MS = 3500;

const folded = {
  clipPath: "inset(0 calc(50% - var(--fold-width) / 2) calc(100% - 2.75rem) round 1.375rem)",
};

const Panel = styled("div", {
  base: {
    position: "fixed",
    inset: "0.5rem 0 auto",
    mdDown: { top: "3.25rem" },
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
    "@supports not selector(:popover-open)": { display: "none" },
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
    _placeholder: { color: "currentColor", opacity: 0.6, fontWeight: 500 },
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

const Line = styled("div", {
  base: {
    display: "flex",
    justifyContent: "safe center",
    gap: "0.4rem",
    height: "2.5rem",
    minWidth: 0,
    marginInline: "-0.5rem",
    paddingInline: "1rem",
    overflowX: "auto",
    overscrollBehaviorX: "contain",
    scrollbarWidth: "none",
    maskImage: "linear-gradient(to right, transparent, #000 1rem calc(100% - 2rem), transparent)",
  },
});

const chip = css.raw({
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
});

const Example = styled("button", {
  base: {
    ...chip,
    "--coin-size": "1.25rem",
    cursor: "pointer",
    transition: "scale 160ms var(--ease-out), background-color 200ms ease",
    _active: { scale: 0.97 },
    _canHover: {
      _hover: { backgroundColor: "color-mix(in srgb, currentColor 24%, transparent)" },
    },
    _focusVisible: { outlineOffset: "-2px" },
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

interface SkyPromptProps {
  sky: Sky | null;
  onChange: (sky: Sky | null) => void;
}

const SkyPrompt = ({ sky, onChange }: SkyPromptProps) => {
  const panelId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const capsuleRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const supportsHover = useMediaQuery("(hover: hover)");
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [phrase, setPhrase] = useState("");
  const [draft, setDraft] = useState<Partial<SkyMood>>({});
  const [teaserIndex, setTeaserIndex] = useState(0);
  const teaser = SKY_EXAMPLES[teaserIndex % SKY_EXAMPLES.length];

  useEffect(() => {
    if (reducedMotion) return;
    const interval = window.setInterval(() => setTeaserIndex((index) => index + 1), ROTATE_MS);
    return () => window.clearInterval(interval);
  }, [reducedMotion]);

  const show = (next: Sky) => {
    onChange(next);
    // Waits for the new capsule width, which the panel folds to
    requestAnimationFrame(() => panelRef.current?.hidePopover());
  };

  const { mutate, reset, isPending, error } = useMutation({
    mutationFn: (words: string) => fetchSky(words, setDraft),
    // Fails at once when offline, instead of waiting for the network
    networkMode: "always",
    onMutate: () => setDraft({}),
    onSuccess: (painted) => {
      setPhrase("");
      show(painted);
      void window.umami?.track("sky-painted");
    },
  });

  const getNotice = () => {
    if (isPending) return copy.sky.painting;
    if (error) return error instanceof SkyQuotaError ? copy.sky.spent : copy.sky.failed;
  };

  return (
    <>
      <SkyCapsule
        ref={capsuleRef}
        panelId={panelId}
        isPending={isPending}
        notice={getNotice()}
        sky={sky}
        teaser={teaser}
        onClear={() => {
          reset();
          onChange(null);
        }}
      />
      <Panel
        ref={panelRef}
        id={panelId}
        popover="auto"
        onBeforeToggle={(event) =>
          event.currentTarget.style.setProperty(
            "--fold-width",
            `${capsuleRef.current?.offsetWidth}px`,
          )
        }
        onToggle={(event) => {
          // A phone would cover the examples with its keyboard
          if (event.newState === "open" && supportsHover) inputRef.current?.focus();
        }}
      >
        <Form
          aria-busy={isPending}
          onSubmit={(event) => {
            event.preventDefault();
            mutate(phrase.trim());
            if (!supportsHover) inputRef.current?.blur();
          }}
        >
          <SkyCoin sky={sky ?? teaser} />
          <Field>
            <Status role="status">{getNotice() ?? copy.sky.input}</Status>
            <Input
              ref={inputRef}
              aria-label={copy.sky.input}
              value={phrase}
              placeholder={copy.sky.ideas[teaserIndex % copy.sky.ideas.length]}
              maxLength={MAX_PHRASE_LENGTH}
              readOnly={isPending}
              enterKeyHint="go"
              autoComplete="off"
              onChange={(event) => setPhrase(event.target.value)}
            />
          </Field>
          <Action disabled={isPending || !phrase.trim()} aria-label={copy.sky.submit}>
            <ArrowUpIcon size={18} aria-hidden />
          </Action>
        </Form>
        {isPending ? (
          <Choices draft={draft} />
        ) : (
          <Line>
            {SKY_EXAMPLES.map((example) => (
              <Example
                key={example.phrase}
                type="button"
                onClick={() => {
                  reset();
                  show(example);
                  void window.umami?.track("sky-example", { phrase: example.phrase });
                }}
              >
                <SkyCoin sky={example} />
                {example.phrase}
              </Example>
            ))}
          </Line>
        )}
      </Panel>
    </>
  );
};

export default SkyPrompt;
