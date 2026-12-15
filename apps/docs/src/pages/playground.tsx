/** Playground: Spin across five runtimes in a fullscreen Jibe embed. */
import { icon } from "minimal-ui/icons";
import { createSignal, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import {
  SpinEmbed,
  subjectFilePath,
  type PlaygroundFramework,
} from "../playground/jibe-playground.tsx";
import { SUBJECTS, SUBJECT_LABELS, type Subject } from "../../examples/subjects.ts";
import { animate, cx, em, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";

const FRAMEWORKS: readonly { readonly id: PlaygroundFramework; readonly label: string }[] = [
  { id: "solid", label: "Solid" },
  { id: "react", label: "React" },
  { id: "vue", label: "Vue" },
  { id: "svelte", label: "Svelte" },
  { id: "vanilla", label: "HTML" },
];
export default function PlaygroundPage(): JSX.Element {
  const [framework, setFramework] = createSignal<PlaygroundFramework>("solid");
  const [subject, setSubject] = createSignal<Subject>("styles");
  const [updating, setUpdating] = createSignal(false);
  return (
    <div
      class={ui({
        display: "flex",
        height: "full",
        flexDirection: "column",
        backgroundColor: tokens.color.surface,
      })}
    >
      <div
        class={ui({
          position: "relative",
          zIndex: tokens.z_index.dropdown,
          display: "flex",
          height: tokens.spacing[10],
          minWidth: 0,
          flexShrink: 0,
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[3],
          overflow: "visible",
          borderBottomWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface_raised,
          paddingInline: tokens.spacing[4],
        })}
      >
        <div
          class={ui({ display: "flex", minWidth: 0, alignItems: "center", gap: tokens.spacing[3] })}
        >
          <div
            role="group"
            aria-label="framework"
            class={ui({
              display: "inline-flex",
              height: tokens.spacing[8],
              alignItems: "center",
              gap: tokens.spacing[1],
              borderRadius: tokens.radius.md,
              borderWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              backgroundColor: tokens.color.surface,
              padding: tokens.spacing[1],
            })}
          >
            <For each={FRAMEWORKS}>
              {(fw) => {
                const active = () => framework() === fw.id;
                return (
                  <button
                    type="button"
                    aria-pressed={active()}
                    onClick={() => setFramework(fw.id)}
                    class={
                      active()
                        ? cx(
                            button({ tone: "bare" }),
                            ui({
                              display: "inline-flex",
                              height: tokens.spacing[6],
                              alignItems: "center",
                              justifyContent: "center",
                              borderRadius: tokens.radius.sm,
                              paddingInline: tokens.spacing[2],
                              textStyle: "caption-emphasized",
                              backgroundColor: tokens.color.primary,
                              color: tokens.color.on_primary,
                              transitionProperty: "colors",
                            }),
                          )
                        : cx(
                            button({ tone: "bare" }),
                            ui({
                              display: "inline-flex",
                              height: tokens.spacing[6],
                              alignItems: "center",
                              justifyContent: "center",
                              borderRadius: tokens.radius.sm,
                              paddingInline: tokens.spacing[2],
                              textStyle: "caption-emphasized",
                              color: tokens.color.text_muted,
                              transitionProperty: "colors",
                              states: { hover: { backgroundColor: tokens.color.surface_raised } },
                            }),
                          )
                    }
                  >
                    {fw.label}
                  </button>
                );
              }}
            </For>
          </div>
        </div>

        <div
          role="group"
          aria-label="subject"
          class={ui({ display: "inline-flex", minWidth: 0, alignItems: "center", gap: tokens.spacing[1] })}
        >
          <For each={SUBJECTS}>
            {(id) => (
              <button
                type="button"
                aria-pressed={subject() === id}
                onClick={() => setSubject(id)}
                class={
                  subject() === id
                    ? cx(button({ tone: "primary", size: "sm" }), ui({ textStyle: "caption-emphasized" }))
                    : cx(
                        button({ tone: "bare" }),
                        ui({
                          display: "inline-flex",
                          height: tokens.spacing[6],
                          alignItems: "center",
                          justifyContent: "center",
                          borderRadius: tokens.radius.sm,
                          paddingInline: tokens.spacing[2],
                          textStyle: "caption-emphasized",
                          color: tokens.color.text_muted,
                          transitionProperty: "colors",
                          states: { hover: { backgroundColor: tokens.color.surface_raised } },
                        }),
                      )
                }
              >
                {SUBJECT_LABELS[id]}
              </button>
            )}
          </For>
        </div>

        <Show when={updating()}>
          <span
            role="status"
            class={ui({
              display: "flex",
              flexShrink: 0,
              alignItems: "center",
              gap: tokens.spacing[2],
              textStyle: "caption",
              color: tokens.color.text_muted,
            })}
          >
            <span
              class={cx(
                icon("loader-circle", { size: "sm" }),
                ui({
                  display: "inline-block",
                  verticalAlign: em(-0.125),
                  fontSize: tokens.icon.sm,
                  animation: animate(
                    "spin",
                    tokens.motion.duration.loop,
                    tokens.motion.easing.linear,
                  ),
                }),
              )}
              aria-hidden="true"
            />
            <span>Bundling…</span>
          </span>
        </Show>
      </div>
      <div class={ui({ minHeight: 0, flex: 1 })}>
        <SpinEmbed
          files={{}}
          framework={framework()}
          subject={subject()}
          activeFile={subjectFilePath(framework(), subject())}
          chrome="ide"
          view="split"
          studio={true}
          height={ui({ height: "full", minHeight: 0 })}
          onUpdating={setUpdating}
        />
      </div>
    </div>
  );
}
