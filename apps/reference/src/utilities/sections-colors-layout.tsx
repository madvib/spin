import { For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { animate, cx, neg, pct, rem, translateX, ui, vh } from "@spinjs/spinnaret/runtime";
import { button } from "minimal-ui/primitives";
import { tokens } from "minimal-ui/tokens";
import { THEMES, themeDocuments } from "../themes.ts";
import type { Specimen } from "../specimens.gen.ts";
import { FAMILY_DEMO, Family, LEGEND, RAIL_WRAP, SWATCH_GRID } from "./shared.tsx";
import { CARD, Cards, EDGES, FILLS, Figure, Frame, INKS, PAIRINGS, Spelled, Swatch, Tiles } from "./bench.tsx";

export function ColorsSection() {
  const inkSample = ui({
    backgroundColor: tokens.color.surface_raised,
    borderRadius: tokens.radius.sm,
    padding: tokens.spacing[2],
    textStyle: "body",
  });
  const edgeSample = ui({
    borderWidth: tokens.border.width_2,
    borderStyle: "solid",
    borderRadius: tokens.radius.sm,
    padding: tokens.spacing[2],
    textStyle: "code",
  });
  const pairing = ui({
    borderRadius: tokens.radius.sm,
    padding: tokens.spacing[2],
    textStyle: "body",
  });
  const clear = ui({
    backgroundColor: "transparent",
    borderRadius: tokens.radius.sm,
    borderWidth: tokens.border.width,
    borderStyle: "dashed",
    borderColor: tokens.color.border_strong,
    padding: tokens.spacing[2],
    textStyle: "code",
    color: tokens.color.text_muted,
  });
  return (
    <>
      <Family
        title="Fills"
        blurb="What a surface is painted with: the surfaces themselves, the accents that mark action and state, and the semantic set. Each swatch carries every theme's hex, so a fill can be compared across the languages it ships in."
      >
        <div class={SWATCH_GRID}>
          <For each={FILLS}>
            {(f) => <Swatch name={f.name} cls={f.cls} path={f.path} />}
          </For>
        </div>
      </Family>
      <Family
        title="Ink"
        blurb="What words are painted with: the text pair and the link read on the raised surface, and each on-* ink reads on the fill that carries it — an ink without its surface is a colour without a context."
      >
        <div class={RAIL_WRAP}>
          <For each={INKS}>
            {(ink) => (
              <Figure cls="" label={ink.name}>
                <span class={`${inkSample} ${ink.cls}`}>Ag</span>
              </Figure>
            )}
          </For>
        </div>
        <div class={FAMILY_DEMO}>
          <For each={PAIRINGS}>
            {(pair) => (
              <Figure cls="" label={pair.label}>
                <span class={`${pairing} ${pair.cls}`}>Ag</span>
              </Figure>
            )}
          </For>
        </div>
        <p class={LEGEND}>the on-* inks on the fills that carry them</p>
      </Family>
      <Family
        title="Edges"
        blurb="What rules are painted with: the default edge, the strong one current things wear, and the ring keyboard focus draws. Shown as boxes, because an edge needs something to bound."
      >
        <div class={RAIL_WRAP}>
          <For each={EDGES}>
            {(edge) => (
              <Figure cls="" label={edge.name}>
                <span class={`${edgeSample} ${edge.cls}`}>edge</span>
              </Figure>
            )}
          </For>
        </div>
        <div class={FAMILY_DEMO}>
          <Figure cls={clear} label="transparent — the panel shows through">
            <span>clear</span>
          </Figure>
        </div>
      </Family>
    </>
  );
}


export function LayoutSection() {
  const row = ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] });
  const grid3 = ui({
    display: "grid",
    gridTemplateColumns: 3,
    gap: tokens.spacing[1],
  });
  const off1 = ui({ inset: tokens.spacing[1] });
  const off2 = ui({ inset: tokens.spacing[2] });
  const off4 = ui({ inset: tokens.spacing[4] });
  const half = ui({ left: "1/2" });
  const axisX = ui({ insetInline: tokens.spacing[2] });
  const axisY = ui({ insetBlock: "1/2" });
  const above = ui({ zIndex: tokens.z_index.modal });
  const col = ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] });
  const between = ui({ display: "flex", justifyContent: "between", alignItems: "center" });
  const centered = ui({ display: "flex", justifyContent: "center", alignItems: "center" });
  const tall = ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], height: tokens.spacing[16] });
  const scrollBase = ui({
    height: tokens.spacing[16],
    width: tokens.spacing[16],
    borderRadius: tokens.radius.sm,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface_raised,
  });
  const scroller = `${scrollBase} ${ui({ overflow: "auto" })}`;
  const clipped = `${scrollBase} ${ui({ overflow: "hidden" })}`;
  const oversize = ui({ display: "block", height: rem(6), width: rem(6), backgroundColor: tokens.color.accent });
  const shifted = ui({ translate: translateX(pct(-50)) });
  return (
    <>
      <Family
        title="Display"
        blurb="What kind of box an element generates, and therefore which of the mechanisms below it can act at all. A block stacks, a flex row lines up, a grid places on tracks, and hidden takes the element off the page entirely."
      >
        <div class={FAMILY_DEMO}>
          <Figure cls={ui({ display: "block" })} label='display: "block" — the items stack'>
            <Tiles n={3} />
          </Figure>
          <Figure cls={row} label='display: "flex" — one line, side by side'>
            <Tiles n={3} />
          </Figure>
          <Figure cls={grid3} label="display: grid, columns: 3 — one track per item">
            <Tiles n={3} />
          </Figure>
          <Figure cls={ui({ display: "none" })} label='display: "none" — no box, and no items either'>
            <Tiles n={3} />
          </Figure>
        </div>
      </Family>
      <Family
        title="Position"
        blurb="Whether an element is placed by the flow, taken out of it, or pinned — and, when several compete for the same spot, which the reader sees. Static ignores every offset, relative offsets from where the flow would have put it, absolute leaves the flow for its nearest positioned ancestor, and z-index orders the overlap."
      >
        <div class={FAMILY_DEMO}>
          <Figure cls="" label="static — the offsets are ignored, so the flow stacks them">
            <Cards extra={ui({ position: "static" })} offsets={[off1, off2, off4]} />
          </Figure>
          <Figure cls="" label="relative — each offsets from where the flow put it">
            <Cards extra={ui({ position: "relative" })} offsets={[off1, off2, off4]} />
          </Figure>
          <Figure cls="" label="absolute — out of the flow, each offset from the frame">
            <Cards extra={ui({ position: "absolute" })} offsets={[off1, off2, off4]} />
          </Figure>
          <Figure cls="" label="z-index: modal on all three — equal z means DOM order, so the last wins">
            <Cards extra={above} offsets={[off1, off2, off1]} />
          </Figure>
        </div>
      </Family>
      <Family
        title="Inset"
        blurb="How far an element sits from the edges of whatever it is positioned against: all four edges, one axis, or a fraction of the frame. An offset only means anything on an element that has left the flow or declared itself a containing block."
      >
        <div class={FAMILY_DEMO}>
          <Figure cls="" label="inset — an edge held on all four sides">
            <Frame>
              <b class={`${CARD} ${ui({ backgroundColor: tokens.color.secondary, color: tokens.color.on_secondary })} ${off1}`} />
            </Frame>
          </Figure>
          <Figure cls="" label='left: "1/2" — half the frame across'>
            <Frame>
              <b class={`${CARD} ${ui({ backgroundColor: tokens.color.accent, color: tokens.color.on_accent })} ${half}`} />
            </Frame>
          </Figure>
          <Figure cls="" label="insetInline + insetBlock — an axis apiece">
            <Frame>
              <b class={`${CARD} ${ui({ backgroundColor: tokens.color.surface_raised })} ${axisX} ${axisY}`} />
            </Frame>
          </Figure>
          <Figure cls="" label="translate: -50% — half its own width back, centred">
            <Frame>
              <b class={`${CARD} ${ui({ backgroundColor: tokens.color.primary, color: tokens.color.on_primary })} ${half} ${shifted}`} />
            </Frame>
          </Figure>
        </div>
      </Family>
      <Family
        title="Flexbox"
        blurb="The axis the container lays its children on, how they wrap and spread, and how each one aligns. Row and column are one distribution read in two directions; the spelled items show which child moved."
      >
        <div class={FAMILY_DEMO}>
          <Figure cls={row} label='direction: "row" — abc reads across'>
            <Spelled n={3} />
          </Figure>
          <Figure cls={col} label='direction: "column" — abc reads down'>
            <Spelled n={3} />
          </Figure>
          <Figure cls={between} label='justify: "between" — the air between, not around'>
            <Tiles n={3} />
          </Figure>
          <Figure cls={centered} label='justify: "center" — the row packs to the middle'>
            <Tiles n={3} />
          </Figure>
          <Figure cls={tall} label='align: "center" — unequal heights meet mid-line'>
            <Tiles n={3} />
          </Figure>
        </div>
      </Family>
      <Family
        title="Grid"
        blurb="Tracks rather than a line: the container declares columns, and each child takes a cell. Six cells need no placing — the first one does, spanning two."
      >
        <div class={FAMILY_DEMO}>
          <Figure cls={grid3} label="columns: 3 — one track per item">
            <Tiles n={3} />
          </Figure>
          <Figure cls={grid3} label='"span 2" — the first cell takes two tracks'>
            <b class={ui({ height: tokens.spacing[4], borderRadius: tokens.radius.sm, backgroundColor: tokens.color.accent, color: tokens.color.on_accent, gridColumn: "span 2" })} />
            <Tiles n={4} size={ui({ height: tokens.spacing[4] })} />
          </Figure>
        </div>
      </Family>
      <Family
        title="Overflow"
        blurb="What happens when content is larger than its box: scroll it, or clip it. The amber block is bigger than its frame either way — the frame decides what the reader gets."
      >
        <div class={FAMILY_DEMO}>
          <Figure cls={scroller} label='overflow: "auto" — the frame scrolls'>
            <span class={oversize} />
          </Figure>
          <Figure cls={clipped} label='overflow: "hidden" — the frame clips'>
            <span class={oversize} />
          </Figure>
        </div>
      </Family>
    </>
  );
}


export const WIDTHS: readonly Specimen[] = [
  { name: "4", cls: ui({ width: tokens.spacing[4] }) },
  { name: "8", cls: ui({ width: tokens.spacing[8] }) },
  { name: "16", cls: ui({ width: tokens.spacing[16] }) },
  { name: "50%", cls: ui({ width: pct(50) }) },
  { name: "1/2", cls: ui({ width: "1/2" }) },
  { name: "full", cls: ui({ width: "full" }) },
];

export const HEIGHTS: readonly Specimen[] = [
  { name: "4", cls: ui({ height: tokens.spacing[4] }) },
  { name: "8", cls: ui({ height: tokens.spacing[8] }) },
  { name: "16", cls: ui({ height: tokens.spacing[16] }) },
  { name: "15rem", cls: ui({ height: rem(15) }) },
];

