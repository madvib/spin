import { For } from "solid-js";
import type { JSX } from "solid-js";
import { animate, cx, neg, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import type { Specimen } from "../specimens.gen.ts";
import { BOX, FILL, KIND, PAINTED_THEMES, RAIL_WRAP, TILE, TILE_SIZE, valuesFor } from "./shared.tsx";

export function Tiles(props: { n: number; cls?: string; size?: string }) {
  const size = props.size ?? TILE_SIZE;
  return (
    <For each={Array.from({ length: props.n }, (_, i) => i)}>
      {(i) => (
        <b class={`${TILE} ${size} ${FILL[i % FILL.length]} ${props.cls ?? ""}`} />
      )}
    </For>
  );
}

export const SPELLED_INK = ui({
  backgroundColor: tokens.color.surface_sunken,
  textAlign: "center",
  textStyle: "code",
});

/** Three items with their names in them, for the mechanisms where WHICH item
 *  moved is the whole demonstration. */
export function Spelled(props: { n: number; cls?: readonly string[] }) {
  return (
    <For each={Array.from({ length: props.n }, (_, i) => i)}>
      {(i) => (
        <b class={`${TILE} ${TILE_SIZE} ${SPELLED_INK} ${props.cls?.[i] ?? ""}`}>
          {"abc"[i]}
        </b>
      )}
    </For>
  );
}

export const FIGURE_FRAME = ui({
  display: "flex",
  width: "1/3",
  flexShrink: 0,
  minWidth: 0,
  flexDirection: "column",
  alignItems: "start",
  gap: tokens.spacing[1],
  overflow: "hidden",
});

/** One mechanism demonstrated: a labelled box wearing the class under test. */
export function Figure(props: {
  cls: string;
  label: string;
  box?: string;
  children: JSX.Element;
}) {
  return (
    <figure class={FIGURE_FRAME}>
      <div class={`${props.box ?? BOX} ${props.cls}`}>{props.children}</div>
      <code class={KIND}>{props.label}</code>
    </figure>
  );
}

/** A frame with items competing for one spot — the only arrangement in which
 *  the positioning schemes differ from each other. */
export const FRAME_BOX = ui({
  position: "relative",
  height: tokens.spacing[16],
  width: "1/2",
  minWidth: 0,
  borderRadius: tokens.radius.sm,
  borderWidth: tokens.border.width,
  borderStyle: "dashed",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
});

export function Frame(props: { children: JSX.Element }) {
  return <div class={FRAME_BOX}>{props.children}</div>;
}

export const CARD = ui({
  position: "absolute",
  height: tokens.spacing[8],
  width: tokens.spacing[16],
  borderRadius: tokens.radius.sm,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
});

/** Three cards in one frame, each wearing the same class under test. */
export function Cards(props: { extra: string; offsets: readonly string[] }) {
  return (
    <Frame>
      <For each={props.offsets}>
        {(o) => <b class={`${CARD} ${props.extra} ${o}`} />}
      </For>
    </Frame>
  );
}


/** A rail of specimens, each in its own figure. */
export function ValueRail(props: {
  values: readonly Specimen[];
  box?: string;
  children: (cls: string) => JSX.Element;
}) {
  return (
    <div class={RAIL_WRAP}>
      <For each={props.values}>
        {(v) => (
          <Figure cls="" label={v.name} box={props.box}>
            {props.children(v.cls)}
          </Figure>
        )}
      </For>
    </div>
  );
}

/** One swatch: the fill, the token that paints it, and each theme's hex. */
export const SWATCH_FILL = ui({
  display: "block",
  height: tokens.spacing[16],
  borderRadius: tokens.radius.sm,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
});
export const SWATCH_STACK = ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] });
export const SWATCH_ROW = ui({ display: "flex", justifyContent: "between", gap: tokens.spacing[2] });

export function Swatch(props: { name: string; cls: string; path: string }) {
  const values = valuesFor(props.path);
  return (
    <div class={SWATCH_STACK}>
      <span class={`${SWATCH_FILL} ${props.cls}`} />
      <code class={KIND}>{props.name}</code>
      <For each={PAINTED_THEMES}>
        {(theme) => (
          <div class={SWATCH_ROW}>
            <span class={KIND}>{theme}</span>
            <code class={KIND}>{values[theme]}</code>
          </div>
        )}
      </For>
    </div>
  );
}

export const FILLS: readonly (Specimen & { readonly path: string })[] = [
  { name: "surface", path: "color.surface", cls: ui({ backgroundColor: tokens.color.surface }) },
  { name: "surface-raised", path: "color.surface-raised", cls: ui({ backgroundColor: tokens.color.surface_raised }) },
  { name: "surface-sunken", path: "color.surface-sunken", cls: ui({ backgroundColor: tokens.color.surface_sunken }) },
  { name: "field", path: "color.field", cls: ui({ backgroundColor: tokens.color.field }) },
  { name: "primary", path: "color.primary", cls: ui({ backgroundColor: tokens.color.primary }) },
  { name: "secondary", path: "color.secondary", cls: ui({ backgroundColor: tokens.color.secondary }) },
  { name: "accent", path: "color.accent", cls: ui({ backgroundColor: tokens.color.accent }) },
  { name: "selected", path: "color.selected", cls: ui({ backgroundColor: tokens.color.selected }) },
  { name: "disabled", path: "color.disabled", cls: ui({ backgroundColor: tokens.color.disabled }) },
  { name: "success", path: "color.semantic.success", cls: ui({ backgroundColor: tokens.color.semantic.success }) },
  { name: "warning", path: "color.semantic.warning", cls: ui({ backgroundColor: tokens.color.semantic.warning }) },
  { name: "error", path: "color.semantic.error", cls: ui({ backgroundColor: tokens.color.semantic.error }) },
  { name: "info", path: "color.semantic.info", cls: ui({ backgroundColor: tokens.color.semantic.info }) },
];

export const INKS: readonly Specimen[] = [
  { name: "text", cls: ui({ color: tokens.color.text }) },
  { name: "text-muted", cls: ui({ color: tokens.color.text_muted }) },
  { name: "link", cls: ui({ color: tokens.color.link }) },
];

export const PAIRINGS: readonly (Specimen & { readonly label: string })[] = [
  { name: "on-primary", label: "primary / on-primary", cls: ui({ backgroundColor: tokens.color.primary, color: tokens.color.on_primary }) },
  { name: "on-secondary", label: "secondary / on-secondary", cls: ui({ backgroundColor: tokens.color.secondary, color: tokens.color.on_secondary }) },
  { name: "on-accent", label: "accent / on-accent", cls: ui({ backgroundColor: tokens.color.accent, color: tokens.color.on_accent }) },
  { name: "on-selected", label: "selected / on-selected", cls: ui({ backgroundColor: tokens.color.selected, color: tokens.color.on_selected }) },
  { name: "on-disabled", label: "disabled / on-disabled", cls: ui({ backgroundColor: tokens.color.disabled, color: tokens.color.on_disabled }) },
];

export const EDGES: readonly Specimen[] = [
  { name: "border", cls: ui({ borderColor: tokens.color.border }) },
  { name: "border-strong", cls: ui({ borderColor: tokens.color.border_strong }) },
  { name: "focus-ring", cls: ui({ borderColor: tokens.color.focus_ring }) },
];

