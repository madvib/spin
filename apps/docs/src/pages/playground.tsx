/** Playground: Spin across five runtimes in a fullscreen Jibe embed. */
import { icon } from "minimal-ui/icons";
import { createSignal, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import {
  SpinEmbed,
  subjectFilePath,
  type PlaygroundFramework,
} from "../playground/jibe-playground.tsx";
import type { Subject } from "../../examples/subjects.ts";
import { animate, cx, em, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";

interface Preset {
  readonly title: string;
  readonly blurb: string;
  readonly subject: Subject;
}

const PRESETS: readonly Preset[] = [
  {
    title: "Primitives: Invite Form",
    blurb:
      "Typed primitive calls generated from your brand tokens. Switch language, palette, or mode — the markup never changes.",
    subject: "fieldset",
  },
  {
    title: "Brand Tokens",
    blurb:
      "tokens.json is Studio output, shown as-is. The example spends the generated tokens module; edit values in Studio.",
    subject: "tokens",
  },
  {
    title: "Dialog & Interaction",
    blurb: "A native dialog skinned by generated primitives over brand tokens.",
    subject: "dialog",
  },
  {
    title: "Layout & Type with ui()",
    blurb:
      "Layout and typography as ui() objects over token values — no CSS, no CSS variables in authored code.",
    subject: "stats",
  },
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
          <span
            class={ui({
              minWidth: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              color: tokens.color.text_muted,
              textStyle: "caption",
            })}
          >
            {current().blurb}
          </span>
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
          activeFile={subjectFilePath(framework(), current().subject)}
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
