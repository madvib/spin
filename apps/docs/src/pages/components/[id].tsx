/**
 * components/[id] — one primitive's contract, from the same two sources
 * of truth as the index. The id arrives as a route param.
 *
 * Each example renders as a live `<Specimen>`: the component as a consumer
 * writes it, the markup behind it, and the copy control for the markup.
 */
import { icon } from "spin/icons";
import { createMemo, createSignal, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import {
  type PrimitiveContract,
  primitiveContracts,
} from "@spinjs/primitives/contracts";
import {
  examplesFor,
  type ClassDoc,
} from "@spinjs/primitives/fixtures";
import { ELEMENT_ROLES } from "@spinjs/theme";
import { exampleSources } from "@spinjs/components/examples";
import "@spinjs/components/examples";
import * as library from "@spinjs/components";
import { A, Navigate, useParams } from "@solidjs/router";
import { Specimen } from "@spinjs/kit";
import { EXAMPLE_ONLOAD } from "@spinjs/dev/examples";
import { COMPONENT_ALIASES, COMPONENT_GROUPS } from "../../shell/nav.ts";
import { Chip, Section } from "../../ui/index.ts";
import { ExampleRow } from "../../playground/example-row.tsx";

/** A machine or controller export, read off the library namespace. */
import { ch, cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { button, table, meter, progress } from "@spinjs/primitives";
interface ComponentHandle {
  readonly fields?: readonly string[];
  readonly events?: Readonly<Record<string, { readonly on: string }>>;
  readonly manifest?: {
    readonly parts: readonly string[];
    readonly slots: readonly string[];
    readonly readers: readonly string[];
    readonly methods: readonly string[];
    readonly commands: readonly string[];
    readonly events: readonly string[];
  };
}

/** The library's export name for a kebab-case machine id. */
function exportOf(name: string): string {
  if (name === "tags-input") return "tags";
  if (name === "cascade-select") return "cascade";
  return name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

/** The live contract handle for a machine id, if the library exports it. */
function handleOf(name: string): ComponentHandle | undefined {
  const handle = (library as unknown as Record<string, unknown>)[exportOf(name)];
  if (handle === undefined || handle === null) return undefined;
  if (typeof handle !== "function" && typeof handle !== "object") return undefined;
  return handle as ComponentHandle;
}

/** Every component id in rail order, for the prev/next footer. */
const RAIL_ORDER: readonly string[] = COMPONENT_GROUPS.flatMap((group) =>
  group.items.map((item) => (item.href.includes("/machine-") ? `machine-${item.name}` : item.name)),
);

/**
 * Machines whose examples open floating panels: their specimens leave
 * overflow visible, or the panel is cut at the card's edge.
 */
const OVERLAY_MACHINES: ReadonlySet<string> = new Set([
  "cascade-select",
  "color-picker",
  "combobox",
  "date-input",
  "date-picker",
  "floating-panel",
  "hover-card",
  "menu",
  "mode-picker",
  "navigation-menu",
  "popover",
  "select",
  "tags-input",
  "theme-picker",
  "tooltip",
]);

const ELEMENT_SUMMARIES: Readonly<Record<string, string>> = {
  button:
    "Actions and form triggers with semantic variants, three sizes, and theme-driven press physics.",
  badge: "Compact status labels and counts in neutral, brand, and semantic tones.",
  alert: "Inline callouts for status updates, warnings, and actionable notices.",
  dialog: "Modal and non-modal native <dialog> overlays with focus trapping and backdrop scrim.",
  panel:
    "Elevated floating surfaces and selectable item lists for menus, popovers, and command palettes.",
  field: "Single-line inputs, textareas, and native selects sharing one height and focus ring.",
  checkbox:
    'Binary and indeterminate selection boxes styled directly on native <input type="checkbox">.',
  radio: 'Mutually exclusive option controls on native <input type="radio">.',
  switch: 'Immediate on/off toggle state built on <input type="checkbox" role="switch">.',
  range: 'Continuous and stepped numeric sliders on native <input type="range">.',
  progress: "Determinate and indeterminate completion bars on native <progress>.",
  meter: "Capacity and threshold gauges on native <meter>.",
  table: "Data tables with tabular alignment, sticky headers, and optional zebra rows.",
  details: "Collapsible native <details> and <summary> sections with animated disclosure markers.",
  fieldset:
    "Grouped form controls inside a bordered <fieldset> with a <legend> title and shared disabled state.",
  hr: "Horizontal, dashed, and vertical section dividers on native <hr>.",
  breadcrumbs: "Hierarchical trail navigation using semantic ordered lists.",
  join: " horizontally attached button and input groups with shared borders and outer radii.",
  kbd: "Keyboard shortcut caps styled for inline hints and command menus.",
  stat: "Key metric readouts pairing a headline figure with label and trend context.",
  skeleton: "Loading placeholders that pulse smoothly while content resolves.",
  label:
    "Accessible form field captions with automatic inline alignment for checkboxes and radios.",
  icon: "Sized vector glyphs aligned to text and button heights.",
  prose:
    "Long-form article typography for headings, paragraphs, lists, blockquotes, and code blocks.",
  swatch: "Compact color sample chips driven by the --swatch custom property.",
  tooltip: "Lightweight floating hint boxes triggered by native popover state.",
};

export default function ComponentPage(): JSX.Element {
  const params = useParams<{ id: string }>();
  const [copiedPrimitiveCli, setCopiedPrimitiveCli] = createSignal(false);
  const copyPrimitiveCli = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(`npx spin primitive copy ${params.id}`);
    }
    setCopiedPrimitiveCli(true);
    window.setTimeout(() => setCopiedPrimitiveCli(false), 1200);
  };
  const sources = exampleSources();
  const contract = createMemo<PrimitiveContract | undefined>(() => primitiveContracts[params.id]);
  const machineId = createMemo(() => {
    if (params.id.startsWith("machine-")) return params.id.slice("machine-".length);
    if (primitiveContracts[params.id] === undefined && sources.has(params.id)) return params.id;
    return null;
  });
  const examples = createMemo(() => examplesFor(params.id));
  const known = createMemo(() => !!contract() || machineId() !== null);
  const position = createMemo(() => RAIL_ORDER.indexOf(params.id));
  const prev = createMemo(() => (position() > 0 ? RAIL_ORDER[position() - 1] : undefined));
  const next = createMemo(() =>
    position() >= 0 && position() < RAIL_ORDER.length - 1 ? RAIL_ORDER[position() + 1] : undefined,
  );
  const category = createMemo(
    () =>
      COMPONENT_GROUPS.find((group) => group.items.some((item) => item.name === params.id))?.label,
  );
  const alias = createMemo(() => COMPONENT_ALIASES[params.id]);
  const summary = createMemo(() => ELEMENT_SUMMARIES[params.id]?.trim() ?? examples()?.note ?? "");

  const page = (
    <Show when={known()} fallback={<NotFound id={params.id} />}>
      <Show
        when={machineId() === null}
        fallback={<MachineDetail name={machineId() ?? ""} prev={prev()} next={next()} />}
      >
        <main
          class={ui({
            marginInline: "auto",
            width: "full",
            maxWidth: tokens.breakpoint.lg,
            paddingInline: tokens.spacing[6],
            paddingBlock: tokens.spacing[8],
          })}
        >
          <span
            class={ui({
              display: "block",
              textStyle: "overline",
              textTransform: "uppercase",
              color: tokens.color.text_muted,
            })}
          >
            {category() ? `${category()} · HTML Element` : "HTML Element"}
          </span>
          <div
            class={ui({
              marginTop: tokens.spacing[1],
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "between",
              gap: tokens.spacing[3],
            })}
          >
            <h1 class={ui({ textStyle: "display" })}>{params.id}</h1>
            <div
              class={ui({
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: tokens.spacing[2],
              })}
            >
              <Show when={contract()!.tags.length > 0}>
                <For each={contract()!.tags}>{(tag) => <code class={ui({ textStyle: "code" })}>&lt;{tag}&gt;</code>}</For>
              </Show>
              <Show when={params.id !== "icon"}>
                <button
                  type="button"
                  onClick={copyPrimitiveCli}
                  aria-label="Copy CLI primitive command"
                  class={cx(
                    button({ tone: "subtle", size: "xs" }),
                    ui({
                      display: "inline-flex",
                      height: tokens.spacing[8],
                      alignItems: "center",
                      gap: tokens.spacing[2],
                      textStyle: "code",
                      color: tokens.color.text_muted,
                      transitionProperty: "colors",
                    }),
                  )}
                >
                  <span class={ui({ color: tokens.color.primary })}>$</span>
                  <span>npx spin primitive copy {params.id}</span>
                  <span
                    class={
                      copiedPrimitiveCli()
                        ? cx(icon("check", { size: "sm" }), ui({ color: tokens.color.semantic.success }))
                        : icon("copy", { size: "sm" })
                    }
                    aria-hidden="true"
                  />
                </button>
              </Show>
            </div>
          </div>
          <Show when={summary() !== ""}>
            <p class={ui({ maxWidth: ch(65), color: tokens.color.text_muted })}>{summary()}</p>
          </Show>

          <div
            class={ui({
              marginTop: tokens.spacing[6],
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[2],
            })}
          >
            <For each={examples()?.rows}>
              {(row) => (
                <Specimen
                  name={row.name}
                  html={row.html}
                  source={(row as { readonly source?: string }).source}
                  onLoad={examples()?.onLoad}
                  overlay={machineId() !== null && OVERLAY_MACHINES.has(machineId()!)}
                />
              )}
            </For>
          </div>

          <Show when={(examples()?.classes ?? []).length > 0}>
            <Section title="Calls & elements">
              <div
                class={ui({
                  marginTop: tokens.spacing[3],
                  overflowX: "auto",
                  borderRadius: tokens.radius.lg,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface,
                })}
              >
                <ClassTable classes={examples()?.classes ?? []} />
              </div>
            </Section>
          </Show>

          <Show when={contract()!.component.length > 0}>
            <Section title="Theme tokens">
              <div
                class={ui({
                  marginTop: tokens.spacing[3],
                  overflowX: "auto",
                  borderRadius: tokens.radius.lg,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface,
                })}
              >
                <table
                  class={cx(
                    table({ wrap: "true" }),
                    ui({ width: "full", borderCollapse: "collapse", textAlign: "left" }),
                  )}
                >
                  <thead>
                    <tr
                      class={ui({
                        borderBottomWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        backgroundColor: tokens.color.surface_raised,
                        color: tokens.color.text_muted,
                      })}
                    >
                      <th>Token</th>
                      <th>Type</th>
                      <th>Default</th>
                    </tr>
                  </thead>
                  <tbody>
                    <For each={contract()!.component}>
                      {(token) => (
                        <tr
                          class={ui({
                            borderBottomWidth: tokens.border.width,
                            borderStyle: "solid",
                            borderColor: tokens.color.border,
                            states: {
                              last: {
                                borderBottomWidth: 0,
                                borderStyle: "solid",
                                borderColor: tokens.color.border,
                              },
                            },
                          })}
                        >
                          <td class={ui({ textStyle: "code", color: tokens.color.primary })}>
                            <code class={ui({ textStyle: "code" })}>{token.path}</code>
                          </td>
                          <td class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                            {token.type}
                          </td>
                          <td class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                            {token.value}
                          </td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
            </Section>
          </Show>

          <PrevNextNav prev={prev()} next={next()} />
        </main>
      </Show>
    </Show>
  );

  return (
    <Show when={alias()} fallback={page}>
      {(target) => <Navigate href={`/components/${target()}`} />}
    </Show>
  );
}

function PrevNextNav(props: { prev?: string; next?: string }): JSX.Element {
  const labelOf = (id: string): string =>
    id.startsWith("machine-") ? id.slice("machine-".length) : id;
  return (
    <nav
      class={ui({
        marginTop: tokens.spacing[10],
        display: "flex",
        alignItems: "center",
        justifyContent: "between",
        gap: tokens.spacing[4],
        borderTopWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        paddingTop: tokens.spacing[6],
      })}
      aria-label="more components"
    >
      <Show when={props.prev} fallback={<span />}>
        {(name) => (
          <A
            href={`/components/${name()}`}
            class={ui({
              color: tokens.color.text_muted,
              textDecorationLine: "none",
              states: { hover: { color: tokens.color.primary } },
            })}
          >
            ← {labelOf(name())}
          </A>
        )}
      </Show>
      <Show when={props.next} fallback={<span />}>
        {(name) => (
          <A
            href={`/components/${name()}`}
            class={ui({
              color: tokens.color.text_muted,
              textDecorationLine: "none",
              states: { hover: { color: tokens.color.primary } },
            })}
          >
            {labelOf(name())} →
          </A>
        )}
      </Show>
    </nav>
  );
}
function ClassTable(props: { classes: readonly ClassDoc[] }): JSX.Element {
  return (
    <table
      class={cx(table({ wrap: "true" }), ui({ width: "full", borderCollapse: "collapse", textAlign: "left" }))}
    >
      <thead>
        <tr
          class={ui({
            borderBottomWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface_raised,
            color: tokens.color.text_muted,
          })}
        >
          <th>Call / Element</th>
          <th>Type</th>
          <th>Description</th>
        </tr>
      </thead>
      <tbody>
        <For each={props.classes}>
          {(item) => (
            <tr
              class={ui({
                borderBottomWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                states: {
                  last: {
                    borderBottomWidth: 0,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                  },
                },
              })}
            >
              <td
                class={ui({
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                  textStyle: "code",
                  color: tokens.color.primary,
                })}
              >
                <code class={ui({ textStyle: "code" })}>{item.name}</code>
              </td>
              <td
                class={ui({
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                  textStyle: "code",
                  color: tokens.color.text_muted,
                })}
              >
                <span
                  class={ui({
                    display: "inline-flex",
                    alignItems: "center",
                    borderRadius: tokens.radius.sm,
                    borderWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                    backgroundColor: tokens.color.surface_raised,
                    paddingInline: tokens.spacing[2],
                    paddingBlock: 0,
                    textStyle: "code",
                  })}
                >
                  {item.kind}
                </span>
              </td>
              <td class={ui({ color: tokens.color.text_muted })}>{item.description}</td>
            </tr>
          )}
        </For>
      </tbody>
    </table>
  );
}

function MachineDetail(props: { name: string; prev?: string; next?: string }): JSX.Element {
  const rows = () => exampleSources().get(props.name) ?? [];
  const handle = () => handleOf(props.name);
  const manifest = () => handle()?.manifest;
  const category = () =>
    COMPONENT_GROUPS.find((group) => group.items.some((item) => item.name === props.name))?.label;
  const events = (): readonly (readonly [string, string])[] =>
    Object.entries(handle()?.events ?? {}).map(([dom, contract]) => [dom, contract.on] as const);
  const componentTokens = () =>
    ELEMENT_ROLES.filter((role) => role.group === props.name).map((role) => ({
      path: role.path,
      type: role.type,
      value: role.value,
    }));
  const [copiedCli, setCopiedCli] = createSignal(false);
  const cliCommand = () => `npx spin component copy ${props.name} basic`;
  const copyCli = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(cliCommand());
    }
    setCopiedCli(true);
    window.setTimeout(() => setCopiedCli(false), 1200);
  };

  return (
    <main
      class={ui({
        marginInline: "auto",
        minWidth: 0,
        width: "full",
        maxWidth: tokens.breakpoint.lg,
        paddingInline: tokens.spacing[6],
        paddingBlock: tokens.spacing[8],
      })}
    >
      <span
        class={ui({
          display: "block",
          textStyle: "overline",
          textTransform: "uppercase",
          color: tokens.color.text_muted,
        })}
      >
        {category() ? `${category()} · Interactive UI` : "Interactive UI"}
      </span>
      <div
        class={ui({
          marginTop: tokens.spacing[1],
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[3],
        })}
      >
        <h1 class={ui({ textStyle: "display" })}>{props.name}</h1>
        <div
          class={ui({
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: tokens.spacing[2],
          })}
        >
          <button
            type="button"
            onClick={copyCli}
            aria-label="Copy CLI scaffold command"
            class={cx(
              button({ tone: "subtle", size: "xs" }),
              ui({
                display: "inline-flex",
                height: tokens.spacing[8],
                alignItems: "center",
                gap: tokens.spacing[2],
                textStyle: "code",
                color: tokens.color.text_muted,
                transitionProperty: "colors",
              }),
            )}
          >
            <span class={ui({ color: tokens.color.primary })}>$</span>
            <span>{cliCommand()}</span>
            <span
              class={
                copiedCli()
                  ? cx(icon("check", { size: "sm" }), ui({ color: tokens.color.semantic.success }))
                  : icon("copy", { size: "sm" })
              }
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      <div class={ui({ marginTop: tokens.spacing[6] })}>
        <For each={rows()}>
          {(row) => (
            <ExampleRow
              name={row.stem}
              overlay
              html={`<${props.name}-${row.stem} class="${ui({ display: "flex", width: "full", minWidth: 0, flexDirection: "column", alignItems: "center" })}"></${props.name}-${row.stem}>`}
              source={row.html}
              onLoad={EXAMPLE_ONLOAD[`${props.name}/${row.stem}`]}
            />
          )}
        </For>
      </div>

      <Show when={handle() !== undefined}>
        <Section title="Props & events">
          <Show when={(handle()?.fields ?? []).length > 0}>
            <h3 class={ui({ textStyle: "heading" })}>Props</h3>
            <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] })}>
              <For each={handle()?.fields ?? []}>{(field) => <Chip>{field}</Chip>}</For>
            </div>
          </Show>
          <Show when={events().length > 0}>
            <h3 class={ui({ textStyle: "heading" })}>Events</h3>
            <div
              class={ui({
                overflowX: "auto",
                borderRadius: tokens.radius.lg,
                borderWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                backgroundColor: tokens.color.surface,
              })}
            >
              <table
                class={cx(
                  table({ wrap: "true" }),
                  ui({ width: "full", borderCollapse: "collapse", textAlign: "left" }),
                )}
              >
                <thead>
                  <tr
                    class={ui({
                      borderBottomWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface_raised,
                      color: tokens.color.text_muted,
                    })}
                  >
                    <th>DOM event</th>
                    <th>Callback prop</th>
                  </tr>
                </thead>
                <tbody>
                  <For each={events()}>
                    {([dom, prop]) => (
                      <tr
                        class={ui({
                          borderBottomWidth: tokens.border.width,
                          borderStyle: "solid",
                          borderColor: tokens.color.border,
                          states: {
                            last: {
                              borderBottomWidth: 0,
                              borderStyle: "solid",
                              borderColor: tokens.color.border,
                            },
                          },
                        })}
                      >
                        <td class={ui({ textStyle: "code", color: tokens.color.primary })}>
                          <code class={ui({ textStyle: "code" })}>{dom}</code>
                        </td>
                        <td class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                          <code class={ui({ textStyle: "code" })}>{prop}</code>
                        </td>
                      </tr>
                    )}
                  </For>
                </tbody>
              </table>
            </div>
          </Show>
          <Show when={(manifest()?.parts ?? []).length > 0 || (manifest()?.slots ?? []).length > 0}>
            <h3 class={ui({ textStyle: "heading" })}>Template anatomy</h3>
            <div
              class={ui({
                overflowX: "auto",
                borderRadius: tokens.radius.lg,
                borderWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                backgroundColor: tokens.color.surface,
              })}
            >
              <table
                class={cx(
                  table({ wrap: "true" }),
                  ui({ width: "full", borderCollapse: "collapse", textAlign: "left" }),
                )}
              >
                <tbody>
                  <Show when={(manifest()?.parts ?? []).length > 0}>
                    <tr
                      class={ui({
                        borderBottomWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        states: {
                          last: {
                            borderBottomWidth: 0,
                            borderStyle: "solid",
                            borderColor: tokens.color.border,
                          },
                        },
                      })}
                    >
                      <th>Parts</th>
                      <td class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                        {(manifest()?.parts ?? []).join(", ")}
                      </td>
                    </tr>
                  </Show>
                  <Show when={(manifest()?.slots ?? []).length > 0}>
                    <tr
                      class={ui({
                        borderBottomWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        states: {
                          last: {
                            borderBottomWidth: 0,
                            borderStyle: "solid",
                            borderColor: tokens.color.border,
                          },
                        },
                      })}
                    >
                      <th>Slots</th>
                      <td class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                        {(manifest()?.slots ?? []).join(", ")}
                      </td>
                    </tr>
                  </Show>
                </tbody>
              </table>
            </div>
          </Show>
        </Section>
      </Show>

      <Show when={componentTokens().length > 0}>
        <Section title="Theme tokens">
          <div
            class={ui({
              marginTop: tokens.spacing[3],
              overflowX: "auto",
              borderRadius: tokens.radius.lg,
              borderWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              backgroundColor: tokens.color.surface,
            })}
          >
            <table
              class={cx(
                table({ wrap: "true" }),
                ui({ width: "full", borderCollapse: "collapse", textAlign: "left" }),
              )}
            >
              <thead>
                <tr
                  class={ui({
                    borderBottomWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                    backgroundColor: tokens.color.surface_raised,
                    color: tokens.color.text_muted,
                  })}
                >
                  <th>Token</th>
                  <th>Type</th>
                  <th>Default</th>
                </tr>
              </thead>
              <tbody>
                <For each={componentTokens()}>
                  {(token) => (
                    <tr
                      class={ui({
                        borderBottomWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        states: {
                          last: {
                            borderBottomWidth: 0,
                            borderStyle: "solid",
                            borderColor: tokens.color.border,
                          },
                        },
                      })}
                    >
                      <td class={ui({ textStyle: "code", color: tokens.color.primary })}>
                        <code class={ui({ textStyle: "code" })}>{token.path}</code>
                      </td>
                      <td class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                        {token.type}
                      </td>
                      <td class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                        {token.value}
                      </td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>
        </Section>
      </Show>

      <PrevNextNav prev={props.prev} next={props.next} />
    </main>
  );
}

function NotFound(props: { id: string }): JSX.Element {
  return (
    <main
      class={ui({
        marginInline: "auto",
        maxWidth: tokens.breakpoint.md,
        paddingInline: tokens.spacing[4],
        paddingBlock: tokens.spacing[24],
        textAlign: "center",
      })}
    >
      <p class={ui({ color: tokens.color.text_muted })}>
        No primitive is named <code class={ui({ textStyle: "code" })}>{props.id}</code>.{" "}
        <A
          href="/components"
          class={ui({ color: tokens.color.primary, textDecorationLine: "underline" })}
        >
          See the index.
        </A>
      </p>
    </main>
  );
}
