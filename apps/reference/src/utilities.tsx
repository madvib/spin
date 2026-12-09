/**
 * THE UTILITIES SIDE — the styling vocabulary, demonstrated rather than listed.
 *
 * Each section covers one family of `ui()` props: what values each prop
 * takes, and a live specimen for every value. The specimens are the
 * reference's own contract — a prop documented here renders here, with the
 * theme's own tokens, or the section is a lie.
 *
 * The named text styles derive from the served themes: the list is generated
 * from the theme documents (`bun run codegen`), so a style the theme stops
 * declaring stops rendering. Counts derive from the data rendered so a
 * number in the rail cannot drift from what the page shows.
 */

import { createMemo, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { RECIPE_SECTIONS } from "@spinjs/spinnaret/organization";
import { animate, cx, neg, pct, rem, translateX, ui, vh } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/primitives";
import { tokens } from "@spinjs/theme/tokens";
import {
  indexTree,
  parseTokens,
  resolveAliases,
} from "@spinjs/theme";
import { THEMES, themeDocuments } from "./themes.ts";
import { STYLES } from "./specimens.gen.ts";
import type { Specimen } from "./specimens.gen.ts";

/* ──────────────────────────────────────────────────────────────────────────
 * VALUES.
 *
 * A swatch names the hex each theme paints a token with, read from the
 * served documents the way the stylesheet reads them: aliases resolved,
 * then the leaf. A token a theme does not restate keeps its base value.
 * ────────────────────────────────────────────────────────────────────────── */

const INDEXES = (() => {
  const out = new Map<string, Record<string, string>>();
  for (const name of THEMES) {
    const doc = themeDocuments[name];
    if (doc === undefined) continue;
    const parsed = parseTokens(doc);
    if (!parsed.ok) continue;
    const leaves = indexTree(resolveAliases(parsed.tree).tree).leaves;
    const values: Record<string, string> = {};
    for (const leaf of Object.values(leaves)) {
      if (typeof leaf.value !== "string") continue;
      values[leaf.path.join(".")] = leaf.value;
    }
    out.set(name, values);
  }
  return out;
})();

/** The served themes that paint colors: swatches compare what paints, not what names. */
const PAINTED_THEMES: readonly string[] = THEMES.filter(
  (name) => INDEXES.get(name)?.["color.surface"] !== undefined,
);

/** One token's painted value per served theme, light mode. Missing reads as a dash, never a crash. */
function valuesFor(path: string): Readonly<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const name of PAINTED_THEMES) {
    out[name] = INDEXES.get(name)?.[path] ?? "—";
  }
  return out;
}

/* ──────────────────────────────────────────────────────────────────────────
 * CHROME.
 *
 * The page furniture: headings, prose, panels, rails. Same visual language
 * the catalog pages wore, so the rewrite changes what is demonstrated and
 * not the room it is demonstrated in.
 * ────────────────────────────────────────────────────────────────────────── */

const PAGE_HEAD = ui({
  marginBottom: tokens.spacing[8],
  display: "flex",
  alignItems: "start",
  justifyContent: "between",
  gap: tokens.spacing[4],
});
const KIND = ui({ textStyle: "code", color: tokens.color.text_muted });
const BADGE = ui({
  flexShrink: 0,
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  textStyle: "code",
  color: tokens.color.text_muted,
});
const SECTION = ui({ marginBottom: tokens.spacing[8] });
const SUBHEAD = ui({
  marginTop: tokens.spacing[8],
  marginBottom: tokens.spacing[2],
  textTransform: "none",
  states: { first: { marginTop: 0 } },
});
const PROSE = ui({ maxWidth: tokens.breakpoint.md, color: tokens.color.text_muted });
const LEAD = ui({
  marginBottom: tokens.spacing[8],
  maxWidth: tokens.breakpoint.md,
  color: tokens.color.text_muted,
});
const FAMILY_DEMO = ui({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "start",
  gap: tokens.spacing[4],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  padding: tokens.spacing[4],
});
const LEGEND = ui({
  marginTop: tokens.spacing[2],
  textStyle: "code",
  color: tokens.color.text_muted,
});
const RAIL_WRAP = ui({
  marginTop: tokens.spacing[4],
  display: "flex",
  flexWrap: "wrap",
  alignItems: "start",
  gap: tokens.spacing[2],
});
const NOTE_BOX = ui({
  marginTop: tokens.spacing[4],
  maxWidth: tokens.breakpoint.md,
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  padding: tokens.spacing[4],
  color: tokens.color.text_muted,
});
const MONO_MUTED = ui({ textStyle: "code", color: tokens.color.text_muted });
const SWATCH_GRID = ui({
  marginTop: tokens.spacing[4],
  display: "grid",
  gridTemplateColumns: { base: 1, md: 2, xl: 4 },
  gap: tokens.spacing[2],
});
const CAP = ui({ textStyle: "code", color: tokens.color.text_muted });

/** The page heading every section carries. */
function PageHead(props: { title: string; sub: string; badge: string }) {
  return (
    <header class={PAGE_HEAD}>
      <div>
        <h2 class={ui({ textStyle: "title" })}>{props.title}</h2>
        <div class={KIND}>{props.sub}</div>
      </div>
      <span class={BADGE}>{props.badge}</span>
    </header>
  );
}

/** One family within a section: its heading, its prose, its specimens. */
function Family(props: { title: string; blurb: string; children: JSX.Element }) {
  return (
    <section class={SECTION}>
      <h3 class={SUBHEAD}>{props.title}</h3>
      <p class={PROSE}>{props.blurb}</p>
      {props.children}
    </section>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 * SAMPLES.
 *
 * The situations specimens are shown in. A prop is legible only in a
 * situation where its effect reads: distributions need three items, overlap
 * needs a stack, clipping needs content larger than its box. Samples take
 * rendered class strings — the ui() calls live with the specimens, where
 * their arguments are literals the stylesheet can read.
 * ────────────────────────────────────────────────────────────────────────── */

const BOX = ui({
  position: "relative",
  height: tokens.spacing[16],
  width: "1/3",
  flexShrink: 0,
  borderRadius: tokens.radius.sm,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  padding: tokens.spacing[1],
});
const TALL = ui({
  position: "relative",
  height: tokens.spacing[16],
  width: "1/4",
  flexShrink: 0,
  borderRadius: tokens.radius.sm,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  padding: tokens.spacing[1],
});
const TALLFLEX = `${TALL} ${ui({ display: "flex" })}`;
/** A text specimen's box: full figure width, growing with the run — a fixed
 *  height clips prose, and prose is what this box is for. */
const PROSEBOX = ui({
  position: "relative",
  width: "full",
  minHeight: tokens.spacing[16],
  flexShrink: 0,
  borderRadius: tokens.radius.sm,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  padding: tokens.spacing[1],
});

/** Three distinct fills, so which item is which is never a guess. */
const FILL = [
  ui({ backgroundColor: tokens.color.surface_sunken }),
  ui({ backgroundColor: tokens.color.primary, color: tokens.color.on_primary }),
  ui({ backgroundColor: tokens.color.secondary, color: tokens.color.on_secondary }),
] as const;

const TILE = ui({
  display: "block",
  flexShrink: 0,
  borderRadius: tokens.radius.sm,
});

/** Three items, because one item cannot show a distribution. */
function Tiles(props: { n: number; cls?: string; size?: string }) {
  const size = props.size ??
    ui({ height: tokens.spacing[4], width: tokens.spacing[8] });
  return (
    <For each={Array.from({ length: props.n }, (_, i) => i)}>
      {(i) => (
        <b class={`${TILE} ${size} ${FILL[i % FILL.length]} ${props.cls ?? ""}`} />
      )}
    </For>
  );
}

/** Three items with their names in them, for the mechanisms where WHICH item
 *  moved is the whole demonstration. */
function Spelled(props: { n: number; cls?: readonly string[] }) {
  const size = ui({ height: tokens.spacing[4], width: tokens.spacing[8] });
  const ink = ui({
    backgroundColor: tokens.color.surface_sunken,
    textAlign: "center",
    textStyle: "code",
  });
  return (
    <For each={Array.from({ length: props.n }, (_, i) => i)}>
      {(i) => (
        <b class={`${TILE} ${size} ${ink} ${props.cls?.[i] ?? ""}`}>
          {"abc"[i]}
        </b>
      )}
    </For>
  );
}

/** One mechanism demonstrated: a labelled box wearing the class under test. */
function Figure(props: {
  cls: string;
  label: string;
  box?: string;
  children: JSX.Element;
}) {
  const frame = ui({
    display: "flex",
    width: "1/3",
    flexShrink: 0,
    minWidth: 0,
    flexDirection: "column",
    alignItems: "start",
    gap: tokens.spacing[1],
    overflow: "hidden",
  });
  return (
    <figure class={frame}>
      <div class={`${props.box ?? BOX} ${props.cls}`}>{props.children}</div>
      <code class={CAP}>{props.label}</code>
    </figure>
  );
}

/** A frame with items competing for one spot — the only arrangement in which
 *  the positioning schemes differ from each other. */
function Frame(props: { children: JSX.Element }) {
  const frame = ui({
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
  return <div class={frame}>{props.children}</div>;
}

const CARD = ui({
  position: "absolute",
  height: tokens.spacing[8],
  width: tokens.spacing[16],
  borderRadius: tokens.radius.sm,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
});

/** Three cards in one frame, each wearing the same class under test. */
function Cards(props: { extra: string; offsets: readonly string[] }) {
  return (
    <Frame>
      <For each={props.offsets}>
        {(o) => <b class={`${CARD} ${props.extra} ${o}`} />}
      </For>
    </Frame>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 * RAILS.
 *
 * A vocabulary, enumerated live: each value rendered in the sample that
 * shows it, with the spelling that produced it. Data-driven, so the count
 * beside a rail is the length of what it shows.
 * ────────────────────────────────────────────────────────────────────────── */

/** A rail of specimens, each in its own figure. */
function ValueRail(props: {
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
function Swatch(props: { name: string; cls: string; path: string }) {
  const fill = ui({
    display: "block",
    height: tokens.spacing[16],
    borderRadius: tokens.radius.sm,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
  });
  const values = valuesFor(props.path);
  return (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
      <span class={`${fill} ${props.cls}`} />
      <code class={CAP}>{props.name}</code>
      <For each={PAINTED_THEMES}>
        {(theme) => (
          <div class={ui({ display: "flex", justifyContent: "between", gap: tokens.spacing[2] })}>
            <span class={MONO_MUTED}>{theme}</span>
            <code class={CAP}>{values[theme]}</code>
          </div>
        )}
      </For>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 * COLORS.
 *
 * One palette reaching three properties: fills, ink, and edges. A swatch is
 * the only honest sample for a colour — the element itself, filled — and the
 * hex beside it is the answer a reader came for.
 * ────────────────────────────────────────────────────────────────────────── */

const FILLS: readonly Specimen[] = [
  { name: "surface", cls: ui({ backgroundColor: tokens.color.surface }) },
  { name: "surface-raised", cls: ui({ backgroundColor: tokens.color.surface_raised }) },
  { name: "surface-sunken", cls: ui({ backgroundColor: tokens.color.surface_sunken }) },
  { name: "field", cls: ui({ backgroundColor: tokens.color.field }) },
  { name: "primary", cls: ui({ backgroundColor: tokens.color.primary }) },
  { name: "secondary", cls: ui({ backgroundColor: tokens.color.secondary }) },
  { name: "accent", cls: ui({ backgroundColor: tokens.color.accent }) },
  { name: "selected", cls: ui({ backgroundColor: tokens.color.selected }) },
  { name: "disabled", cls: ui({ backgroundColor: tokens.color.disabled }) },
  { name: "success", cls: ui({ backgroundColor: tokens.color.semantic.success }) },
  { name: "warning", cls: ui({ backgroundColor: tokens.color.semantic.warning }) },
  { name: "error", cls: ui({ backgroundColor: tokens.color.semantic.error }) },
  { name: "info", cls: ui({ backgroundColor: tokens.color.semantic.info }) },
];

const FILL_PATHS: Readonly<Record<string, string>> = {
  surface: "color.surface",
  "surface-raised": "color.surface-raised",
  "surface-sunken": "color.surface-sunken",
  field: "color.field",
  primary: "color.primary",
  secondary: "color.secondary",
  accent: "color.accent",
  selected: "color.selected",
  disabled: "color.disabled",
  success: "color.semantic.success",
  warning: "color.semantic.warning",
  error: "color.semantic.error",
  info: "color.semantic.info",
};

const INKS: readonly Specimen[] = [
  { name: "text", cls: ui({ color: tokens.color.text }) },
  { name: "text-muted", cls: ui({ color: tokens.color.text_muted }) },
  { name: "link", cls: ui({ color: tokens.color.link }) },
];

const PAIRINGS: readonly (Specimen & { readonly label: string })[] = [
  { name: "on-primary", label: "primary / on-primary", cls: ui({ backgroundColor: tokens.color.primary, color: tokens.color.on_primary }) },
  { name: "on-secondary", label: "secondary / on-secondary", cls: ui({ backgroundColor: tokens.color.secondary, color: tokens.color.on_secondary }) },
  { name: "on-accent", label: "accent / on-accent", cls: ui({ backgroundColor: tokens.color.accent, color: tokens.color.on_accent }) },
  { name: "on-selected", label: "selected / on-selected", cls: ui({ backgroundColor: tokens.color.selected, color: tokens.color.on_selected }) },
  { name: "on-disabled", label: "disabled / on-disabled", cls: ui({ backgroundColor: tokens.color.disabled, color: tokens.color.on_disabled }) },
];

const EDGES: readonly Specimen[] = [
  { name: "border", cls: ui({ borderColor: tokens.color.border }) },
  { name: "border-strong", cls: ui({ borderColor: tokens.color.border_strong }) },
  { name: "focus-ring", cls: ui({ borderColor: tokens.color.focus_ring }) },
];

function ColorsSection() {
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
            {(f) => <Swatch name={f.name} cls={f.cls} path={FILL_PATHS[f.name]!} />}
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

/* ──────────────────────────────────────────────────────────────────────────
 * LAYOUT.
 *
 * What kind of box an element is, where it sits, and how containers place
 * their children. One item proves nothing here — every family shows three.
 * ────────────────────────────────────────────────────────────────────────── */

function LayoutSection() {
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
  const scroller = ui({
    height: tokens.spacing[16],
    width: tokens.spacing[16],
    overflow: "auto",
    borderRadius: tokens.radius.sm,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface_raised,
  });
  const clipped = ui({
    height: tokens.spacing[16],
    width: tokens.spacing[16],
    overflow: "hidden",
    borderRadius: tokens.radius.sm,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface_raised,
  });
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

/* ──────────────────────────────────────────────────────────────────────────
 * SIZING.
 *
 * How big a box declares itself: scale steps, fractions of the parent, and
 * the floors and ceilings that bound it. Bars, because a size reads as a
 * length against its neighbours.
 * ────────────────────────────────────────────────────────────────────────── */

const WIDTHS: readonly Specimen[] = [
  { name: "4", cls: ui({ width: tokens.spacing[4] }) },
  { name: "8", cls: ui({ width: tokens.spacing[8] }) },
  { name: "16", cls: ui({ width: tokens.spacing[16] }) },
  { name: "50%", cls: ui({ width: "50%" }) },
  { name: "1/2", cls: ui({ width: "1/2" }) },
  { name: "full", cls: ui({ width: "full" }) },
];

const HEIGHTS: readonly Specimen[] = [
  { name: "4", cls: ui({ height: tokens.spacing[4] }) },
  { name: "8", cls: ui({ height: tokens.spacing[8] }) },
  { name: "16", cls: ui({ height: tokens.spacing[16] }) },
  { name: "15rem", cls: ui({ height: rem(15) }) },
];

function SizingSection() {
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

/* ──────────────────────────────────────────────────────────────────────────
 * SPACING.
 *
 * The air inside a box, the air around it, and the air between siblings.
 * Padding shows on a marked element in a panel, margin on the gap it keeps,
 * and negative margin on the overlap it takes back.
 * ────────────────────────────────────────────────────────────────────────── */

const PADDINGS: readonly Specimen[] = [
  { name: "0", cls: ui({ padding: 0 }) },
  { name: "1", cls: ui({ padding: tokens.spacing[1] }) },
  { name: "2", cls: ui({ padding: tokens.spacing[2] }) },
  { name: "4", cls: ui({ padding: tokens.spacing[4] }) },
  { name: "8", cls: ui({ padding: tokens.spacing[8] }) },
];

const MARGINS: readonly Specimen[] = [
  { name: "0", cls: ui({ margin: 0 }) },
  { name: "1", cls: ui({ margin: tokens.spacing[1] }) },
  { name: "2", cls: ui({ margin: tokens.spacing[2] }) },
  { name: "4", cls: ui({ margin: tokens.spacing[4] }) },
  { name: "auto", cls: ui({ marginInline: "auto" }) },
];

const GAPS: readonly Specimen[] = [
  { name: "0", cls: ui({ gap: 0 }) },
  { name: "1", cls: ui({ gap: tokens.spacing[1] }) },
  { name: "2", cls: ui({ gap: tokens.spacing[2] }) },
  { name: "4", cls: ui({ gap: tokens.spacing[4] }) },
  { name: "8", cls: ui({ gap: tokens.spacing[8] }) },
];

function SpacingSection() {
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
            <b class={`${TILE} ${ui({ height: tokens.spacing[4], width: tokens.spacing[8] })} ${FILL[1]} ${ui({ marginTop: neg(tokens.spacing[4]) })}`} />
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

/* ──────────────────────────────────────────────────────────────────────────
 * TYPOGRAPHY.
 *
 * Named styles for the roles words play, and the properties that tune a run
 * of prose. Type is read rather than seen, so every specimen is a sentence.
 * ────────────────────────────────────────────────────────────────────────── */

function TypographySection() {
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

/* ──────────────────────────────────────────────────────────────────────────
 * BORDERS.
 *
 * Edges, corners, and the shadows that lift them. An edge needs a width, a
 * style, and an ink — every border here names all three, because a border
 * that names two inherits the third from wherever it lands.
 * ────────────────────────────────────────────────────────────────────────── */

const RADII: readonly Specimen[] = [
  { name: "sm", cls: ui({ borderRadius: tokens.radius.sm }) },
  { name: "md", cls: ui({ borderRadius: tokens.radius.md }) },
  { name: "lg", cls: ui({ borderRadius: tokens.radius.lg }) },
  { name: "full", cls: ui({ borderRadius: tokens.radius.full }) },
];

const SHADOWS: readonly Specimen[] = [
  { name: "sm", cls: ui({ boxShadow: tokens.shadow.sm }) },
  { name: "md", cls: ui({ boxShadow: tokens.shadow.md }) },
  { name: "lg", cls: ui({ boxShadow: tokens.shadow.lg }) },
];

function BordersSection() {
  const chip = ui({
    borderWidth: tokens.border.width,
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.surface,
    padding: tokens.spacing[4],
    textStyle: "code",
    color: tokens.color.text_muted,
  });
  const lift = ui({
    height: tokens.spacing[8],
    width: tokens.spacing[16],
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.surface_raised,
  });
  const stage = ui({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: tokens.radius.sm,
    backgroundColor: tokens.color.surface_sunken,
    padding: tokens.spacing[4],
  });
  return (
    <>
      <Family
        title="Borders"
        blurb="Width, style, and ink on every side — or on one. The bottom rule is the rail's own: it bounds the header from the list it introduces."
      >
        <div class={FAMILY_DEMO}>
          <Figure
            cls={ui({ borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderRadius: tokens.radius.md, backgroundColor: tokens.color.surface, padding: tokens.spacing[4], textStyle: "code", color: tokens.color.text_muted })}
            label="solid — the default edge"
          >
            <span>edge</span>
          </Figure>
          <Figure
            cls={ui({ borderWidth: tokens.border.width, borderStyle: "dashed", borderColor: tokens.color.border, borderRadius: tokens.radius.md, backgroundColor: tokens.color.surface, padding: tokens.spacing[4], textStyle: "code", color: tokens.color.text_muted })}
            label="dashed — the provisional edge"
          >
            <span>edge</span>
          </Figure>
          <Figure
            cls={ui({ borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[4], textStyle: "code", color: tokens.color.text_muted })}
            label="bottom only — the rule under a header"
          >
            <span>edge</span>
          </Figure>
        </div>
      </Family>
      <Family
        title="Radius"
        blurb="The corner's curve, from the small step to the pill. Shown on chips, because a corner needs an edge to round."
      >
        <ValueRail values={RADII}>
          {(cls) => <span class={`${chip} ${cls}`}>chip</span>}
        </ValueRail>
      </Family>
      <Family
        title="Shadow"
        blurb="The lift: a panel over a sunken stage, because a shadow with nothing behind it is a shadow on nothing. Each step up is a step further from the surface."
      >
        <ValueRail values={SHADOWS} box={stage}>
          {(cls) => <span class={`${lift} ${cls}`} />}
        </ValueRail>
      </Family>
      <Family
        title="Outline"
        blurb="Drawn outside the edge, so it never moves layout: the ring keyboard focus wears. The second box holds focus styling without holding focus — what the eye gets is the same ring."
      >
        <div class={FAMILY_DEMO}>
          <Figure
            cls={ui({ outlineWidth: tokens.border.width_2, outlineStyle: "solid", outlineColor: tokens.color.focus_ring, outlineOffset: tokens.spacing[1], borderRadius: tokens.radius.sm, backgroundColor: tokens.color.surface, padding: tokens.spacing[2], textStyle: "code" })}
            label="the focus ring, drawn still"
          >
            <span>focus</span>
          </Figure>
        </div>
      </Family>
    </>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 * EFFECTS.
 *
 * Opacity, the pointer, and the states a control can be in. Opacity shows
 * over stripes, because a fill at half alpha over nothing reads as a tint;
 * cursors show as words, because a cursor cannot be screenshotted.
 * ────────────────────────────────────────────────────────────────────────── */

const OPACITIES: readonly Specimen[] = [
  { name: "1", cls: ui({ opacity: 1 }) },
  { name: "0.5", cls: ui({ opacity: 0.5 }) },
  { name: "0.4", cls: ui({ opacity: 0.4 }) },
  { name: "0", cls: ui({ opacity: 0 }) },
];

const CURSORS: readonly Specimen[] = [
  { name: "pointer", cls: ui({ cursor: "pointer" }) },
  { name: "grab", cls: ui({ cursor: "grab" }) },
  { name: "not-allowed", cls: ui({ cursor: "not-allowed" }) },
];

function EffectsSection() {
  const slab = ui({
    display: "block",
    height: tokens.spacing[8],
    borderRadius: tokens.radius.sm,
    backgroundColor: tokens.color.accent,
  });
  const said = ui({
    borderRadius: tokens.radius.sm,
    backgroundColor: tokens.color.surface,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    padding: tokens.spacing[2],
    textStyle: "code",
    color: tokens.color.text_muted,
  });
  const control = ui({
    display: "inline-flex",
    alignItems: "center",
    borderRadius: tokens.radius.md,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface,
    paddingInline: tokens.spacing[4],
    paddingBlock: tokens.spacing[2],
    textStyle: "body",
    cursor: "pointer",
    states: {
      hover: { borderColor: tokens.color.border_strong },
      focusVisible: {
        outlineWidth: tokens.border.width_2,
        outlineStyle: "solid",
        outlineColor: tokens.color.focus_ring,
      },
      disabled: { opacity: 0.4, cursor: "not-allowed" },
    },
  });
  return (
    <>
      <Family
        title="Opacity"
        blurb="A fill at partial alpha over the sunken stage, so partial reads as partial. One is the control, zero is gone but still laid out — the box holds its room either way."
      >
        <ValueRail values={OPACITIES}>
          {(cls) => <span class={`${slab} ${cls}`} />}
        </ValueRail>
      </Family>
      <Family
        title="Cursor"
        blurb="What the pointer becomes over the box: the hand for actions, the grab for things that move, the refusal for things that cannot. Said in words, because the pointer itself cannot be shown."
      >
        <ValueRail values={CURSORS}>
          {(cls) => <span class={`${said} ${cls}`}>hover me</span>}
        </ValueRail>
      </Family>
      <Family
        title="States"
        blurb="What a control does when the reader reaches it: the edge answers on hover, the ring draws on keyboard focus, and the disabled control fades and refuses the pointer. All three are live — tab to the middle one."
      >
        <div class={FAMILY_DEMO}>
          <Figure cls="" label="hover — the edge answers">
            <span class={control} tabindex="0">hover me</span>
          </Figure>
          <Figure cls="" label="focus-visible — the ring draws for keyboards">
            <span class={control} tabindex="0">tab to me</span>
          </Figure>
          <Figure cls="" label="disabled — faded, pointer refused">
            <span class={control} aria-disabled="true">cannot</span>
          </Figure>
        </div>
      </Family>
    </>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 * TRANSITIONS.
 *
 * What moves, how long it takes, and the curve it follows. Hover a box —
 * the movement is the demonstration. The loop at the end is endless: it
 * spins on the theme's own loop duration, the period of animations that
 * never finish.
 * ────────────────────────────────────────────────────────────────────────── */

const DURATIONS: readonly Specimen[] = [
  { name: "fast", cls: ui({ transitionDuration: tokens.motion.duration.fast }) },
  { name: "base", cls: ui({ transitionDuration: tokens.motion.duration.base }) },
  { name: "slow", cls: ui({ transitionDuration: tokens.motion.duration.slow }) },
];

const EASINGS: readonly Specimen[] = [
  { name: "linear", cls: ui({ transitionTimingFunction: tokens.motion.easing.linear }) },
  { name: "standard", cls: ui({ transitionTimingFunction: tokens.motion.easing.standard }) },
  { name: "decelerate", cls: ui({ transitionTimingFunction: tokens.motion.easing.decelerate }) },
  { name: "accelerate", cls: ui({ transitionTimingFunction: tokens.motion.easing.accelerate }) },
];

function TransitionsSection() {
  const mover = ui({
    display: "block",
    height: tokens.spacing[8],
    width: tokens.spacing[8],
    borderRadius: tokens.radius.sm,
    backgroundColor: tokens.color.accent,
    transitionProperty: "default",
    transitionDuration: tokens.motion.duration.base,
    transitionTimingFunction: tokens.motion.easing.standard,
    states: { hover: { translate: translateX(tokens.spacing[8]) } },
  });
  const tinter = ui({
    display: "block",
    height: tokens.spacing[8],
    width: tokens.spacing[8],
    borderRadius: tokens.radius.sm,
    backgroundColor: tokens.color.accent,
    transitionProperty: "colors",
    transitionDuration: tokens.motion.duration.base,
    transitionTimingFunction: tokens.motion.easing.standard,
    states: { hover: { backgroundColor: tokens.color.primary } },
  });
  const still = ui({
    display: "block",
    height: tokens.spacing[8],
    width: tokens.spacing[8],
    borderRadius: tokens.radius.sm,
    backgroundColor: tokens.color.accent,
    transitionProperty: "none",
    transitionDuration: tokens.motion.duration.base,
    transitionTimingFunction: tokens.motion.easing.standard,
    states: { hover: { translate: translateX(tokens.spacing[8]) } },
  });
  const loop = ui({
    display: "block",
    height: tokens.spacing[16],
    width: tokens.spacing[16],
    borderRadius: tokens.radius.sm,
    backgroundColor: tokens.color.surface_raised,
    animation: animate("spin", tokens.motion.duration.loop, tokens.motion.easing.linear),
  });
  return (
    <>
      <Family
        title="Property"
        blurb="What moves when the state changes: everything by default, colours only for a tint, and nothing when the change should land at once. Hover each box — the movement, or its absence, is the demonstration."
      >
        <div class={FAMILY_DEMO}>
          <Figure cls="" label="default — the box travels">
            <span class={mover} />
          </Figure>
          <Figure cls="" label="colors — the box tints in place">
            <span class={tinter} />
          </Figure>
          <Figure cls="" label="none — the box jumps">
            <span class={still} />
          </Figure>
        </div>
      </Family>
      <Family
        title="Duration"
        blurb="How long the travel takes: the fast step for small acknowledgements, the base for ordinary movement, the slow for the things a reader should notice arriving."
      >
        <ValueRail values={DURATIONS}>
          {(cls) => (
            <span
              class={`${ui({
                display: "block",
                height: tokens.spacing[8],
                width: tokens.spacing[8],
                borderRadius: tokens.radius.sm,
                backgroundColor: tokens.color.accent,
                transitionProperty: "default",
                transitionTimingFunction: tokens.motion.easing.standard,
                states: { hover: { translate: translateX(tokens.spacing[8]) } },
              })} ${cls}`}
            />
          )}
        </ValueRail>
        <p class={NOTE_BOX}>
          The rail shows the durations as paint; hover any box and the travel takes that long. Each box moves the same distance on the same curve — only the clock changes.
        </p>
      </Family>
      <Family
        title="Easing"
        blurb="The curve the travel follows: linear at one unchanging speed, standard easing in and out, decelerate arriving softly, accelerate leaving in a hurry."
      >
        <ValueRail values={EASINGS}>
          {(cls) => (
            <span
              class={`${ui({
                display: "block",
                height: tokens.spacing[8],
                width: tokens.spacing[8],
                borderRadius: tokens.radius.sm,
                backgroundColor: tokens.color.accent,
                transitionProperty: "default",
                transitionDuration: tokens.motion.duration.base,
                states: { hover: { translate: translateX(tokens.spacing[8]) } },
              })} ${cls}`}
            />
          )}
        </ValueRail>
      </Family>
      <Family
        title="Loop"
        blurb="The endless animation: it spins on the loop duration, the period of movement that never finishes, and it never rests. What the easings start, the loop does forever."
      >
        <div class={FAMILY_DEMO}>
          <Figure cls="" label="spin — forever, on the loop">
            <span class={loop} />
          </Figure>
        </div>
      </Family>
    </>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 * COUNTS.
 *
 * What the rail shows beside each section: the live specimens the section
 * renders. Rails contribute their lengths, so a vocabulary that grows moves
 * its count with it; benches contribute their figures, counted where they
 * stand.
 * ────────────────────────────────────────────────────────────────────────── */

export const SECTION_COUNTS: Readonly<Record<string, number>> = {
  colors: FILLS.length + INKS.length + EDGES.length + PAIRINGS.length + 1,
  layout: 4 + 4 + 4 + 5 + 2 + 2,
  sizing: WIDTHS.length + HEIGHTS.length + 3,
  spacing: PADDINGS.length + MARGINS.length + GAPS.length + 1,
  typography: STYLES.length + 9,
  borders: 3 + RADII.length + SHADOWS.length + 1,
  effects: OPACITIES.length + CURSORS.length + 3,
  motion: 3 + DURATIONS.length + EASINGS.length + 1,
};

/* ──────────────────────────────────────────────────────────────────────────
 * PAGES.
 * ────────────────────────────────────────────────────────────────────────── */

const SECTION_BODY: Readonly<Record<string, () => JSX.Element>> = {
  colors: ColorsSection,
  layout: LayoutSection,
  sizing: SizingSection,
  spacing: SpacingSection,
  typography: TypographySection,
  borders: BordersSection,
  effects: EffectsSection,
  motion: TransitionsSection,
};

/** Blurbs where this side's content diverges from the preset's organization. */
const BLURB_OVERRIDES: Readonly<Record<string, string>> = {
  spacing: "Padding, margin, and gap.",
};

export function UtilitiesPage(props: { group: string }) {
  const section = createMemo(() => RECIPE_SECTIONS.find((x) => x.id === props.group));
  const Body = createMemo(() => {
    const found = section();
    return found === undefined ? undefined : SECTION_BODY[found.id];
  });
  const count = createMemo(() => {
    const found = section();
    return found === undefined ? 0 : (SECTION_COUNTS[found.id] ?? 0);
  });
  const blurb = createMemo(() => {
    const found = section();
    return found === undefined
      ? ""
      : (BLURB_OVERRIDES[found.id] ?? found.blurb);
  });
  return (
    <Show
      when={section() !== undefined && Body() !== undefined}
      fallback={
        <header class={PAGE_HEAD}>
          <h2 class={ui({ textStyle: "title" })}>No such section</h2>
        </header>
      }
    >
      <PageHead
        title={section()!.title}
        sub={`spin reference · ${count()} specimens`}
        badge={`${count()} specimens`}
      />
      <p class={LEAD}>{blurb()}</p>
      {Body() !== undefined ? Body()!() : null}
    </Show>
  );
}

/** One section's card on the landing: the title, the count, the blurb. */
function SectionCard(props: { id: string; title: string; blurb: string; count: number }) {
  const card = ui({
    display: "flex",
    width: "full",
    flexDirection: "column",
    alignItems: "start",
    gap: tokens.spacing[2],
    textAlign: "left",
    states: { hover: { borderColor: tokens.color.border_strong } },
  });
  const row = ui({
    display: "flex",
    width: "full",
    alignItems: "center",
    gap: tokens.spacing[2],
  });
  return (
    <button
      type="button"
      onClick={() => (location.hash = `#/utilities/${props.id}`)}
      class={cx(button({ tone: "secondary", size: "lg" }), card)}
    >
      <span class={row}>
        <span class={ui({ textStyle: "body-emphasized" })}>{props.title}</span>
        <span class={ui({ marginInlineStart: "auto", flexShrink: 0, textStyle: "code", color: tokens.color.text_muted })}>
          {props.count}
        </span>
      </span>
      <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>{props.blurb}</span>
    </button>
  );
}

/**
 * The utilities side, at a glance: what the surface is, and where each
 * section lives. Every card links by id, so the rail and the landing route
 * to the same pages the check measures.
 */
export function UtilitiesLanding() {
  const total = RECIPE_SECTIONS.reduce((sum, s) => sum + (SECTION_COUNTS[s.id] ?? 0), 0);
  return (
    <>
      <PageHead
        title="Utilities"
        sub={`spin reference · ${RECIPE_SECTIONS.length} sections · ${total} specimens`}
        badge={`${total} specimens`}
      />
      <p class={LEAD}>
        Every page on this side is drawn by the vocabulary it describes: the
        chrome around a demonstration wears typed calls, so a prop that breaks
        breaks the showcase with it.
      </p>
      <section class={SECTION}>
        <h3 class={SUBHEAD}>Sections</h3>
        <p class={PROSE}>
          The surface cut by what a reader is looking for, not by which file the
          rule lives in.
        </p>
        <div class={ui({ display: "grid", gridTemplateColumns: { base: 1, md: 2 }, gap: tokens.spacing[2] })}>
          <For each={RECIPE_SECTIONS}>
            {(section) => (
              <SectionCard
                id={section.id}
                title={section.title}
                blurb={BLURB_OVERRIDES[section.id] ?? section.blurb}
                count={SECTION_COUNTS[section.id] ?? 0}
              />
            )}
          </For>
        </div>
      </section>
    </>
  );
}
