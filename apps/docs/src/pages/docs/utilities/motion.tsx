/**
 * Motion: theme-backed transitions, entrances, and reduced-motion protection.
 */
import { A } from "@solidjs/router";
import { createSignal, For } from "solid-js";
import type { JSX } from "solid-js";
import { PageHeader, Section, Specimen } from "../../../ui/index.ts";
import { ch, cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { button } from "@spinjs/primitives";

const STATE_TRANSITION_SNIPPET = `<button
  type="button"
  aria-pressed="true"
  class={cx(button({ tone: "bare" }), ui({ borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.primary, backgroundColor: tokens.color.primary, color: tokens.color.on_primary, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[2], transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.standard }))}
>
  Notifications enabled
</button>`;

const ENTRANCE_SNIPPET = `<card class={ui({ width: "full", maxWidth: tokens.breakpoint.sm, animationName: "slide-up", animationDuration: tokens.motion.duration.base, animationTimingFunction: tokens.motion.easing.decelerate, animationFillMode: "backwards", animationIterationCount: 1 })}>
  <card-header>
    <card-title>Deployment ready</card-title>
    <card-description>Timed and eased by your active theme.</card-description>
  </card-header>
</card>`;

/** Every demoed keyframe as a static call: the replay lookup stays dynamic-safe. */
const ANIMATIONS: Readonly<Record<string, string>> = {
  "fade-in": ui({
    animationName: "fade-in",
    animationDuration: tokens.motion.duration.base,
    animationTimingFunction: tokens.motion.easing.decelerate,
    animationFillMode: "backwards",
    animationIterationCount: 1,
  }),
  none: ui({ animationName: "none" }),
  ping: ui({
    animationName: "ping",
    animationDuration: tokens.motion.duration.loop,
    animationTimingFunction: tokens.motion.easing.linear,
    animationIterationCount: "infinite",
  }),
  pulse: ui({
    animationName: "pulse",
    animationDuration: tokens.motion.duration.loop,
    animationTimingFunction: tokens.motion.easing.standard,
    animationIterationCount: "infinite",
  }),
  "slide-up": ui({
    animationName: "slide-up",
    animationDuration: tokens.motion.duration.base,
    animationTimingFunction: tokens.motion.easing.decelerate,
    animationFillMode: "backwards",
    animationIterationCount: 1,
  }),
  spin: ui({
    animationName: "spin",
    animationDuration: tokens.motion.duration.loop,
    animationTimingFunction: tokens.motion.easing.linear,
    animationIterationCount: "infinite",
  }),
};

const ANIMATION_NAMES: readonly string[] = Object.keys(ANIMATIONS);

export default function StylingMotion(): JSX.Element {
  const [enabled, setEnabled] = createSignal(true);
  const [entranceKey, setEntranceKey] = createSignal(0);
  const [activeAnimation, setActiveAnimation] = createSignal<string>("fade-in");
  const [replayKey, setReplayKey] = createSignal(0);

  const replay = (variant: string): void => {
    setActiveAnimation(variant);
    setReplayKey((key) => key + 1);
  };

  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Motion"
        lede="Timing and easing from the theme, with reduced-motion protection built in."
      />

      <Section id="model" title="Motion is part of the design contract">
        <p class={ui({ maxWidth: ch(65) })}>
          A transition is not just a millisecond value. Duration and easing decide how an interface
          feels. Spin names both in the theme, so a state change uses the same motion language as
          every other component.
        </p>
        <p class={ui({ maxWidth: ch(65) })}>
          Pair <code class={ui({ textStyle: "code" })}>transitionProperty</code>, <code class={ui({ textStyle: "code" })}>transitionDuration</code>, and{" "}
          <code class={ui({ textStyle: "code" })}>transitionTimingFunction</code> for interactive state changes. Add an{" "}
          <code class={ui({ textStyle: "code" })}>animationName</code> when something enters the page.
        </p>
        <div
          class={ui({
            marginBlock: tokens.spacing[3],
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[4],
          })}
        >
          <Specimen
            title="Interactive state transition"
            code={STATE_TRANSITION_SNIPPET}
            preview={
              <button
                type="button"
                aria-pressed={enabled()}
                onClick={() => setEnabled((value) => !value)}
                class={
                  enabled()
                    ? cx(
                        button({ tone: "bare" }),
                        ui({
                          cursor: "pointer",
                          borderRadius: tokens.radius.md,
                          borderWidth: tokens.border.width,
                          borderStyle: "solid",
                          borderColor: tokens.color.primary,
                          backgroundColor: tokens.color.primary,
                          color: tokens.color.on_primary,
                          paddingInline: tokens.spacing[4],
                          paddingBlock: tokens.spacing[2],
                          textStyle: "label",
                          transitionProperty: "colors",
                          transitionDuration: tokens.motion.duration.fast,
                          transitionTimingFunction: tokens.motion.easing.standard,
                        }),
                      )
                    : cx(
                        button({ tone: "bare" }),
                        ui({
                          cursor: "pointer",
                          borderRadius: tokens.radius.md,
                          borderWidth: tokens.border.width,
                          borderStyle: "solid",
                          borderColor: tokens.color.border,
                          backgroundColor: tokens.color.surface_raised,
                          paddingInline: tokens.spacing[4],
                          paddingBlock: tokens.spacing[2],
                          textStyle: "label",
                          transitionProperty: "colors",
                          transitionDuration: tokens.motion.duration.fast,
                          transitionTimingFunction: tokens.motion.easing.standard,
                        }),
                      )
                }
              >
                {enabled() ? "Notifications enabled" : "Enable notifications"}
              </button>
            }
          />
          <Specimen
            title="Entrance animation"
            code={ENTRANCE_SNIPPET}
            controls={
              <button
                type="button"
                class={button({ tone: "secondary", size: "sm" })}
                onClick={() => setEntranceKey((key) => key + 1)}
              >
                Replay entrance
              </button>
            }
            preview={
              <For each={[entranceKey()]}>
                {() => (
                  <card
                    class={ui({
                      width: "full",
                      maxWidth: tokens.breakpoint.sm,
                      animationName: "slide-up",
                      animationDuration: tokens.motion.duration.base,
                      animationTimingFunction: tokens.motion.easing.decelerate,
                      animationFillMode: "backwards",
                      animationIterationCount: 1,
                    })}
                  >
                    <card-header>
                      <card-title>Deployment ready</card-title>
                      <card-description>Timed and eased by your active theme.</card-description>
                    </card-header>
                  </card>
                )}
              </For>
            }
          />
        </div>
      </Section>

      <Section id="animations" title="Preview the shipped animations">
        <p class={ui({ maxWidth: ch(65) })}>
          The animation set is small and purposeful: entrances, loops, and status motion that cover
          common interface behavior without becoming a general animation library.
        </p>
        <div
          class={ui({
            marginBlock: tokens.spacing[3],
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[3],
            borderRadius: tokens.radius.lg,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface_raised,
            padding: tokens.spacing[4],
          })}
        >
          <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] })}>
            <For each={ANIMATION_NAMES}>
              {(variant) => (
                <button
                  type="button"
                  class={
                    activeAnimation() === variant
                      ? cx(button({ tone: "primary", size: "sm" }), ui({ textStyle: "code" }))
                      : cx(button({ tone: "secondary", size: "sm" }), ui({ textStyle: "code" }))
                  }
                  onClick={() => replay(variant)}
                >
                  {variant}
                </button>
              )}
            </For>
          </div>
          {/* NOTE(scale): no spacing-32 step; 8rem = 32 x 0.25rem. */}
          <div
            class={ui({
              display: "flex",
              minHeight: rem(8),
              alignItems: "center",
              justifyContent: "center",
              borderRadius: tokens.radius.md,
              borderWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              backgroundColor: tokens.color.surface,
              padding: tokens.spacing[6],
            })}
          >
            <For each={[replayKey()]}>
              {() => (
                <div
                  class={cx(
                    ui({
                      borderRadius: tokens.radius.md,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface_raised,
                      paddingInline: tokens.spacing[4],
                      paddingBlock: tokens.spacing[3],
                      boxShadow: tokens.shadow.sm,
                    }),
                    ANIMATIONS[activeAnimation()] ?? "",
                  )}
                >
                  <code class={ui({ textStyle: "code" })}>{activeAnimation()}</code>
                </div>
              )}
            </For>
          </div>
        </div>
      </Section>

      <Section id="reduced-motion" title="Reduced motion is the default contract">
        <p class={ui({ maxWidth: ch(65) })}>
          Spin's preflight collapses animations and transitions when the visitor asks for reduced
          motion. Components do not need a separate media-query class, and looping motion is
          constrained by the theme's strobe-safety rules.
        </p>
        <p class={ui({ maxWidth: ch(65), color: tokens.color.text_muted })}>
          Tune durations and easing in <A href="/studio">Studio</A> or in{" "}
          <code class={ui({ textStyle: "code" })}>spin/&lt;brand&gt;/tokens.json</code>. The complete utility list lives in the{" "}
          <A href="/docs/utilities/catalog">Utility Catalog</A>.
        </p>
      </Section>
    </main>
  );
}
