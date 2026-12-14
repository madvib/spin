import { icon } from "minimal-ui/icons";
import { createMemo, createSignal, For, onCleanup, Show } from "solid-js";
import { cx, neg, rem, ui, vh } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";
import { RECIPE_SECTIONS } from "@spinjs/spinnaret/organization";
import { createThemeState, Logo, Specimen, ThemePicker, type CatalogEntry, type ThemeState, Web } from "@spinjs/kit";
import { MontagePage } from "./montage.tsx";
import { CATALOG, componentRequirement } from "./catalog.ts";
import { MONTAGE_ROUTE } from "./routes.ts";
import { themeDocuments, THEMES } from "./themes.ts";
import { SECTION_COUNTS, UtilitiesLanding, UtilitiesPage } from "./utilities.tsx";

import type { Accessor } from "solid-js";

const COMPONENTS_ROUTE = "/components";
const UTILITIES_ROUTE = "/utilities";

/** Catalog glyph names → brand glyphs. Literal icon() calls are what the compiler proves; do not generate these. */
const GLYPHS_SM: Readonly<Record<string, string>> = {
  "badge-check": icon("check-circle", { size: "sm" }),
  "bell": icon("bell", { size: "sm" }),
  "box": icon("box", { size: "sm" }),
  "boxes": icon("package", { size: "sm" }),
  "calendar": icon("calendar", { size: "sm" }),
  "calendar-days": icon("calendar", { size: "sm" }),
  "chevron-down": icon("chevron-down", { size: "sm" }),
  "chevron-right": icon("chevron-right", { size: "sm" }),
  "chevrons-left-right": icon("move-horizontal", { size: "sm" }),
  "chevrons-up-down": icon("chevron-down", { size: "sm" }),
  "circle-dot": icon("circle", { size: "sm" }),
  "circle-user": icon("circle-user-round", { size: "sm" }),
  "columns-2": icon("frame", { size: "sm" }),
  "cog": icon("cog", { size: "sm" }),
  "compass": icon("compass", { size: "sm" }),
  "crop": icon("frame", { size: "sm" }),
  "folder-tree": icon("folder", { size: "sm" }),
  "form": icon("file-text", { size: "sm" }),
  "gallery-horizontal": icon("image", { size: "sm" }),
  "gauge": icon("activity", { size: "sm" }),
  "hash": icon("plus", { size: "sm" }),
  "image": icon("image", { size: "sm" }),
  "key-round": icon("key-round", { size: "sm" }),
  "keyboard": icon("layout-grid", { size: "sm" }),
  "layout-list": icon("list", { size: "sm" }),
  "list": icon("list", { size: "sm" }),
  "list-filter": icon("filter", { size: "sm" }),
  "list-ordered": icon("list", { size: "sm" }),
  "list-tree": icon("folder", { size: "sm" }),
  "loader": icon("loader-circle", { size: "sm" }),
  "eye-off": icon("eye-off", { size: "sm" }),
  "scroll": icon("scroll-text", { size: "sm" }),
  "text-cursor": icon("file-text", { size: "sm" }),
  "menu": icon("menu", { size: "sm" }),
  "message-circle": icon("message-square", { size: "sm" }),
  "message-circle-off": icon("message-square", { size: "sm" }),
  "message-square": icon("message-square", { size: "sm" }),
  "minus": icon("minus", { size: "sm" }),
  "mouse-pointer-click": icon("mouse-pointer", { size: "sm" }),
  "navigation": icon("compass", { size: "sm" }),
  "palette": icon("palette", { size: "sm" }),
  "panel-top": icon("monitor", { size: "sm" }),
  "pen-line": icon("pen-tool", { size: "sm" }),
  "pencil": icon("edit", { size: "sm" }),
  "route": icon("map-pin", { size: "sm" }),
  "rows-3": icon("list", { size: "sm" }),
  "sigma": icon("bar-chart-3", { size: "sm" }),
  "sliders-horizontal": icon("settings", { size: "sm" }),
  "square": icon("square", { size: "sm" }),
  "square-check": icon("check-circle", { size: "sm" }),
  "square-dashed": icon("square-dashed", { size: "sm" }),
  "square-mouse-pointer": icon("mouse-pointer-2", { size: "sm" }),
  "star": icon("star", { size: "sm" }),
  "sun-moon": icon("sun", { size: "sm" }),
  "table-2": icon("layout-grid", { size: "sm" }),
  "tag": icon("layers", { size: "sm" }),
  "tags": icon("layers", { size: "sm" }),
  "timer": icon("clock", { size: "sm" }),
  "toggle-left": icon("circle", { size: "sm" }),
  "toggle-right": icon("check-circle", { size: "sm" }),
  "triangle-alert": icon("warning", { size: "sm" }),
  "upload": icon("upload", { size: "sm" }),
  "whole-word": icon("align-left", { size: "sm" }),
};
const GLYPHS_MD: Readonly<Record<string, string>> = {
  "badge-check": icon("check-circle", { size: "md" }),
  "bell": icon("bell", { size: "md" }),
  "box": icon("box", { size: "md" }),
  "boxes": icon("package", { size: "md" }),
  "calendar": icon("calendar", { size: "md" }),
  "calendar-days": icon("calendar", { size: "md" }),
  "chevron-down": icon("chevron-down", { size: "md" }),
  "chevron-right": icon("chevron-right", { size: "md" }),
  "chevrons-left-right": icon("move-horizontal", { size: "md" }),
  "chevrons-up-down": icon("chevron-down", { size: "md" }),
  "circle-dot": icon("circle", { size: "md" }),
  "circle-user": icon("circle-user-round", { size: "md" }),
  "columns-2": icon("frame", { size: "md" }),
  "cog": icon("cog", { size: "md" }),
  "compass": icon("compass", { size: "md" }),
  "crop": icon("frame", { size: "md" }),
  "folder-tree": icon("folder", { size: "md" }),
  "form": icon("file-text", { size: "md" }),
  "gallery-horizontal": icon("image", { size: "md" }),
  "gauge": icon("activity", { size: "md" }),
  "hash": icon("plus", { size: "md" }),
  "image": icon("image", { size: "md" }),
  "key-round": icon("key-round", { size: "md" }),
  "keyboard": icon("layout-grid", { size: "md" }),
  "layout-list": icon("list", { size: "md" }),
  "list": icon("list", { size: "md" }),
  "list-filter": icon("filter", { size: "md" }),
  "list-ordered": icon("list", { size: "md" }),
  "list-tree": icon("folder", { size: "md" }),
  "loader": icon("loader-circle", { size: "md" }),
  "eye-off": icon("eye-off", { size: "md" }),
  "scroll": icon("scroll-text", { size: "md" }),
  "text-cursor": icon("file-text", { size: "md" }),
  "menu": icon("menu", { size: "md" }),
  "message-circle": icon("message-square", { size: "md" }),
  "message-circle-off": icon("message-square", { size: "md" }),
  "message-square": icon("message-square", { size: "md" }),
  "minus": icon("minus", { size: "md" }),
  "mouse-pointer-click": icon("mouse-pointer", { size: "md" }),
  "navigation": icon("compass", { size: "md" }),
  "palette": icon("palette", { size: "md" }),
  "panel-top": icon("monitor", { size: "md" }),
  "pen-line": icon("pen-tool", { size: "md" }),
  "pencil": icon("edit", { size: "md" }),
  "route": icon("map-pin", { size: "md" }),
  "rows-3": icon("list", { size: "md" }),
  "sigma": icon("bar-chart-3", { size: "md" }),
  "sliders-horizontal": icon("settings", { size: "md" }),
  "square": icon("square", { size: "md" }),
  "square-check": icon("check-circle", { size: "md" }),
  "square-dashed": icon("square-dashed", { size: "md" }),
  "square-mouse-pointer": icon("mouse-pointer-2", { size: "md" }),
  "star": icon("star", { size: "md" }),
  "sun-moon": icon("sun", { size: "md" }),
  "table-2": icon("layout-grid", { size: "md" }),
  "tag": icon("layers", { size: "md" }),
  "tags": icon("layers", { size: "md" }),
  "timer": icon("clock", { size: "md" }),
  "toggle-left": icon("circle", { size: "md" }),
  "toggle-right": icon("check-circle", { size: "md" }),
  "triangle-alert": icon("warning", { size: "md" }),
  "upload": icon("upload", { size: "md" }),
  "whole-word": icon("align-left", { size: "md" }),
};

/** One catalog glyph, sized; unknown names fall back to the box glyph. */
function glyphFor(raw: string | undefined, size: "sm" | "md"): string {
  const glyphs = size === "sm" ? GLYPHS_SM : GLYPHS_MD;
  return glyphs[raw ?? ""] ?? icon("box", { size });
}

/** Kit theme state over this app's theme documents. */
function useTheme(): ThemeState {
  return createThemeState({
    documents: themeDocuments,
    initialTheme: "minimal",
    initialMode: "system",
    storage: { theme: "spin-theme", mode: "spin-mode" },
    followSystem: true,
  });
}

/** Segmented-switch tile: transparent until current; hover moves the edge only (text token is ink-inverted in console). minHeight 0 drops the button height floor. */
const SURFACE_LINK = ui({
  flex: 1,
  minHeight: 0,
  minWidth: 0,
  justifyContent: "center",
  whiteSpace: "nowrap",
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: "transparent",
  backgroundColor: "transparent",
  paddingInline: tokens.spacing[1],
  paddingBlock: tokens.spacing[1],
  textStyle: "caption",
  textTransform: "none",
  color: tokens.color.text_muted,
  fontStyle: "normal",
  boxShadow: "none",
  states: { hover: { borderColor: tokens.color.border_strong } },
});

/** The paint a current tile adds: strong edge, raised surface. Shared by the switch and the rail rows. */
const CURRENT_TILE = ui({
  borderColor: tokens.color.border_strong,
  backgroundColor: tokens.color.surface_raised,
});

/** The group either switch or toggle is drawn in. */
const SEGMENT_GROUP = ui({
  display: "flex",
  width: "full",
  minWidth: 0,
  flexShrink: 0,
  gap: tokens.spacing[1],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  padding: tokens.spacing[1],
});

/** Rail row shared by both surfaces: full-width tile, start-aligned (button primitive centers bare controls). */
const RAIL_LINK = ui({
  display: "flex",
  width: "full",
  alignItems: "center",
  gap: tokens.spacing[2],
  justifyContent: "start",
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: "transparent",
  backgroundColor: "transparent",
  padding: tokens.spacing[2],
  textAlign: "left",
  textStyle: "body",
  textTransform: "none",
  color: tokens.color.text_muted,
  fontStyle: "normal",
  boxShadow: "none",
  states: { hover: { backgroundColor: tokens.color.surface_raised } },
});

/** Rail group band: outranks its rows in size/weight/ink; wider air above than below. */
const RAIL_BAND = ui({
  marginTop: tokens.spacing[4],
  marginBottom: tokens.spacing[2],
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[2],
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  textStyle: "body-emphasized",
  textTransform: "none",
  states: { first: { marginTop: 0 } },
});

/** Rail list heading: outranks group bands (three rail levels, three sizes). */
const RAIL_HEAD = ui({
  marginBottom: tokens.spacing[2],
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[2],
  paddingInline: tokens.spacing[2],
  paddingTop: tokens.spacing[3],
  textStyle: "heading",
  textTransform: "none",
  states: { first: { marginTop: 0 } },
});

/** What the rail says when the search has left it nothing to say. */
const RAIL_EMPTY = ui({
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  textStyle: "caption",
  color: tokens.color.text_muted,
});

/** Glyph beside a page title: muted, theme-sized. */
const TITLE_ICON = ui({
  marginTop: tokens.spacing[1],
  flexShrink: 0,
  color: tokens.color.text_muted,
});

/** Section sub-heading: theme step, never smaller than items under it. */
const SUBHEAD = ui({
  marginTop: tokens.spacing[8],
  marginBottom: tokens.spacing[2],
  textTransform: "none",
  states: { first: { marginTop: 0 } },
});

/** Rail search field chrome; the input strips its own (see SEARCH_INPUT). */
const SEARCH_FIELD = ui({
  display: "flex",
  minWidth: 0,
  flexDirection: "row",
  alignItems: "center",
  gap: tokens.spacing[2],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.field,
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  textStyle: "caption",
});
// Invariant: input inside SEARCH_FIELD drops its own border/padding/height — the field supplies all three.
const SEARCH_INPUT = ui({
  width: "full",
  minHeight: 0,
  borderColor: "transparent",
  backgroundColor: "transparent",
  padding: 0,
  textStyle: "caption",
});

/** The quiet way out of a specimen: a link-shaped button. */
const QUIET_BUTTON = ui({
  alignSelf: "start",
  display: "inline-flex",
  minHeight: 0,
  alignItems: "center",
  gap: tokens.spacing[1],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: "transparent",
  backgroundColor: "transparent",
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  textStyle: "code",
  textTransform: "none",
  color: tokens.color.text_muted,
  fontStyle: "normal",
  boxShadow: "none",
  states: { hover: { borderColor: tokens.color.border_strong } },
});

/** Specimen panel: grows to content; padding stays at the page step. */
const SPECIMEN_PANEL = ui({
  minHeight: tokens.spacing[16],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "dashed",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  padding: tokens.spacing[6],
  boxShadow: tokens.shadow.sm,
});

/** The measure a specimen's content is set at. */
const SPECIMEN_MEASURE = ui({ maxWidth: tokens.breakpoint.md });

/** The measure and ink of page prose. */
const PROSE = ui({ maxWidth: tokens.breakpoint.md, color: tokens.color.text_muted });

/** Rail/section label truncated to one line. */
const TRUNC_LABEL = ui({
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

/** Muted code text (kind labels, counts). */
const MUTED_CODE = ui({ textStyle: "code", color: tokens.color.text_muted });

/** Count pinned to a row's trailing edge. */
const COUNT_BADGE = ui({
  marginInlineStart: "auto",
  flexShrink: 0,
  textStyle: "code",
  color: tokens.color.text_muted,
});

/** Rail: sticky/full-height at sm+, stacked bounded block below (list scrolls inside). */
const RAIL_NAV = ui({
  position: { base: "relative", sm: "sticky" },
  top: 0,
  display: "flex",
  height: { base: "auto", sm: vh(100) },
  maxHeight: { base: vh(60), sm: vh(100) },
  width: { base: "full", sm: rem(16) },
  flexShrink: 0,
  flexDirection: "column",
  borderInlineEndWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
});
/** The sticky header chrome: brand row, theme row, pulled to the rail's edges. */
const APP_HEADER = ui({
  position: "sticky",
  top: 0,
  zIndex: tokens.z_index.dropdown,
  marginInline: neg(tokens.spacing[4]),
  marginTop: neg(tokens.spacing[4]),
  marginBottom: tokens.spacing[2],
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[1],
  borderBottomWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  paddingInline: tokens.spacing[4],
  paddingBlock: tokens.spacing[2],
});


/** Landing specimens: button, badge, alert — first example each, from the catalog. */
const FEATURED: readonly CatalogEntry[] = ["button", "badge", "alert"].flatMap((id) => {
  const entry = CATALOG.entryFor("primitive", id);
  return entry === undefined ? [] : [entry];
});

function PrimitivePage(props: { id: string; onLoad?: string }) {
  const fixture = createMemo(() => CATALOG.referenceEntryFor(props.id));
  return (
    <Show when={fixture()} fallback={<p class={ui({ textStyle: "body" })}>Not found</p>}>
      {(f) => (
        <>
          <header
            class={ui({
              marginBottom: tokens.spacing[8],
              display: "flex",
              alignItems: "start",
              justifyContent: "between",
              gap: tokens.spacing[4],
            })}
          >
            <div class={ui({ display: "flex", alignItems: "start", gap: tokens.spacing[2] })}>
              <i class={cx(glyphFor(f().icon ?? "cog", "sm"), TITLE_ICON)} aria-hidden="true" />
              <div>
                <h2 class={ui({ textStyle: "title" })}>{f().title}</h2>
                <div class={MUTED_CODE}>{f().kind}</div>
                <Show when={f().kind === "machine"}>
                  <div
                    class={ui({
                      marginTop: tokens.spacing[1],
                      textStyle: "caption",
                      color: tokens.color.text_muted,
                    })}
                  >
                    {componentRequirement(f())}
                  </div>
                </Show>
              </div>
            </div>
            <span
              class={ui({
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
              })}
            >
              {f().examples.length} examples
            </span>
          </header>
          <p class={PROSE}>{f().note}</p>
          <For each={[...f().examples]}>
            {(e) => (
              <Specimen
                name={e.name}
                html={e.html}
                source={e.source}
                onLoad={e.onLoad ?? f().onLoad ?? props.onLoad}
                overlay={f().overlay}
              />
            )}
          </For>
        </>
      )}
    </Show>
  );
}

/** One specimen on the landing: a component, as a consumer writes it. */
function FeaturedSpecimen(props: { entry: CatalogEntry }) {
  const page = props.entry;
  return (
    <Show when={page}>
      <section
        class={ui({
          display: "flex",
          minWidth: 0,
          flexDirection: "column",
          gap: tokens.spacing[2],
        })}
      >
        <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
          <i class={cx(glyphFor(page.icon, "md"), ui({ color: tokens.color.text_muted }))} aria-hidden="true" />
          <h4 class={ui({ textStyle: "label" })}>{page.title}</h4>
        </div>
        <div class={SPECIMEN_PANEL}>
          <div class={SPECIMEN_MEASURE} innerHTML={page.examples[0].html} />
        </div>
        <button
          type="button"
          onClick={() => (location.hash = `#${page.referenceHash}`)}
          class={QUIET_BUTTON}
        >
          <i class={icon("arrow-right")} />
          open {page.title.toLowerCase()}
        </button>
      </section>
    </Show>
  );
}

/** Landing index row (alphabetical). */
function IndexRow(props: { entry: CatalogEntry }) {
  const page = props.entry;
  return (
    <button
      type="button"
      onClick={() => (location.hash = `#${page.referenceHash}`)}
      class={cx(
        button({ tone: "secondary", size: "sm" }),
        ui({
          display: "flex",
          width: "full",
          alignItems: "center",
          gap: tokens.spacing[2],
          textAlign: "left",
          states: { hover: { borderColor: tokens.color.border_strong } },
        }),
      )}
    >
      <i
        class={cx(glyphFor(page.icon, "md"), ui({ flexShrink: 0, color: tokens.color.text_muted }))}
        aria-hidden="true"
      />
      <span
        class={ui({
          minWidth: 0,
          flex: 1,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          textStyle: "body",
        })}
      >
        {page.title}
      </span>
      <span class={cx(MUTED_CODE, ui({ flexShrink: 0 }))}>{page.examples.length}</span>
    </button>
  );
}

/** Landing: mark, featured specimens, alphabetical index. Navigation lives in the rail. */
function LandingPage() {
  const components = createMemo(() =>
    [...CATALOG.entries].sort((a, b) => a.title.localeCompare(b.title)),
  );
  return (
    <>
      <header class={ui({ marginBottom: tokens.spacing[8] })}>
        <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[3] })}>
          <Web
            class={ui({
              height: tokens.spacing[5],
              width: tokens.spacing[5],
              flexShrink: 0,
              color: tokens.color.primary,
            })}
          />
          <h2 class={ui({ textStyle: "title" })}>Primitives</h2>
        </div>
        <div class={MUTED_CODE}>spin reference · {CATALOG.entries.length} components</div>
        <p class={PROSE}>
          A verification layer and primitives for agent-authored UI. The tag is the component and
          the theme is the only value source: nothing in this app carries a color, a space or a
          radius that is not a token.
        </p>
      </header>

      <section class={ui({ marginBottom: tokens.spacing[8] })}>
        <h3 class={SUBHEAD}>Specimens</h3>
        <p class={PROSE}>
          Three of the {CATALOG.primitives.length}, rendered from the markup a consumer writes — no wrapper,
          no adapter, the rules beside the rule they came from.
        </p>
        <div
          class={ui({
            display: "grid",
            gridTemplateColumns: { base: 1, lg: 2, xl: 3 },
            gap: tokens.spacing[4],
          })}
        >
          <For each={FEATURED}>{(entry) => <FeaturedSpecimen entry={entry} />}</For>
        </div>
      </section>

      <section class={ui({ marginBottom: tokens.spacing[8] })}>
        <h3 class={SUBHEAD}>Index</h3>
        <p class={PROSE}>
          Every component, alphabetical, with the number of examples each one carries.
        </p>
        <div
          class={ui({
            display: "grid",
            gridTemplateColumns: { base: 1, md: 2, xl: 3 },
            gap: tokens.spacing[2],
          })}
        >
          <For each={components()}>{(entry) => <IndexRow entry={entry} />}</For>
        </div>
      </section>
    </>
  );
}

/** Rail header: brand lockup (not a control) + theme picker. Search lives in the rail list it filters. */
function AppHeader(props: { state: ThemeState }) {
  return (
    <div class={APP_HEADER}>
      <div
        class={ui({
          display: "flex",
          alignItems: "center",
          gap: tokens.spacing[2],
          paddingBlock: tokens.spacing[4],
        })}
      >
        <Logo size="sm" />
      </div>
      <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
        <span class={cx(MUTED_CODE, ui({ flexShrink: 0 }))}>theme</span>
        <ThemePicker state={props.state} class={ui({ minWidth: 0, flex: 1 })} />
      </div>
    </div>
  );
}

/** Rail row union: components carry a glyph, sections carry a utility count. */
interface RailRow {
  readonly id: string;
  readonly title: string;
  readonly icon?: string;
  readonly count?: number;
}

/** Rail: header, surface switch, search filter, banded list. Empty groups are hidden. */
function Rail(props: {
  route: Accessor<string>;
  query: Accessor<string>;
  setQuery: (query: string) => void;
  state: ThemeState;
}) {
  const [kindFilter, setKindFilter] = createSignal<"all" | "primitive" | "machine">("all");
  const needle = createMemo(() => props.query().trim().toLowerCase());
  const utilities = () => props.route().startsWith(UTILITIES_ROUTE);
  // Montage is a page, not a component surface: the switch is its only rail control.
  const montage = () => props.route().startsWith(MONTAGE_ROUTE);

  const components = createMemo(() =>
    [...CATALOG.entries]
      .filter((entry) => entry.title.toLowerCase().includes(needle()))
      .sort((a, b) => a.title.localeCompare(b.title)),
  );

  const sections = createMemo(() =>
    RECIPE_SECTIONS.filter((s) => s.title.toLowerCase().includes(needle())),
  );

  const shown = () => (utilities() ? sections().length : components().length);
  const total = () => (utilities() ? RECIPE_SECTIONS.length : CATALOG.entries.length);

  const visible = createMemo(() => new Set(components().map((entry) => entry.key)));

  /** Rail groups: catalog groups (components) or recipe sections (utilities). */
  const groups = createMemo<
    readonly {
      readonly label: string;
      readonly id?: string;
      readonly count?: number;
      readonly rows: readonly RailRow[];
    }[]
  >(() =>
    utilities()
      ? sections().map((sec) => ({
          label: sec.title,
          id: sec.id,
          count: SECTION_COUNTS[sec.id] ?? 0,
          // Utilities sections navigate by band name; they have no row pages.
          rows: [],
        }))
      : CATALOG.groups.map((group) => ({
          label: group.label,
          rows: group.entries
            .filter(
              (entry) =>
                (kindFilter() === "all" || entry.kind === kindFilter()) && visible().has(entry.key),
            )
            .map((entry) => ({
              id: entry.referenceHash.slice(COMPONENTS_ROUTE.length + 1),
              title: entry.title,
              icon: entry.icon,
            })),
        })).filter((group) => group.rows.length > 0),
  );

  return (
    <nav class={RAIL_NAV}>
      <div
        class={ui({
          flexShrink: 0,
          paddingInline: tokens.spacing[4],
          paddingTop: tokens.spacing[4],
          paddingBottom: tokens.spacing[3],
        })}
      >
        <AppHeader state={props.state} />
        <div class={SEGMENT_GROUP}>
          <button
            type="button"
            onClick={() => (location.hash = `#${UTILITIES_ROUTE}`)}
            aria-current={utilities() || undefined}
            class={cx(SURFACE_LINK, utilities() && CURRENT_TILE)}
          >
            utilities
          </button>
          <button
            type="button"
            onClick={() => (location.hash = `#${COMPONENTS_ROUTE}`)}
            aria-current={(!utilities() && !montage()) || undefined}
            class={cx(SURFACE_LINK, !utilities() && !montage() && CURRENT_TILE)}
          >
            primitives
          </button>
          <button
            type="button"
            onClick={() => (location.hash = `#${MONTAGE_ROUTE}`)}
            aria-current={montage() || undefined}
            class={cx(SURFACE_LINK, montage() && CURRENT_TILE)}
          >
            themes
          </button>
        </div>
        <Show when={!montage()}>
          <label class={SEARCH_FIELD}>
            <i
              class={cx(icon("search", { size: "sm" }), ui({ flexShrink: 0, color: tokens.color.text_muted }))}
              aria-hidden="true"
            />
            <input
              type="search"
              value={props.query()}
              onInput={(event) => props.setQuery(event.currentTarget.value)}
              aria-label="Filter the rail"
              class={SEARCH_INPUT}
            />
          </label>
          <Show when={!utilities()}>
            <div
              role="group"
              aria-label="Component kind"
              class={ui({ display: "flex", gap: tokens.spacing[1] })}
            >
              <For each={["all", "primitive", "machine"] as const}>
                {(kind) => (
                  <button
                    type="button"
                    aria-pressed={kindFilter() === kind}
                    onClick={() => setKindFilter(kind)}
                    class={cx(
                      "button-bare",
                      ui({
                        borderRadius: tokens.radius.sm,
                        paddingInline: tokens.spacing[2],
                        paddingBlock: tokens.spacing[1],
                        textStyle: "caption",
                        color: tokens.color.text_muted,
                      }),
                      kindFilter() === kind && ui({ backgroundColor: tokens.color.surface_raised }),
                    )}
                  >
                    {kind === "all" ? "all" : kind === "primitive" ? "primitives" : "interactive"}
                  </button>
                )}
              </For>
            </div>
          </Show>
        </Show>
      </div>
      <div
        class={ui({
          minHeight: 0,
          flex: 1,
          overflowY: "auto",
          paddingInline: tokens.spacing[4],
          paddingBottom: tokens.spacing[4],
        })}
      >
        <div class={RAIL_HEAD}>
          <span>{montage() ? "themes" : utilities() ? "sections" : "components"}</span>
          <span class={ui({ textStyle: "code" })}>
            {montage()
              ? `${THEMES.length}`
              : needle() === ""
                ? `${total()}`
                : `${shown()} of ${total()}`}
          </span>
        </div>
        <Show
          when={!montage() && groups().length > 0}
          fallback={
            <p class={RAIL_EMPTY}>
              {montage()
                ? "Every language, side by side. The page compares them."
                : `No ${utilities() ? "section" : "component"} matches “${props.query()}”.`}
            </p>
          }
        >
          <For each={groups()}>
            {(group) => (
              <>
                {/* Row-less group is its own row (utilities sections). */}
                <Show when={group.rows.length === 0}>
                  <button
                    type="button"
                    onClick={() => (location.hash = `#${UTILITIES_ROUTE}/${group.id ?? ""}`)}
                    aria-current={routeSection(props.route()) === (group.id ?? "") || undefined}
                    class={cx(
                      "button-ghost",
                      RAIL_LINK,
                      routeSection(props.route()) === (group.id ?? "") && CURRENT_TILE,
                    )}
                  >
                    <span class={TRUNC_LABEL}>{group.label}</span>
                    <span class={COUNT_BADGE}>{group.count}</span>
                  </button>
                </Show>
                <Show when={group.rows.length > 0}>
                  <div class={RAIL_BAND}>{group.label}</div>
                </Show>
                <For each={group.rows}>
                  {(row) => {
                    const current = () =>
                      utilities()
                        ? routeSection(props.route()) === row.id
                        : props.route() === `${COMPONENTS_ROUTE}/${row.id}`;
                    return (
                      <button
                        type="button"
                        onClick={() =>
                          (location.hash = `#${utilities() ? UTILITIES_ROUTE : COMPONENTS_ROUTE}/${row.id}`)
                        }
                        aria-current={current() || undefined}
                        class={cx(RAIL_LINK, current() && CURRENT_TILE)}
                      >
                        <Show when={row.icon !== undefined}>
                          <i class={glyphFor(row.icon, "md")} aria-hidden="true" />
                        </Show>
                        <span class={TRUNC_LABEL}>{row.title}</span>
                        <Show when={row.count !== undefined}>
                          <span class={COUNT_BADGE}>{row.count}</span>
                        </Show>
                      </button>
                    );
                  }}
                </For>
              </>
            )}
          </For>
        </Show>
      </div>
    </nav>
  );
}

/** Utilities section named by a route; "" for the bare route. */
function routeSection(route: string): string {
  const parts = route.split("/");
  if (parts[1] !== "utilities") return "";
  return parts[2] ?? "";
}

export default function App() {
  const state = useTheme();
  const [query, setQuery] = createSignal("");
  const [route, setRoute] = createSignal(location.hash.slice(1) || COMPONENTS_ROUTE);
  const onHash = () => setRoute(location.hash.slice(1) || COMPONENTS_ROUTE);
  addEventListener("hashchange", onHash);
  onCleanup(() => removeEventListener("hashchange", onHash));

  const primitiveId = createMemo(() => {
    const parts = route().split("/");
    return parts[1] === "components" && (parts[2] ?? "") !== "" ? parts[2] : undefined;
  });
  const utilities = createMemo(() => route().startsWith(UTILITIES_ROUTE));
  const sectionId = createMemo(() => routeSection(route()));
  const montage = createMemo(() => route().startsWith(MONTAGE_ROUTE));
  const landing = createMemo(() => primitiveId() === undefined && !utilities() && !montage());

  return (
    <div class={ui({ display: "flex", minHeight: vh(100), backgroundColor: tokens.color.surface })}>
      {/* minWidth:0 on the flex wrapper (not only main) lets the column shrink below content. */}
      <div
        class={ui({
          display: "flex",
          flexDirection: { base: "column", sm: "row" },
          minWidth: 0,
          flex: 1,
          alignItems: { base: "stretch", sm: "start" },
        })}
      >
        <Rail route={route} query={query} setQuery={setQuery} state={state} />
        <main
          class={ui({
            minWidth: 0,
            flex: 1,
            padding: { base: tokens.spacing[4], sm: tokens.spacing[8] },
            paddingBottom: tokens.spacing[16],
          })}
        >
          <Show when={primitiveId()} keyed>
            {(id) => <PrimitivePage id={id} />}
          </Show>
          <Show when={landing()}>
            <LandingPage />
          </Show>
          <Show when={utilities()}>
            <Show when={sectionId() !== ""} fallback={<UtilitiesLanding />}>
              <UtilitiesPage group={sectionId()} />
            </Show>
          </Show>
          <Show when={montage()}>
            <MontagePage />
          </Show>
        </main>
      </div>
    </div>
  );
}
