/**
 * The components gallery — the elements themselves, live, as the imagery.
 *
 * One taxonomy, one list: each purpose group holds its elements and its
 * machines together, and the kind filter narrows the same list instead of
 * printing a second gallery under duplicate headings. The groups are the
 * ones the docs rail, the studio rail, and the reference rail draw.
 */
import { icon } from "spin/icons";
import { For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { A, useSearchParams } from "@solidjs/router";
import { CATALOG } from "../../shell/catalog.ts";
import { cx, em, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";


/**
 * Card-footer glyphs, resolved through static icon() calls: the catalogs
 * carry semantic names (primitives) and preset-era `i-lucide-*` strings
 * (machines), neither of which is a class the compiler emits, and many of
 * those names are not in this project's brand map at all. The literal calls
 * below are what let the compiler prove each glyph, so catalog names the
 * brand does not serve map to the closest glyph it does; unknown names fall
 * back to the box glyph the catalogs themselves default to.
 */
const GLYPHS: Readonly<Record<string, string>> = {
  "badge-check": icon("check-circle", { size: "sm" }),
  bell: icon("bell", { size: "sm" }),
  box: icon("box", { size: "sm" }),
  boxes: icon("package", { size: "sm" }),
  calendar: icon("calendar", { size: "sm" }),
  "calendar-days": icon("calendar", { size: "sm" }),
  "chevron-down": icon("chevron-down", { size: "sm" }),
  "chevron-right": icon("chevron-right", { size: "sm" }),
  "chevrons-left-right": icon("move-horizontal", { size: "sm" }),
  "chevrons-up-down": icon("chevron-down", { size: "sm" }),
  "circle-dot": icon("circle", { size: "sm" }),
  "circle-user": icon("circle-user-round", { size: "sm" }),
  "columns-2": icon("frame", { size: "sm" }),
  compass: icon("compass", { size: "sm" }),
  crop: icon("frame", { size: "sm" }),
  "folder-tree": icon("folder", { size: "sm" }),
  form: icon("file-text", { size: "sm" }),
  "gallery-horizontal": icon("image", { size: "sm" }),
  gauge: icon("activity", { size: "sm" }),
  hash: icon("plus", { size: "sm" }),
  image: icon("image", { size: "sm" }),
  "key-round": icon("key-round", { size: "sm" }),
  keyboard: icon("layout-grid", { size: "sm" }),
  "layout-list": icon("list", { size: "sm" }),
  list: icon("list", { size: "sm" }),
  "list-filter": icon("filter", { size: "sm" }),
  "list-ordered": icon("list", { size: "sm" }),
  "list-tree": icon("folder", { size: "sm" }),
  loader: icon("loader-circle", { size: "sm" }),
  "eye-off": icon("eye-off", { size: "sm" }),
  "scroll": icon("scroll-text", { size: "sm" }),
  "text-cursor": icon("file-text", { size: "sm" }),
  menu: icon("menu", { size: "sm" }),
  "message-circle": icon("message-square", { size: "sm" }),
  "message-circle-off": icon("message-square", { size: "sm" }),
  "message-square": icon("message-square", { size: "sm" }),
  minus: icon("minus", { size: "sm" }),
  "mouse-pointer-click": icon("mouse-pointer", { size: "sm" }),
  navigation: icon("compass", { size: "sm" }),
  palette: icon("palette", { size: "sm" }),
  "panel-top": icon("monitor", { size: "sm" }),
  "pen-line": icon("pen-tool", { size: "sm" }),
  pencil: icon("edit", { size: "sm" }),
  route: icon("map-pin", { size: "sm" }),
  "rows-3": icon("list", { size: "sm" }),
  sigma: icon("bar-chart-3", { size: "sm" }),
  "sliders-horizontal": icon("settings", { size: "sm" }),
  square: icon("square", { size: "sm" }),
  "square-check": icon("check-circle", { size: "sm" }),
  "square-dashed": icon("square-dashed", { size: "sm" }),
  "square-mouse-pointer": icon("mouse-pointer-2", { size: "sm" }),
  star: icon("star", { size: "sm" }),
  "sun-moon": icon("sun", { size: "sm" }),
  "table-2": icon("layout-grid", { size: "sm" }),
  tag: icon("layers", { size: "sm" }),
  tags: icon("layers", { size: "sm" }),
  timer: icon("clock", { size: "sm" }),
  "toggle-left": icon("circle", { size: "sm" }),
  "toggle-right": icon("check-circle", { size: "sm" }),
  "triangle-alert": icon("warning", { size: "sm" }),
  upload: icon("upload", { size: "sm" }),
  "whole-word": icon("align-left", { size: "sm" }),
};

type Kind = "primitive" | "machine";

interface Row {
  readonly name: string;
  readonly icon: string;
  readonly href: string;
  readonly mountHtml: string;
  readonly meta: string;
  readonly kind: Kind;
}

interface Group {
  readonly id: string;
  readonly label: string;
  readonly rows: readonly Row[];
}

/**
 * The gallery rows, read off the shipped catalog: one row per entry the
 * detail routes serve, with the entry's own first example as the card's
 * live (inert) preview — mounted, never a hand-drawn lookalike.
 */
const GROUPS: readonly Group[] = CATALOG.groups.map((group) => ({
  id: group.id,
  label: group.label,
  rows: group.entries.map((entry): Row => ({
    name: entry.title,
    icon: entry.icon ?? "box",
    href: entry.docsHref,
    mountHtml: entry.thumbnailHtml,
    meta:
      entry.kind === "machine"
        ? "Stateful UI"
        : entry.tags?.[0] !== undefined
          ? `<${entry.tags[0]}>`
          : "HTML",
    kind: entry.kind,
  })),
}));

const KINDS: readonly {
  readonly id: "all" | Kind;
  readonly label: string;
  readonly note: string;
  readonly href: string;
}[] = [
  {
    id: "all",
    label: "All",
    note: "Native HTML elements & stateful UI components",
    href: "/components",
  },
  {
    id: "primitive",
    label: "HTML Elements",
    note: "Styled native HTML tags — CSS only, zero JS (@spinjs/dev)",
    href: "/components?kind=primitives",
  },
  {
    id: "machine",
    label: "Interactive UI",
    note: "Accessible stateful components — copyable markup + statecharts (@spinjs/components)",
    href: "/components?kind=machines",
  },
];

/** The groups the current filter keeps, in the taxonomy's order. */
function groupsFor(kind: "all" | Kind): readonly Group[] {
  if (kind === "all") return GROUPS;
  return GROUPS.map((group) => ({
    ...group,
    rows: group.rows.filter((row) => row.kind === kind),
  })).filter((group) => group.rows.length > 0);
}

function GroupNav(props: { groups: readonly Group[] }): JSX.Element {
  return (
    <nav
      class={ui({
        marginTop: tokens.spacing[6],
        display: "flex",
        flexWrap: "wrap",
        columnGap: tokens.spacing[4],
        rowGap: tokens.spacing[1],
        textStyle: "body",
      })}
      aria-label="component groups"
    >
      <For each={props.groups}>{(group) => <a href={`#${group.id}`} class={ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}>{group.label}</a>}</For>
    </nav>
  );
}

export default function ComponentsIndex(): JSX.Element {
  const [params] = useSearchParams();
  const kind = (): "all" | Kind => {
    const value = params["kind"];
    return value === "primitives" ? "primitive" : value === "machines" ? "machine" : "all";
  };
  const groups = () => groupsFor(kind());
  const countOf = (id: "all" | Kind): number =>
    GROUPS.reduce(
      (total, group) => total + group.rows.filter((row) => id === "all" || row.kind === id).length,
      0,
    );

  return (
    <main
      class={ui({
        marginInline: "auto",
        width: "full",
        maxWidth: tokens.breakpoint.lg,
        paddingInline: tokens.spacing[6],
        paddingBlock: tokens.spacing[10],
      })}
    >
      <h1 class={ui({ textStyle: "display" })}>Components</h1>
      <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
        Native HTML elements and interactive UI components, rendered live in the active design
        language. Select any card for live variations, copyable markup, and styling tokens.
      </p>

      <div
        class={ui({
          marginTop: tokens.spacing[5],
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: tokens.spacing[3],
        })}
      >
        <nav
          class={ui({
            display: "inline-flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: tokens.spacing[1],
            borderRadius: tokens.radius.lg,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface_raised,
            padding: tokens.spacing[1],
          })}
          aria-label="component kind"
        >
          <For each={KINDS}>
            {(entry) => (
              <A
                href={entry.href}
                class={cx(
                  ui({
                    display: "inline-flex",
                    height: tokens.spacing[7],
                    alignItems: "center",
                    gap: tokens.spacing[2],
                    borderRadius: tokens.radius.md,
                    paddingInline: tokens.spacing[3],
                    textDecorationLine: "none",
                    transitionProperty: "colors",
                    transitionDuration: tokens.motion.duration.fast,
                  }),
                  kind() === entry.id
                    ? ui({
                        backgroundColor: tokens.color.primary,
                        color: tokens.color.on_primary,
                        textStyle: "caption-emphasized",
                      })
                    : ui({
                        color: tokens.color.text_muted,
                        textStyle: "caption",
                        states: { hover: { backgroundColor: tokens.color.surface } },
                      }),
                )}
              >
                <span>{entry.label}</span>
                <span class={ui({ opacity: 0.75 })}>{countOf(entry.id)}</span>
              </A>
            )}
          </For>
        </nav>
        <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
          {KINDS.find((entry) => entry.id === kind())?.note}
        </span>
      </div>
      <GroupNav groups={groups()} />

      <For each={groups()}>
        {(group) => (
          <section
            class={ui({ marginTop: tokens.spacing[10], scrollMarginTop: tokens.spacing[20] })}
            id={group.id}
          >
            <h2 class={ui({ textStyle: "title" })}>{group.label}</h2>
            <div
              class={ui({
                marginTop: tokens.spacing[4],
                display: "grid",
                gap: tokens.spacing[4],
                gridTemplateColumns: { sm: 2, lg: 3 },
              })}
            >
              <For each={group.rows}>
                {(row) => (
                  <A
                    href={row.href}
                    class={cx(
                      "group",
                      ui({
                        display: "flex",
                        height: "full",
                        flexDirection: "column",
                        overflow: "hidden",
                        borderRadius: tokens.radius.lg,
                        borderWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        backgroundColor: tokens.color.surface_raised,
                        textDecoration: "none",
                        color: tokens.color.text,
                        boxShadow: tokens.shadow.sm,
                        transitionProperty: "colors",
                        transitionDuration: tokens.motion.duration.fast,
                        states: { hover: { borderColor: tokens.color.border_strong } },
                      }),
                    )}
                  >
                    <div
                      ref={(el) => {
                        el.inert = true;
                      }}
                      class={ui({
                        pointerEvents: "none",
                        display: "flex",
                        minHeight: tokens.spacing[36],
                        flex: 1,
                        userSelect: "none",
                        alignItems: "center",
                        justifyContent: "center",
                        overflow: "hidden",
                        borderBottomWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        backgroundColor: tokens.color.surface,
                        padding: tokens.spacing[4],
                      })}
                    >
                      <Show
                        when={row.mountHtml !== ""}
                        fallback={
                          <span
                            class={ui({ textStyle: "caption", color: tokens.color.text_muted })}
                          >
                            Typography & layout utility
                          </span>
                        }
                      >
                        <div
                          class={ui({
                            display: "flex",
                            width: "full",
                            minWidth: 0,
                            maxWidth: "full",
                            alignItems: "center",
                            justifyContent: "center",
                            overflow: "hidden",
                          })}
                          innerHTML={row.mountHtml}
                        />
                      </Show>
                    </div>
                    <div
                      class={ui({
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "between",
                        gap: tokens.spacing[2],
                        paddingInline: tokens.spacing[4],
                        paddingBlock: tokens.spacing[3],
                      })}
                    >
                      <span
                        class={ui({
                          display: "flex",
                          minWidth: 0,
                          alignItems: "center",
                          gap: tokens.spacing[2],
                          textStyle: "label",
                        })}
                      >
                        <i
                          class={`${GLYPHS[row.icon.replace(/^i-lucide-/, "")] ?? GLYPHS["box"]!} ${ui({ display: "inline-block", verticalAlign: em(-0.125), fontSize: tokens.icon.sm, flexShrink: 0, color: tokens.color.text_muted, states: { groupHover: { color: tokens.color.primary } } })}`}
                          aria-hidden="true"
                        />
                        <span
                          class={ui({
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          })}
                        >
                          {row.name}
                        </span>
                      </span>
                      <span
                        class={ui({
                          flexShrink: 0,
                          borderRadius: tokens.radius.sm,
                          borderWidth: tokens.border.width,
                          borderStyle: "solid",
                          borderColor: tokens.color.border,
                          backgroundColor: tokens.color.surface,
                          paddingInline: tokens.spacing[2],
                          paddingBlock: 0,
                          textStyle: "code",
                          color: tokens.color.text_muted,
                        })}
                      >
                        {row.meta}
                      </span>
                    </div>
                  </A>
                )}
              </For>
            </div>
          </section>
        )}
      </For>
    </main>
  );
}
