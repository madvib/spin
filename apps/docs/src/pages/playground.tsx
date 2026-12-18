/** Playground: Spin across five runtimes in a fullscreen Jibe embed. */
import { icon } from "minimal-ui/icons";
import { createSignal, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { useSearchParams } from "@solidjs/router";
import { WebGlyph } from "@spinjs/kit";
import { DIALOG_FILE, SpinEmbed, subjectFilePath } from "../playground/jibe-playground.tsx";
import {
  FRAMEWORKS,
  SUBJECTS,
  SUBJECT_LABELS,
  type PlaygroundFramework,
  type Subject,
} from "../../examples/subjects.ts";
import { animate, cx, em, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";

export default function PlaygroundPage(): JSX.Element {
  if (!import.meta.env?.DEV) {
    return (
      <div class={ui({ padding: tokens.spacing[8] })}>
        <p>The playground runs in local development only.</p>
      </div>
    );
  }
  const [params] = useSearchParams();
  const initial = FRAMEWORKS.find((item) => item.id === params.framework) ?? FRAMEWORKS[0];
  const [framework, setFramework] = createSignal<PlaygroundFramework>(initial.id);
  const [subject, setSubject] = createSignal<Subject>("styles");
  // Jibe can change tabs independently, so reopening the same path must send another command.
  const [activeFile, openFile] = createSignal(subjectFilePath(initial.id, "styles"), { equals: false });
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
          minHeight: tokens.spacing[10],
          minWidth: 0,
          flexShrink: 0,
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "between",
          columnGap: tokens.spacing[3],
          rowGap: tokens.spacing[1],
          paddingBlock: tokens.spacing[1],
          borderBottomWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.neutral[300],
          backgroundColor: tokens.color.surface_raised,
          paddingInline: tokens.spacing[4],
        })}
      >
        <div
          class={ui({ display: "flex", minWidth: 0, overflowX: "auto", alignItems: "center", gap: tokens.spacing[3] })}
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
                    onClick={() => {
                      setFramework(fw.id);
                      openFile(subjectFilePath(fw.id, subject()));
                    }}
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
          class={ui({ display: "inline-flex", minWidth: 0, flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[1] })}
        >
          <For each={SUBJECTS}>
            {(id) => (
              <button
                type="button"
                aria-pressed={subject() === id}
                onClick={() => {
                  setSubject(id);
                  openFile(subjectFilePath(framework(), id));
                }}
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
          <Show when={subject() === "component"}>
            <button
              type="button"
              aria-label="Open dialog.spin"
              title={DIALOG_FILE}
              onClick={() => openFile(DIALOG_FILE)}
              class={cx(
                button({ tone: "bare", size: "sm" }),
                ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], textStyle: "code" }),
              )}
            >
              <WebGlyph class={ui({ width: tokens.icon.sm, height: tokens.icon.sm, color: tokens.color.primary })} />
              dialog.spin
            </button>
          </Show>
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
          activeFile={activeFile()}
          chrome="ide"
          view="split"
          height={ui({ height: "full", minHeight: 0 })}
          onUpdating={setUpdating}
        />
      </div>
    </div>
  );
}
