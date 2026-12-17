import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { analyzeTheme } from "../lib/theme.ts";
import { summarySwatches, surfaceSteps, tokenValue } from "../lib/overview.ts";
import type { Chip, SwatchGroup } from "../lib/overview.ts";
import { facesOf, injectFontFaces, scopedFontStack } from "../lib/fonts.ts";
import { PANGRAM } from "../lib/specimen-copy.ts";
import { cx, ui, v } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { button } from "studio-ui/primitives";

export function ensureDraftFontStyles(text: string, name: string): void {
  injectFontFaces(facesOf(text), name);
}
export { facesOf };

const EMPTY_BOX = ui({
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  minHeight: tokens.spacing[24],
});

const CARD = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[1],
  width: "full",
  minWidth: 0,
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: v("--tp-border", tokens.color.border),
  backgroundColor: v("--tp-surface", tokens.color.surface),
  padding: tokens.spacing[3],
});

const HEADER_ROW = ui({
  display: "flex",
  alignItems: "center",
  justifyContent: "between",
  gap: tokens.spacing[2],
});

const HEADING_NAME = ui({
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  textStyle: "body-emphasized",
  fontFamily: v("--tp-heading-font", tokens.font.family.heading),
  color: v("--tp-text", tokens.color.text),
});

const MODE_BUTTON = cx(
  button({ tone: "bare" }),
  ui({ textStyle: "caption", color: v("--tp-muted", tokens.color.text_muted) }),
);

const BODY_TEXT = ui({
  textStyle: "body",
  fontFamily: v("--tp-body-font", tokens.font.family.body),
  color: v("--tp-muted", tokens.color.text_muted),
});

const RAISED_ROW = ui({
  marginTop: tokens.spacing[2],
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[2],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: v("--tp-border", tokens.color.border),
  backgroundColor: v("--tp-raised", tokens.color.surface_raised),
  padding: tokens.spacing[2],
});

const PRIMARY_CHIP = ui({
  display: "inline-block",
  borderRadius: tokens.radius.md,
  paddingInline: tokens.spacing[3],
  paddingBlock: tokens.spacing[2],
  textStyle: "code",
  fontFamily: v("--tp-body-font", tokens.font.family.body),
  backgroundColor: v("--tp-primary", tokens.color.primary),
  color: v("--tp-on-primary", tokens.color.on_primary),
});

const PRIMARY_CAPTION = ui({
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  textStyle: "caption",
  fontFamily: v("--tp-body-font", tokens.font.family.body),
  color: v("--tp-text", tokens.color.text),
});

const SURFACE_ROW = ui({
  marginTop: tokens.spacing[2],
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[2],
});

const SURFACE_CHIP = ui({
  height: tokens.spacing[6],
  flex: 1,
  borderRadius: tokens.radius.sm,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: v("--tp-border", tokens.color.border),
  backgroundColor: v("--tp-chip", "transparent"),
});

const GROUP_STACK = ui({
  marginTop: tokens.spacing[2],
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[2],
});

const GROUP_ROW = ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] });

const GROUP_LABEL = ui({
  width: tokens.spacing[10],
  flexShrink: 0,
  textStyle: "code",
  color: v("--tp-muted", tokens.color.text_muted),
});

const GROUP_STRIP = ui({
  display: "flex",
  height: tokens.spacing[6],
  flex: 1,
  overflow: "hidden",
  borderRadius: tokens.radius.sm,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: v("--tp-border", tokens.color.border),
});

const CHIP = ui({ flex: 1, backgroundColor: v("--tp-chip", "transparent") });

function SwatchStrip(props: { group: SwatchGroup }) {
  return (
    <div class={GROUP_ROW}>
      <span class={GROUP_LABEL}>{props.group.mode}</span>
      <div class={GROUP_STRIP}>
        <For each={props.group.chips}>
          {(chip: Chip) => (
            <span class={CHIP} style={{ "--tp-chip": chip.value }} title={`${chip.label} ${chip.value}`} />
          )}
        </For>
      </div>
    </div>
  );
}

export function ThemePreview(props: { text: string; name: string; static?: boolean }) {
  const [mode, setMode] = createSignal<string | undefined>(undefined);

  const state = createMemo(() => analyzeTheme(props.text));
  const groups = createMemo<readonly SwatchGroup[]>(() => summarySwatches(props.text));
  const faces = createMemo(() => facesOf(props.text));

  createEffect(() => {
    ensureDraftFontStyles(props.text, props.name);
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
  const scopedToken = (path: string): string | undefined => {
    const value = token(path);
    return value === undefined ? undefined : scopedFontStack(value, faces(), props.name);
  };

  const surfaces = createMemo<readonly Chip[]>(() => {
    if (!tree()) return [];
    return surfaceSteps(props.text, shownMode());
  });

  const invalid = createMemo(() => groups().length === 0);

  return (
    <Show when={!invalid()} fallback={<div class={EMPTY_BOX} />}>
      <div
        class={CARD}
        style={{
          "--tp-surface": token("color.surface"),
          "--tp-raised": token("color.surface-raised"),
          "--tp-border": token("color.border"),
          "--tp-text": token("color.text"),
          "--tp-muted": token("color.text-muted"),
          "--tp-primary": token("color.primary"),
          "--tp-on-primary": token("color.on-primary"),
          "--tp-heading-font": scopedToken("font.family.heading"),
          "--tp-body-font": scopedToken("font.family.body"),
        }}
      >
        <div class={HEADER_ROW}>
          <span class={HEADING_NAME}>{props.name}</span>
          <Show when={groups().length >= 2 && props.static !== true}>
            <div class={ui({ display: "flex", gap: tokens.spacing[1] })}>
              <For each={groups()}>
                {(group: SwatchGroup) => (
                  <button
                    type="button"
                    class={MODE_BUTTON}
                    aria-pressed={shownMode() === group.mode}
                    onClick={() => setMode(group.mode)}
                  >
                    {group.mode.charAt(0).toUpperCase() + group.mode.slice(1)}
                  </button>
                )}
              </For>
            </div>
          </Show>
        </div>
        <Show when={props.static !== true}>
          <p class={BODY_TEXT}>{PANGRAM}</p>
        </Show>
        <div class={RAISED_ROW}>
          <span class={PRIMARY_CHIP}>color.primary</span>
          <Show when={props.static !== true}>
            <span class={PRIMARY_CAPTION}>{PANGRAM}</span>
          </Show>
        </div>
        <div class={SURFACE_ROW}>
          <For each={surfaces()}>
            {(chip: Chip) => (
              <span
                class={SURFACE_CHIP}
                style={{ "--tp-chip": chip.value }}
                title={`${chip.label} ${chip.value}`}
              />
            )}
          </For>
        </div>
        <div class={GROUP_STACK}>
          <Show
            when={props.static !== true}
            fallback={
              <For each={groups()}>
                {(group: SwatchGroup) => <SwatchStrip group={group} />}
              </For>
            }
          >
            <Show when={activeGroup()}>
              {(group: () => SwatchGroup) => <SwatchStrip group={group()} />}
            </Show>
          </Show>
        </div>
      </div>
    </Show>
  );
}

export default ThemePreview;
