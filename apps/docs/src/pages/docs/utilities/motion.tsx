/**
 * Motion: theme-backed transitions, entrances, and reduced-motion protection.
 */
import { A } from "@solidjs/router";
import { createSignal, For } from "solid-js";
import type { JSX } from "solid-js";
import { animationContract } from "@spinjs/preset";
import { PageHeader, Section, Specimen } from "../../../ui/index.ts";

const STATE_TRANSITION_SNIPPET = `<button
  type="button"
  aria-pressed="true"
  class="bare rounded-md border px-4 py-2 transition-colors duration-fast ease-standard aria-[pressed=true]:border-primary aria-[pressed=true]:bg-primary aria-[pressed=true]:text-on-primary"
>
  Notifications enabled
</button>`;

const ENTRANCE_SNIPPET = `<card class="animate-slide-up max-w-sm">
  <card-header>
    <card-title>Deployment ready</card-title>
    <card-description>Timed and eased by your active theme.</card-description>
  </card-header>
</card>`;

export default function StylingMotion(): JSX.Element {
  const [enabled, setEnabled] = createSignal(true);
  const [entranceKey, setEntranceKey] = createSignal(0);
  const [activeAnimation, setActiveAnimation] = createSignal<string>(
    animationContract.variants[0] ?? "animate-fade-in",
  );
  const [replayKey, setReplayKey] = createSignal(0);

  const replay = (variant: string): void => {
    setActiveAnimation(variant);
    setReplayKey((key) => key + 1);
  };

  return (
    <main class="flex flex-col">
      <PageHeader
        title="Motion"
        lede="Timing and easing from the theme, with reduced-motion protection built in."
      />

      <Section id="model" title="Motion is part of the design contract">
        <p class="max-w-prose">
          A transition is not just a millisecond value. Duration and easing decide
          how an interface feels. Spin names both in the theme, so a state change
          uses the same motion language as every other component.
        </p>
        <p class="max-w-prose">
          Pair <code>transition-*</code>, <code>duration-*</code>, and{" "}
          <code>ease-*</code> for interactive state changes. Add an{" "}
          <code>animate-*</code> class when something enters the page.
        </p>
        <div class="my-3 flex flex-col gap-4">
          <Specimen
            title="Interactive state transition"
            code={STATE_TRANSITION_SNIPPET}
            preview={
              <button
                type="button"
                aria-pressed={enabled()}
                onClick={() => setEnabled((value) => !value)}
                class="bare cursor-pointer rounded-md border px-4 py-2 type-label transition-colors duration-fast ease-standard aria-[pressed=true]:border-primary aria-[pressed=true]:bg-primary aria-[pressed=true]:text-on-primary aria-[pressed=false]:bg-surface-raised"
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
                class="secondary s-sm"
                onClick={() => setEntranceKey((key) => key + 1)}
              >
                Replay entrance
              </button>
            }
            preview={
              <For each={[entranceKey()]}>
                {() => (
                  <card class="animate-slide-up w-full max-w-sm">
                    <card-header>
                      <card-title>Deployment ready</card-title>
                      <card-description>
                        Timed and eased by your active theme.
                      </card-description>
                    </card-header>
                  </card>
                )}
              </For>
            }
          />
        </div>
      </Section>

      <Section id="animations" title="Preview the shipped animations">
        <p class="max-w-prose">
          The animation set is small and purposeful: entrances, loops, and status
          motion that cover common interface behavior without becoming a general
          animation library.
        </p>
        <div class="my-3 flex flex-col gap-3 rounded-lg border bg-surface-raised p-4">
          <div class="flex flex-wrap gap-2">
            <For each={animationContract.variants}>
              {(variant) => (
                <button
                  type="button"
                  class={activeAnimation() === variant ? "primary s-sm type-code" : "secondary s-sm type-code"}
                  onClick={() => replay(variant)}
                >
                  {variant}
                </button>
              )}
            </For>
          </div>
          <div class="flex min-h-32 items-center justify-center rounded-md border bg-surface p-6">
            <For each={[replayKey()]}>
              {() => (
                <div
                  class={`rounded-md border bg-surface-raised px-4 py-3 shadow-sm ${activeAnimation()}`}
                >
                  <code>{activeAnimation()}</code>
                </div>
              )}
            </For>
          </div>
        </div>
      </Section>

      <Section id="reduced-motion" title="Reduced motion is the default contract">
        <p class="max-w-prose">
          Spin's preflight collapses animations and transitions when the visitor
          asks for reduced motion. Components do not need a separate media-query
          class, and looping motion is constrained by the theme's strobe-safety
          rules.
        </p>
        <p class="max-w-prose text-muted">
          Tune durations and easing in <A href="/studio">Studio</A> or in{" "}
          <code>spin/&lt;brand&gt;/tokens.json</code>. The complete utility list
          lives in the <A href="/docs/utilities/catalog">Utility Catalog</A>.
        </p>
      </Section>
    </main>
  );
}
