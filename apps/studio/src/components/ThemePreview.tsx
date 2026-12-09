import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { analyzeTheme } from "../lib/theme.ts";
import { summarySwatches, surfaceSteps, tokenValue } from "../lib/overview.ts";
import type { Chip, SwatchGroup } from "../lib/overview.ts";
import { facesOf, injectFontFaces } from "../lib/fonts.ts";
import { PANGRAM } from "../lib/specimen-copy.ts";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { button } from "@spinjs/primitives";

export const ensureDraftFontStyles = injectFontFaces;
export { facesOf };

export function ThemePreview(props: { text: string; name: string; static?: boolean }) {
  const [mode, setMode] = createSignal("light");

  const state = createMemo(() => analyzeTheme(props.text));
  const groups = createMemo<readonly SwatchGroup[]>(() => summarySwatches(props.text));

  createEffect(() => {
    ensureDraftFontStyles(facesOf(props.text));
  });

  const activeGroup = createMemo<SwatchGroup | undefined>(() => {
    const gs = groups();
    if (gs.length === 0) return undefined;
    return gs.find((g) => g.mode === mode()) ?? gs[0];
  });

  const tree = createMemo(() => state().tree);
  const shownMode = createMemo(() => activeGroup()?.mode ?? "light");

  const token = (path: string): string | undefined => {
    const t = tree();
    if (!t) return undefined;
    return tokenValue(t, shownMode(), path);
  };

  const headingStack = createMemo(() => token("font.family.heading"));
  const bodyStack = createMemo(() => token("font.family.body"));
  const primary = createMemo(() => token("color.primary"));
  const onPrimary = createMemo(() => token("color.on-primary"));
  const surface = createMemo(() => token("color.surface"));
  const raised = createMemo(() => token("color.surface-raised"));
  const text = createMemo(() => token("color.text"));
  const muted = createMemo(() => token("color.text-muted"));
  const border = createMemo(() => token("color.border"));

  const surfaces = createMemo<readonly Chip[]>(() => {
    if (!tree()) return [];
    return surfaceSteps(props.text, shownMode());
  });

  const primaryLabel = "color.primary";

  const invalid = createMemo(() => groups().length === 0);

  return (
    <Show
      when={!invalid()}
      fallback={
        <div
          class={ui({
            borderRadius: tokens.radius.md,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            minHeight: tokens.spacing[24],
          })}
        />
      }
    >
      <div
        class={ui({
          display: "flex",
          flexDirection: "column",
          gap: tokens.spacing[1],
          width: "full",
          minWidth: 0,
          borderRadius: tokens.radius.md,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          padding: tokens.spacing[3],
        })}
        style={{
          background: surface() ?? "transparent",
          "border-color": border() ?? "currentColor",
        }}
      >
        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            justifyContent: "between",
            gap: tokens.spacing[2],
          })}
        >
          <span
            class={ui({
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              textStyle: "body-emphasized",
            })}
            style={{ "font-family": headingStack() ?? "inherit", color: text() ?? "inherit" }}
          >
            {props.name}
          </span>
          <Show when={groups().length >= 2 && props.static !== true}>
            <div class={ui({ display: "flex", gap: tokens.spacing[1] })}>
              <button
                type="button"
                class={cx(button({ tone: "bare" }), ui({ textStyle: "caption" }))}
                style={{ color: muted() ?? "inherit" }}
                onClick={() => setMode("light")}
              >
                Light
              </button>
              <button
                type="button"
                class={cx(button({ tone: "bare" }), ui({ textStyle: "caption" }))}
                style={{ color: muted() ?? "inherit" }}
                onClick={() => setMode("dark")}
              >
                Dark
              </button>
            </div>
          </Show>
        </div>
        <Show when={props.static !== true}>
          <p class={ui({ textStyle: "body" })} style={{ "font-family": bodyStack() ?? "inherit", color: muted() ?? "inherit" }}>
            {PANGRAM}
          </p>
        </Show>
        <div
          class={ui({
            marginTop: tokens.spacing[2],
            display: "flex",
            alignItems: "center",
            gap: tokens.spacing[2],
            borderRadius: tokens.radius.md,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            padding: tokens.spacing[2],
          })}
          style={{
            background: raised() ?? "transparent",
            "border-color": border() ?? "currentColor",
          }}
        >
          <span
            class={ui({
              display: "inline-block",
              borderRadius: tokens.radius.md,
              paddingInline: tokens.spacing[3],
              paddingBlock: tokens.spacing[2],
              textStyle: "code",
            })}
            style={{
              "font-family": bodyStack() ?? "inherit",
              background: primary() ?? "transparent",
              color: onPrimary() ?? "inherit",
            }}
          >
            {primaryLabel}
          </span>
          <Show when={props.static !== true}>
            <span
              class={ui({
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                textStyle: "caption",
              })}
              style={{ "font-family": bodyStack() ?? "inherit", color: text() ?? "inherit" }}
            >
              {PANGRAM}
            </span>
          </Show>
        </div>
        <div
          class={ui({
            marginTop: tokens.spacing[2],
            display: "flex",
            alignItems: "center",
            gap: tokens.spacing[2],
          })}
        >
          <For each={surfaces()}>
            {(chip: Chip) => (
              <span
                class={ui({
                  height: tokens.spacing[6],
                  flex: 1,
                  borderRadius: tokens.radius.sm,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                })}
                style={{ background: chip.value, "border-color": border() ?? "currentColor" }}
                title={`${chip.label} ${chip.value}`}
              />
            )}
          </For>
        </div>
        <div
          class={ui({
            marginTop: tokens.spacing[2],
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[2],
          })}
        >
          <Show
            when={props.static !== true}
            fallback={
              <For each={groups()}>
                {(group: SwatchGroup) => (
                  <div
                    class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}
                  >
                    <span
                      class={ui({ width: tokens.spacing[10], flexShrink: 0, textStyle: "code" })}
                      style={{ color: muted() ?? "inherit" }}
                    >
                      {group.mode}
                    </span>
                    <div
                      class={ui({
                        display: "flex",
                        height: tokens.spacing[6],
                        flex: 1,
                        overflow: "hidden",
                        borderRadius: tokens.radius.sm,
                        borderWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                      })}
                      style={{ "border-color": border() ?? "currentColor" }}
                    >
                      <For each={group.chips}>
                        {(chip: Chip) => (
                          <span
                            class={ui({ flex: 1 })}
                            style={{ background: chip.value }}
                            title={`${chip.label} ${chip.value}`}
                          />
                        )}
                      </For>
                    </div>
                  </div>
                )}
              </For>
            }
          >
            <Show when={activeGroup()}>
              {(group: () => SwatchGroup) => (
                <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
                  <span
                    class={ui({ width: tokens.spacing[10], flexShrink: 0, textStyle: "code" })}
                    style={{ color: muted() ?? "inherit" }}
                  >
                    {group().mode}
                  </span>
                  <div
                    class={ui({
                      display: "flex",
                      height: tokens.spacing[6],
                      flex: 1,
                      overflow: "hidden",
                      borderRadius: tokens.radius.sm,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                    })}
                    style={{ "border-color": border() ?? "currentColor" }}
                  >
                    <For each={group().chips}>
                      {(chip: Chip) => (
                        <span
                          class={ui({ flex: 1 })}
                          style={{ background: chip.value }}
                          title={`${chip.label} ${chip.value}`}
                        />
                      )}
                    </For>
                  </div>
                </div>
              )}
            </Show>
          </Show>
        </div>
      </div>
    </Show>
  );
}

export default ThemePreview;
