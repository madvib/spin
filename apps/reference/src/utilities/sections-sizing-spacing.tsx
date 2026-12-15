import { For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { animate, cx, neg, pct, rem, translateX, ui, vh } from "@spinjs/spinnaret/runtime";
import { button } from "minimal-ui/primitives";
import { tokens } from "minimal-ui/tokens";
import { STYLES, type Specimen } from "../specimens.gen.ts";
import { HEIGHTS, WIDTHS } from "./sections-colors-layout.tsx";
import { FAMILY_DEMO, Family, FILL, LEGEND, PROSEBOX, TALLFLEX, TILE, TILE_SIZE } from "./shared.tsx";
import { Figure, Tiles, ValueRail } from "./bench.tsx";

export function SizingSection() {
  const bar = ui({
    display: "block",
    height: tokens.spacing[4],
    borderRadius: tokens.radius.sm,
    backgroundColor: tokens.color.accent,
  });
  const pillar = ui({
    display: "block",
    width: tokens.spacing[8],
    borderRadius: tokens.radius.sm,
    backgroundColor: tokens.color.accent,
  });
  const floor = ui({
    minHeight: tokens.spacing[16],
    borderRadius: tokens.radius.sm,
    borderWidth: tokens.border.width,
    borderStyle: "dashed",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface,
    padding: tokens.spacing[2],
    textStyle: "code",
    color: tokens.color.text_muted,
  });
  const ceiling = ui({
    maxWidth: tokens.breakpoint.md,
    borderRadius: tokens.radius.sm,
    borderWidth: tokens.border.width,
    borderStyle: "dashed",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface,
    padding: tokens.spacing[2],
    textStyle: "code",
    color: tokens.color.text_muted,
  });
  const screen = ui({
    minHeight: vh(100),
    borderRadius: tokens.radius.sm,
    backgroundColor: tokens.color.surface_sunken,
    padding: tokens.spacing[2],
    textStyle: "code",
    color: tokens.color.text_muted,
  });
  return (
    <>
      <Family
        title="Width"
        blurb="Scale steps, fractions, and the full measure of the parent. A half is spelled two ways — the percent and the fraction — and both paint the same bar."
      >
        <ValueRail values={WIDTHS}>
          {(cls) => <span class={`${bar} ${cls}`} />}
        </ValueRail>
      </Family>
      <Family
        title="Height"
        blurb="The same vocabulary read vertically, plus absolute lengths for the things a scale cannot name — a dial, a stage, a fixed measure."
      >
        <ValueRail values={HEIGHTS} box={TALLFLEX}>
          {(cls) => <span class={`${pillar} ${cls}`} />}
        </ValueRail>
      </Family>
      <Family
        title="Min & max"
        blurb="The floor and the ceiling: a minimum that holds while content is small, a maximum that binds it when it grows, and the viewport as the largest measure there is. The screen box is drawn short — its paint claims the full height."
      >
        <div class={FAMILY_DEMO}>
          <Figure cls={floor} label="minHeight: 16 — small content, full floor">
            <span>hi</span>
          </Figure>
          <Figure cls={ceiling} label="maxWidth: md — wide content, bound measure">
            <span>hi</span>
          </Figure>
          <Figure cls={screen} label="minHeight: 100vh — at least the viewport">
            <span>hi</span>
          </Figure>
        </div>
        <p class={LEGEND}>floors hold small content up; ceilings hold wide content in</p>
      </Family>
    </>
  );
}


export const PADDINGS: readonly Specimen[] = [
  { name: "0", cls: ui({ padding: 0 }) },
  { name: "1", cls: ui({ padding: tokens.spacing[1] }) },
  { name: "2", cls: ui({ padding: tokens.spacing[2] }) },
  { name: "4", cls: ui({ padding: tokens.spacing[4] }) },
  { name: "8", cls: ui({ padding: tokens.spacing[8] }) },
];

export const MARGINS: readonly Specimen[] = [
  { name: "0", cls: ui({ margin: 0 }) },
  { name: "1", cls: ui({ margin: tokens.spacing[1] }) },
  { name: "2", cls: ui({ margin: tokens.spacing[2] }) },
  { name: "4", cls: ui({ margin: tokens.spacing[4] }) },
  { name: "auto", cls: ui({ marginInline: "auto" }) },
];

export const GAPS: readonly Specimen[] = [
  { name: "0", cls: ui({ gap: 0 }) },
  { name: "1", cls: ui({ gap: tokens.spacing[1] }) },
  { name: "2", cls: ui({ gap: tokens.spacing[2] }) },
  { name: "4", cls: ui({ gap: tokens.spacing[4] }) },
  { name: "8", cls: ui({ gap: tokens.spacing[8] }) },
];

export function SpacingSection() {
  const mark = ui({
    display: "block",
    borderRadius: tokens.radius.sm,
    backgroundColor: tokens.color.accent,
    color: tokens.color.on_accent,
    textAlign: "center",
    textStyle: "code",
  });
  const panel = ui({
    display: "block",
    borderRadius: tokens.radius.sm,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface,
  });
  const row = ui({ display: "flex", alignItems: "center" });
  const pull = ui({
    marginTop: tokens.spacing[4],
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacing[1],
  });
  return (
    <>
      <Family
        title="Padding"
        blurb="The air inside the edge: a marked element in a bordered panel, so the gap reads on all four sides. Each step doubles roughly — the scale is a ramp, not a ruler."
      >
        <ValueRail values={PADDINGS}>
          {(cls) => (
            <span class={`${panel} ${cls}`}>
              <span class={mark}>pad</span>
            </span>
          )}
        </ValueRail>
      </Family>
      <Family
        title="Margin"
        blurb="The air outside the edge: the gap an element keeps from its neighbours. Auto margins stop keeping air and start taking space — the centred tile below holds its row's whole spare width on both sides."
      >
        <ValueRail values={MARGINS} box={TALLFLEX}>
          {(cls) => <span class={`${mark} ${cls}`}>m</span>}
        </ValueRail>
        <div class={FAMILY_DEMO}>
          <Figure cls={pull} label="marginTop: -4 — the tile climbs its own height">
            <Tiles n={1} />
            <b class={`${TILE} ${TILE_SIZE} ${FILL[1]} ${ui({ marginTop: neg(tokens.spacing[4]) })}`} />
          </Figure>
        </div>
      </Family>
      <Family
        title="Gap"
        blurb="The air between siblings, spent by the container rather than the children: three tiles in a row, and the only thing that changes down the rail is the space between them."
      >
        <ValueRail values={GAPS}>
          {(cls) => (
            <span class={`${row} ${cls}`}>
              <Tiles n={3} />
            </span>
          )}
        </ValueRail>
      </Family>
    </>
  );
}


export function TypographySection() {
  const sentence = "A rollback takes under two minutes.";
  const left = ui({ textAlign: "left", textStyle: "body" });
  const center = ui({ textAlign: "center", textStyle: "body" });
  const underline = ui({ textDecorationLine: "underline", textStyle: "body" });
  const strike = ui({ textDecorationLine: "line-through", textStyle: "body" });
  const tinted = ui({
    textDecorationLine: "underline",
    textDecorationColor: tokens.color.accent,
    textStyle: "body",
  });
  const upper = ui({ textTransform: "uppercase", textStyle: "body" });
  const italic = ui({ fontStyle: "italic", textStyle: "body" });
  const tabular = ui({ fontVariantNumeric: "tabular-nums", textStyle: "code" });
  const clipped = ui({
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    textStyle: "body",
  });
  return (
    <>
      <Family
        title="Styles"
        blurb="Every named role the theme declares for words, each shown in its own voice. The theme sets the family, size, weight, tracking, and leading as one decision."
      >
        <ValueRail values={STYLES} box={PROSEBOX}>
          {(cls) => <span class={cls}>{sentence}</span>}
        </ValueRail>
      </Family>
      <Family
        title="Tuning"
        blurb="What a run of prose can still say for itself: where it aligns, what line it wears and in which ink, which case it reads in, and whether its figures align on the digit. The last box is too narrow for its sentence — the ellipsis says so."
      >
        <div class={FAMILY_DEMO}>
          <Figure cls={left} box={PROSEBOX} label='textAlign: "left" — the default, at the edge'>
            <span>{sentence}</span>
          </Figure>
          <Figure cls={center} box={PROSEBOX} label='textAlign: "center" — the line packs middle'>
            <span>{sentence}</span>
          </Figure>
          <Figure cls={underline} box={PROSEBOX} label="underline — the link's line, unlinked">
            <span>{sentence}</span>
          </Figure>
          <Figure cls={strike} box={PROSEBOX} label="line-through — the retracted line">
            <span>{sentence}</span>
          </Figure>
          <Figure cls={tinted} box={PROSEBOX} label="underline in accent — the line takes ink">
            <span>{sentence}</span>
          </Figure>
          <Figure cls={upper} box={PROSEBOX} label='textTransform: "uppercase" — the small caps shout'>
            <span>{sentence}</span>
          </Figure>
          <Figure cls={italic} box={PROSEBOX} label='fontStyle: "italic" — the aside voice'>
            <span>{sentence}</span>
          </Figure>
          <Figure cls={tabular} box={PROSEBOX} label="tabular-nums — 214 over 198, aligned">
            <span>214 198 61</span>
          </Figure>
          <Figure cls={clipped} box={PROSEBOX} label="ellipsis — the narrow box says so">
            <span>{sentence}</span>
          </Figure>
        </div>
      </Family>
    </>
  );
}

// Edges, corners, and shadows. Every border names width, style, and ink.

export const RADII: readonly Specimen[] = [
  { name: "sm", cls: ui({ borderRadius: tokens.radius.sm }) },
  { name: "md", cls: ui({ borderRadius: tokens.radius.md }) },
  { name: "lg", cls: ui({ borderRadius: tokens.radius.lg }) },
  { name: "full", cls: ui({ borderRadius: tokens.radius.full }) },
];

export const SHADOWS: readonly Specimen[] = [
  { name: "sm", cls: ui({ boxShadow: tokens.shadow.sm }) },
  { name: "md", cls: ui({ boxShadow: tokens.shadow.md }) },
  { name: "lg", cls: ui({ boxShadow: tokens.shadow.lg }) },
];

