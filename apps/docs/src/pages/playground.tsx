/**
 * Playground: Spin across 5 runtimes (vanilla, solid, react, vue, svelte)
 * in a fullscreen Jibe embed. Host picks framework + example; the embed
 * owns chrome, view, and preview mode internally.
 */
import { icon } from "spin/icons";
import { createSignal, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import {
  activeFileForFramework,
  SpinEmbed,
  type PlaygroundFramework,
} from "../playground/jibe-playground.tsx";
import type { Subject } from "../../examples/shared.ts";
import { animate, cx, em, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button } from "spin/primitives";

interface Preset {
  readonly title: string;
  readonly subject: Subject;
}

const PRESETS: readonly Preset[] = [
  { title: "Invite Form", subject: "fieldset" },
  { title: "Theme Token Inspector", subject: "tokens" },
  { title: "Dialog & Form Actions", subject: "dialog" },
];

const FRAMEWORKS: readonly { readonly id: PlaygroundFramework; readonly label: string }[] = [
  { id: "solid", label: "Solid" },
  { id: "react", label: "React" },
  { id: "vue", label: "Vue" },
  { id: "svelte", label: "Svelte" },
  { id: "vanilla", label: "HTML" },
];
export default function PlaygroundPage(): JSX.Element {
  const [preset, setPreset] = createSignal(0);
  const [framework, setFramework] = createSignal<PlaygroundFramework>("solid");
  const [updating, setUpdating] = createSignal(false);
  const [examplesOpen, setExamplesOpen] = createSignal(false);
  const current = (): Preset => PRESETS[preset()] ?? PRESETS[0]!;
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
          <div class={ui({ position: "relative", flexShrink: 0 })}>
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={examplesOpen()}
              onClick={() => setExamplesOpen((open) => !open)}
              class={cx(
                button({ tone: "subtle", size: "xs" }),
                ui({
                  display: "inline-flex",
                  height: tokens.spacing[8],
                  alignItems: "center",
                  gap: tokens.spacing[2],
                  transitionProperty: "colors",
                }),
              )}
            >
              <span
                class={cx(
                  icon("sparkles", { size: "sm" }),
                  ui({
                    display: "inline-block",
                    verticalAlign: em(-0.125),
                    fontSize: tokens.icon.sm,
                    color: tokens.color.primary,
                  }),
                )}
                aria-hidden="true"
              />
              <span>{current().title}</span>
              <span
                class={cx(
                  icon("chevron-down", { size: "sm" }),
                  ui({
                    display: "inline-block",
                    verticalAlign: em(-0.125),
                    fontSize: tokens.icon.sm,
                    color: tokens.color.text_muted,
                  }),
                )}
                aria-hidden="true"
              />
            </button>
            <Show when={examplesOpen()}>
              <div
                role="listbox"
                aria-label="examples"
                class={ui({
                  position: "absolute",
                  left: 0,
                  top: "full",
                  zIndex: tokens.z_index.dropdown,
                  marginTop: tokens.spacing[1],
                  minWidth: tokens.spacing[56],
                  borderRadius: tokens.radius.md,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface_raised,
                  padding: tokens.spacing[1],
                  boxShadow: tokens.shadow.lg,
                })}
              >
                <For each={PRESETS}>
                  {(item, index) => (
                    <button
                      type="button"
                      role="option"
                      aria-selected={preset() === index()}
                      onClick={() => {
                        setPreset(index());
                        setExamplesOpen(false);
                      }}
                      class={
                        preset() === index()
                          ? cx(
                              button({ tone: "bare" }),
                              ui({
                                display: "flex",
                                height: tokens.spacing[8],
                                width: "full",
                                alignItems: "center",
                                justifyContent: "between",
                                gap: tokens.spacing[2],
                                borderRadius: tokens.radius.sm,
                                paddingInline: tokens.spacing[3],
                                textAlign: "left",
                                textStyle: "label",
                                backgroundColor: tokens.color.surface,
                                color: tokens.color.primary,
                                transitionProperty: "colors",
                              }),
                            )
                          : cx(
                              button({ tone: "bare" }),
                              ui({
                                display: "flex",
                                height: tokens.spacing[8],
                                width: "full",
                                alignItems: "center",
                                justifyContent: "between",
                                gap: tokens.spacing[2],
                                borderRadius: tokens.radius.sm,
                                paddingInline: tokens.spacing[3],
                                textAlign: "left",
                                textStyle: "label",
                                transitionProperty: "colors",
                                states: { hover: { backgroundColor: tokens.color.surface } },
                              }),
                            )
                      }
                    >
                      <span>{item.title}</span>
                      <Show when={preset() === index()}>
                        <span
                          class={cx(
                            icon("check", { size: "sm" }),
                            ui({
                              display: "inline-block",
                              verticalAlign: em(-0.125),
                              fontSize: tokens.icon.sm,
                              color: tokens.color.primary,
                            }),
                          )}
                          aria-hidden="true"
                        />
                      </Show>
                    </button>
                  )}
                </For>
              </div>
            </Show>
          </div>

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
          subject={current().subject}
          activeFile={activeFileForFramework(framework())}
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
