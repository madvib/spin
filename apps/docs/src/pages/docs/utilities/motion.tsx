import { createSignal, For, Show, type JSX } from "solid-js";
import { animate, cx, ui } from "@spinjs/spinnaret/runtime";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { button } from "minimal-ui/primitives";
import { tokens } from "minimal-ui/tokens";
import { motionGuide } from "./motion-guide.ts";

const TRANSITION_FRAME = ui({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: tokens.spacing[3],
  marginBlock: tokens.spacing[4],
  padding: tokens.spacing[4],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
});

function toggleButton(active: boolean): string {
  return cx(
    button({ tone: "bare" }),
    ui({
      borderRadius: tokens.radius.md,
      borderWidth: tokens.border.width,
      borderStyle: "solid",
      borderColor: active ? tokens.color.primary : tokens.color.border_control,
      backgroundColor: active ? tokens.color.primary : tokens.color.surface_raised,
      color: active ? tokens.color.on_primary : tokens.color.text,
      paddingInline: tokens.spacing[4],
      paddingBlock: tokens.spacing[2],
      transitionProperty: "colors",
      transitionDuration: tokens.motion.duration.fast,
      transitionTimingFunction: tokens.motion.easing.standard,
    }),
  );
}

function StateTransitionPreview(): JSX.Element {
  const [active, setActive] = createSignal(true);
  return (
    <div role="group" aria-label="Interactive transition preview" class={TRANSITION_FRAME}>
      <button
        type="button"
        class={toggleButton(active())}
        onClick={() => setActive((value) => !value)}
      >
        {active() ? "Notifications enabled" : "Enable notifications"}
      </button>
    </div>
  );
}

const ANIMATION_NAMES = ["fade-in", "slide-up", "ping", "pulse", "spin"] as const;
type AnimationName = (typeof ANIMATION_NAMES)[number];

// Every demoed keyframe stays a static call so the build emits each block.
const ANIMATION_CLASS: Readonly<Record<AnimationName, string>> = {
  "fade-in": ui({
    animation: animate(
      "fade-in",
      tokens.motion.duration.base,
      tokens.motion.easing.decelerate,
      1,
    ),
  }),
  "slide-up": ui({
    animation: animate(
      "slide-up",
      tokens.motion.duration.base,
      tokens.motion.easing.decelerate,
      1,
    ),
  }),
  ping: ui({
    animation: animate(
      "ping",
      tokens.motion.duration.loop,
      tokens.motion.easing.linear,
    ),
  }),
  pulse: ui({
    animation: animate(
      "pulse",
      tokens.motion.duration.loop,
      tokens.motion.easing.standard,
    ),
  }),
  spin: ui({
    animation: animate(
      "spin",
      tokens.motion.duration.loop,
      tokens.motion.easing.linear,
    ),
  }),
};

const ANIMATION_FRAME = ui({
  display: "grid",
  gap: tokens.spacing[3],
  marginBlock: tokens.spacing[4],
  padding: tokens.spacing[4],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
});
const ANIMATION_CONTROLS = ui({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: tokens.spacing[2],
});
const ANIMATION_STAGE = ui({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  minHeight: tokens.spacing[36],
  padding: tokens.spacing[4],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
});
const ANIMATION_TILE = ui({
  width: tokens.spacing[16],
  height: tokens.spacing[16],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.primary,
  boxShadow: tokens.shadow.sm,
});
const ANIMATION_CAPTION = ui({
  textStyle: "code",
  color: tokens.color.text_muted,
});

function AnimationPreview(): JSX.Element {
  const [active, setActive] = createSignal<AnimationName>("fade-in");
  const [replayKey, setReplayKey] = createSignal(0);
  const play = (name: AnimationName): void => {
    setActive(name);
    setReplayKey((key) => key + 1);
  };

  return (
    <div role="group" aria-label="Animation preview" class={ANIMATION_FRAME}>
      <div role="group" aria-label="Animation controls" class={ANIMATION_CONTROLS}>
        <For each={ANIMATION_NAMES}>
          {(name) => (
            <button
              type="button"
              aria-pressed={active() === name}
              class={cx(
                active() === name
                  ? button({ tone: "primary", size: "sm" })
                  : button({ tone: "secondary", size: "sm" }),
                ui({ textStyle: "code" }),
              )}
              onClick={() => play(name)}
            >
              {name}
            </button>
          )}
        </For>
        <button
          type="button"
          class={button({ tone: "secondary", size: "sm" })}
          onClick={() => setReplayKey((key) => key + 1)}
        >
          Replay
        </button>
      </div>
      <div class={ANIMATION_STAGE}>
        <For each={[replayKey()]}>
          {() => (
            <div
              aria-hidden="true"
              class={cx(ANIMATION_TILE, ANIMATION_CLASS[active()])}
            />
          )}
        </For>
      </div>
      <code class={ANIMATION_CAPTION}>{active()}</code>
    </div>
  );
}

export default function StylingMotion(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Motion"
        lede="Durations, easing, and named animations from the theme, with reduced-motion protection."
      />
      <For each={motionGuide}>
        {(section) => (
          <Section id={section.id} title={section.title}>
            <Markdown text={section.text} />
            <Show when={section.id === "model"}>
              <StateTransitionPreview />
            </Show>
            <Show when={section.id === "animations"}>
              <AnimationPreview />
            </Show>
          </Section>
        )}
      </For>
    </main>
  );
}
