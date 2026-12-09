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
import { COMPONENT_ICONS, UNIFIED_COMPONENT_GROUPS } from "@spinjs/components";
import { exampleSources } from "@spinjs/components/examples";
import "@spinjs/components/examples";
import { primitiveContracts } from "@spinjs/primitives/contracts";
import { primitiveElements } from "@spinjs/primitives/catalog";
import { examplesFor } from "@spinjs/primitives/fixtures";
import { ch, cx, em, ui } from "@spinjs/spinnaret/runtime";
import { badge, breadcrumbs, button, join, kbd, table } from "@spinjs/primitives";
import { tokens } from "@spinjs/theme/tokens";

const MACHINE_SOURCES = exampleSources();
const ELEMENT_ICONS = new Map(primitiveElements().map((element) => [element.name, element.icon]));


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

const GALLERY_VIGNETTES: Readonly<Record<string, string>> = {
  dialog: `<div class="${ui({ width: "full", maxWidth: tokens.spacing[60], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3], boxShadow: tokens.shadow.md })}"><div class="${ui({ textStyle: "label" })}">Delete environment?</div><p class="${ui({ marginTop: tokens.spacing[1], textStyle: "caption", color: tokens.color.text_muted })}">Production keys will be revoked immediately.</p><div class="${ui({ marginTop: tokens.spacing[3], display: "flex", justifyContent: "end", gap: tokens.spacing[2] })}"><button type="button" class="${button({})}">Cancel</button><button type="button" class="${button({})}">Delete</button></div></div>`,
  popover: `<div class="${ui({ display: "flex", flexDirection: "column", alignItems: "center", gap: tokens.spacing[2] })}"><button type="button" class="${button({})}">Share</button><div class="${ui({ width: tokens.spacing[56], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3], boxShadow: tokens.shadow.md })}"><div class="${ui({ textStyle: "caption-emphasized" })}">Invite link</div><div class="${ui({ marginTop: tokens.spacing[1], borderRadius: tokens.radius.sm, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "code", color: tokens.color.text_muted })}">spin.dev/s/9f2a</div></div></div>`,
  tooltip: `<div class="${ui({ display: "flex", flexDirection: "column", alignItems: "center", gap: tokens.spacing[2] })}"><div class="${ui({ borderRadius: tokens.radius.sm, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "caption", boxShadow: tokens.shadow.sm })}">⌘K · Quick search</div><button type="button" class="${button({})}">Search</button></div>`,
  "hover-card": `<div class="${ui({ width: tokens.spacing[56], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3], boxShadow: tokens.shadow.md })}"><div class="${ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}"><span class="${ui({ display: "grid", height: tokens.spacing[7], width: tokens.spacing[7], placeItems: "center", borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary, textStyle: "caption-emphasized", color: tokens.color.on_primary })}">AC</span><div><div class="${ui({ textStyle: "label" })}">@ada</div><div class="${ui({ textStyle: "caption", color: tokens.color.text_muted })}">Maintainer · 42 commits</div></div></div></div>`,
  menu: `<div class="${ui({ width: tokens.spacing[40], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[1], boxShadow: tokens.shadow.md })}"><div class="${ui({ display: "flex", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.sm, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "caption" })}"><span>Duplicate</span><span class="${ui({ color: tokens.color.text_muted })}">⌘D</span></div><div class="${ui({ display: "flex", alignItems: "center", justifyContent: "between", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "caption" })}"><span>Rename</span><span class="${ui({ color: tokens.color.text_muted })}">⏎</span></div><div class="${ui({ marginTop: tokens.spacing[1], borderTopWidth: tokens.border.width, borderTopStyle: "solid", borderColor: tokens.color.border, paddingTop: tokens.spacing[1], paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "caption", color: tokens.color.semantic.error })}">Archive</div></div>`,
  "context-menu": `<div class="${ui({ width: tokens.spacing[40], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[1], boxShadow: tokens.shadow.md })}"><div class="${ui({ display: "flex", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.sm, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "caption" })}"><span>Inspect token</span><span class="${ui({ color: tokens.color.text_muted })}">⌥I</span></div><div class="${ui({ display: "flex", alignItems: "center", justifyContent: "between", paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "caption" })}"><span>Copy class</span><span class="${ui({ color: tokens.color.text_muted })}">⌘C</span></div></div>`,
  toast: `<div class="${ui({ display: "flex", width: tokens.spacing[60], alignItems: "center", justifyContent: "between", gap: tokens.spacing[2], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], boxShadow: tokens.shadow.md })}"><div class="${ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}"><span class="${cx(icon("check", { size: "sm" }), ui({ color: tokens.color.semantic.success }))}"></span><span class="${ui({ textStyle: "caption-emphasized" })}">Theme published</span></div><span class="${ui({ textStyle: "caption", color: tokens.color.text_muted })}">Undo</span></div>`,
  "floating-panel": `<div class="${ui({ width: tokens.spacing[56], overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, boxShadow: tokens.shadow.md })}"><div class="${ui({ display: "flex", alignItems: "center", justifyContent: "between", borderBottomWidth: tokens.border.width, borderBottomStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2] })}"><span class="${ui({ textStyle: "caption-emphasized" })}">Inspector</span><span class="${cx(icon("close", { size: "sm" }), ui({ color: tokens.color.text_muted }))}"></span></div><div class="${ui({ padding: tokens.spacing[3], textStyle: "caption", color: tokens.color.text_muted })}">Draggable, resizable workspace tool window.</div></div>`,
  breadcrumbs: `<nav aria-label="Breadcrumb"><ol class="${breadcrumbs().root}"><li><a href="#actions" class={ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}>Workspace</a></li><li><a href="#actions" class={ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}>Billing</a></li><li aria-current="page">Invoices</li></ol></nav>`,
  table: `<table class="${cx(table({}), ui({ width: "full", textStyle: "caption" }))}"><thead><tr><th>Service</th><th>Status</th></tr></thead><tbody><tr><td>api-edge</td><td><badge class="${badge({ tone: "primary" })}">Healthy</badge></td></tr><tr><td>worker</td><td>24ms</td></tr></tbody></table>`,
  pagination: `<div class="${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1] })}"><button type="button" class="${button({})}"><span class="${icon("chevron-left", { size: "sm" })}"></span></button><button type="button" class="${button({})}">1</button><button type="button" class="${button({})}">2</button><button type="button" class="${button({})}">3</button><button type="button" class="${button({})}"><span class="${icon("chevron-right", { size: "sm" })}"></span></button></div>`,
  join: `<div class="${ui({ display: "flex", alignItems: "center", justifyContent: "center" })}"><div class="${cx(join().root, ui({ flexWrap: "nowrap" }))}"><button type="button" class="${cx(button({}), join().item)}">Deploy</button><button type="button" class="${cx(button({ tone: "secondary" }), join().item)}">Schedule</button><button type="button" class="${cx(button({ tone: "secondary" }), join().item)}">Rollback</button></div></div>`,
  kbd: `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}"><kbd class="${kbd({})}">⌘</kbd><kbd class="${kbd({})}">⇧</kbd><kbd class="${kbd({})}">⌥</kbd><kbd class="${kbd({})}">⌃</kbd><kbd class="${kbd({})}">Enter</kbd><kbd class="${kbd({})}">Esc</kbd></div>`,
};

const GROUPS: readonly Group[] = UNIFIED_COMPONENT_GROUPS.map((group) => ({
  id: group.id,
  label: group.label,
  rows: group.members.flatMap((member): Row[] => {
    if (member.startsWith("component-")) {
      const name = member.slice("component-".length);
      const stems = MACHINE_SOURCES.get(name);
      if (stems === undefined) return [];
      const first = stems[0]?.stem ?? "basic";
      return [
        {
          name,
          icon: COMPONENT_ICONS[name] ?? icon("box"),
          href: `/components/machine-${name}`,
          mountHtml: GALLERY_VIGNETTES[name] ?? `<${name}-${first}></${name}-${first}>`,
          meta: "Stateful UI",
          kind: "machine",
        },
      ];
    }
    const contract = primitiveContracts[member];
    if (contract === undefined) return [];
    const example = examplesFor(member);
    const firstTag = contract.tags[0];
    return [
      {
        name: member,
        icon: ELEMENT_ICONS.get(member) ?? COMPONENT_ICONS[member] ?? icon("box"),
        href: `/components/${member}`,
        mountHtml: GALLERY_VIGNETTES[member] ?? example?.rows[0]?.html ?? "",
        meta: firstTag !== undefined ? `<${firstTag}>` : "HTML",
        kind: "primitive",
      },
    ];
  }),
})).filter((group) => group.rows.length > 0);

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
      <p class={ui({ maxWidth: ch(65), color: tokens.color.text_muted })}>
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
