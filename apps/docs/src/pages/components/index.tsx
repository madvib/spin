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
import { examplesFor, primitiveContracts, primitiveElements } from "@spinjs/preset";
import { ch, cx, em, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";

const MACHINE_SOURCES = exampleSources();
const ELEMENT_ICONS = new Map(primitiveElements.map((element) => [element.name, element.icon]));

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
  dialog: `<div class="w-full max-w-60 rounded-lg border bg-surface-raised p-3 shadow-md"><div class="type-label">Delete environment?</div><p class="mt-1 type-caption text-muted">Production keys will be revoked immediately.</p><div class="mt-3 flex justify-end gap-2"><button type="button" class="secondary s-sm">Cancel</button><button type="button" class="danger s-sm">Delete</button></div></div>`,
  popover: `<div class="flex flex-col items-center gap-2"><button type="button" class="secondary s-sm">Share</button><div class="w-56 rounded-md border bg-surface-raised p-3 shadow-md"><div class="type-caption-emphasized">Invite link</div><div class="mt-1 rounded-sm border bg-surface px-2 py-1 type-code text-muted">spin.dev/s/9f2a</div></div></div>`,
  tooltip: `<div class="flex flex-col items-center gap-2"><div class="rounded-sm border bg-surface-raised px-2 py-1 type-caption shadow-sm">⌘K · Quick search</div><button type="button" class="secondary s-sm">Search</button></div>`,
  "hover-card": `<div class="w-56 rounded-lg border bg-surface-raised p-3 shadow-md"><div class="flex items-center gap-2"><span class="grid h-7 w-7 place-items-center rounded-full bg-primary type-caption-emphasized text-on-primary">AC</span><div><div class="type-label">@ada</div><div class="type-caption text-muted">Maintainer · 42 commits</div></div></div></div>`,
  menu: `<div class="w-40 rounded-md border bg-surface-raised p-1 shadow-md"><div class="flex items-center justify-between rounded-sm bg-surface px-2 py-1 type-caption"><span>Duplicate</span><span class="text-muted">⌘D</span></div><div class="flex items-center justify-between px-2 py-1 type-caption"><span>Rename</span><span class="text-muted">⏎</span></div><div class="mt-1 border-t pt-1 px-2 py-1 type-caption text-semantic-error">Archive</div></div>`,
  "context-menu": `<div class="w-40 rounded-md border bg-surface-raised p-1 shadow-md"><div class="flex items-center justify-between rounded-sm bg-surface px-2 py-1 type-caption"><span>Inspect token</span><span class="text-muted">⌥I</span></div><div class="flex items-center justify-between px-2 py-1 type-caption"><span>Copy class</span><span class="text-muted">⌘C</span></div></div>`,
  toast: `<div class="flex w-60 items-center justify-between gap-2 rounded-md border bg-surface-raised px-3 py-2 shadow-md"><div class="flex items-center gap-2"><span class="${icon("check", { size: "sm" })} text-semantic-success"></span><span class="type-caption-emphasized">Theme published</span></div><span class="type-caption text-muted">Undo</span></div>`,
  "floating-panel": `<div class="w-56 overflow-hidden rounded-lg border bg-surface-raised shadow-md"><div class="flex items-center justify-between border-b px-3 py-2"><span class="type-caption-emphasized">Inspector</span><span class="${icon("close", { size: "sm" })} text-muted"></span></div><div class="p-3 type-caption text-muted">Draggable, resizable workspace tool window.</div></div>`,
  breadcrumbs: `<nav aria-label="Breadcrumb"><ol class="breadcrumbs"><li><a href="#actions">Workspace</a></li><li><a href="#actions">Billing</a></li><li aria-current="page">Invoices</li></ol></nav>`,
  table: `<table class="w-full type-caption"><thead><tr><th>Service</th><th>Status</th></tr></thead><tbody><tr><td>api-edge</td><td><badge class="badge-primary">Healthy</badge></td></tr><tr><td>worker</td><td>24ms</td></tr></tbody></table>`,
  pagination: `<div class="inline-flex items-center gap-1"><button type="button" class="ghost icon s-sm"><span class="${icon("chevron-left", { size: "sm" })}"></span></button><button type="button" class="primary s-sm">1</button><button type="button" class="secondary s-sm">2</button><button type="button" class="secondary s-sm">3</button><button type="button" class="ghost icon s-sm"><span class="${icon("chevron-right", { size: "sm" })}"></span></button></div>`,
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
      <For each={props.groups}>{(group) => <a href={`#${group.id}`}>{group.label}</a>}</For>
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
      <h1>Components</h1>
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
            <h2>{group.label}</h2>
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
                          class={`${row.icon} ${ui({ display: "inline-block", verticalAlign: em(-0.125), fontSize: tokens.icon.sm, flexShrink: 0, color: tokens.color.text_muted, states: { groupHover: { color: tokens.color.primary } } })}`}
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
