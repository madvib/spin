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
import type { ClassDoc } from "@spinjs/primitives/fixtures";
import { ELEMENT_ROLES } from "@spinjs/theme";
import * as library from "@spinjs/components";
import { A, Navigate, useParams } from "@solidjs/router";
import { Specimen, type CatalogEntry } from "@spinjs/kit";
import { CATALOG } from "../../shell/catalog.ts";
import { Chip, Section } from "@docs/ui/page-header.tsx";
import { ExampleRow } from "../../playground/example-row.tsx";

/** A machine or controller export, read off the library namespace. */
import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button, table } from "spin/primitives";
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

/**
 * The live contract handle for a machine entry, read off the library
 * namespace by the registry's `exportName`, never re-derived from the id.
 */
function handleOf(entry: CatalogEntry): ComponentHandle | undefined {
  if (entry.exportName === undefined) return undefined;
  const handle = (library as unknown as Record<string, unknown>)[entry.exportName];
  if (handle === undefined || handle === null) return undefined;
  if (typeof handle !== "function" && typeof handle !== "object") return undefined;
  return handle as ComponentHandle;
}

/** Every docs route param in rail order, for the prev/next footer. */
const RAIL_ORDER: readonly string[] = CATALOG.groups.flatMap((group) =>
  group.entries.map((entry) => entry.docsParam),
);


export default function ComponentPage(): JSX.Element {
  const params = useParams<{ id: string }>();
  const [copiedPrimitiveCli, setCopiedPrimitiveCli] = createSignal(false);
  const entry = createMemo(() => CATALOG.docsEntryFor(params.id));
  const copyPrimitiveCli = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(`npx spin primitive copy ${entry()?.id ?? params.id}`);
    }
    setCopiedPrimitiveCli(true);
    window.setTimeout(() => setCopiedPrimitiveCli(false), 1200);
  };
  const position = createMemo(() =>
    RAIL_ORDER.indexOf(entry()?.docsParam ?? params.id),
  );
  const prev = createMemo(() => (position() > 0 ? RAIL_ORDER[position() - 1] : undefined));
  const next = createMemo(() =>
    position() >= 0 && position() < RAIL_ORDER.length - 1 ? RAIL_ORDER[position() + 1] : undefined,
  );
  const alias = createMemo(() => CATALOG.docsAliasFor(params.id));

  const page = (
    <Show when={entry()} fallback={<NotFound id={params.id} />}>
      <Show
        when={entry()?.kind === "primitive"}
        fallback={<MachineDetail entry={entry()!} prev={prev()} next={next()} />}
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
            {`${entry()!.groupLabel} · HTML Element`}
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
            <h1 class={ui({ textStyle: "display" })}>{entry()!.title}</h1>
            <div
              class={ui({
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: tokens.spacing[2],
              })}
            >
              <Show when={(entry()!.tags ?? []).length > 0}>
                <For each={entry()!.tags ?? []}>{(tag) => <code class={ui({ textStyle: "code" })}>&lt;{tag}&gt;</code>}</For>
              </Show>
              <Show when={entry()!.id !== "icon"}>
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
                  <span>npx spin primitive copy {entry()!.id}</span>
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
          <Show when={entry()!.note.trim() !== ""}>
            <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>{entry()!.note}</p>
          </Show>

          <div
            class={ui({
              marginTop: tokens.spacing[6],
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[2],
            })}
          >
            <For each={entry()!.examples}>
              {(row) => (
                <Specimen
                  name={row.name}
                  html={row.html}
                  source={row.source}
                  onLoad={row.onLoad ?? entry()!.onLoad}
                  overlay={entry()!.overlay}
                />
              )}
            </For>
          </div>

          <Show when={(entry()!.classes ?? []).length > 0}>
            <Section title="Style reference">
              <StyleReference entries={entry()!.classes ?? []} />
            </Section>
          </Show>

          <Show when={(entry()!.contractTokens ?? []).length > 0}>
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
                    <For each={entry()!.contractTokens ?? []}>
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
  const labelOf = (slug: string): string => CATALOG.docsEntryFor(slug)?.title ?? slug;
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
function StyleReference(props: { entries: readonly ClassDoc[] }): JSX.Element {
  return (
    <dl class={ui({ maxWidth: rem(46), margin: 0, marginBlockStart: tokens.spacing[2] })}>
      <For each={props.entries}>
        {(entry) => (
          <div class={ui({
            display: "grid",
            gridTemplateColumns: { md: 2 },
            gap: { base: tokens.spacing[1], md: tokens.spacing[4] },
            paddingBlock: tokens.spacing[3],
            borderBottomWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            states: { last: { borderBottomWidth: 0 } },
          })}>
            <dt class={ui({ minWidth: 0 })}>
              <code class={ui({ textStyle: "code", whiteSpace: "normal", overflowWrap: "anywhere" })}>
                {entry.name}
              </code>
            </dt>
            <dd class={ui({ margin: 0, textStyle: "body-sm", color: tokens.color.text_muted })}>
              {entry.description}
            </dd>
          </div>
        )}
      </For>
    </dl>
  );
}

function MachineDetail(props: { entry: CatalogEntry; prev?: string; next?: string }): JSX.Element {
  const handle = () => handleOf(props.entry);
  const manifest = () => handle()?.manifest;
  const events = (): readonly (readonly [string, string])[] =>
    Object.entries(handle()?.events ?? {}).map(([dom, contract]) => [dom, contract.on] as const);
  const componentTokens = () =>
    ELEMENT_ROLES.filter((role) => role.group === props.entry.id).map((role) => ({
      path: role.path,
      type: role.type,
      value: role.value,
    }));
  const [copiedCli, setCopiedCli] = createSignal(false);
  const cliCommand = () => `npx spin component copy ${props.entry.id} basic`;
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
        {`${props.entry.groupLabel} · Interactive UI`}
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
        <h1 class={ui({ textStyle: "display" })}>{props.entry.title}</h1>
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
        <For each={props.entry.examples}>
          {(row) => (
            <ExampleRow
              name={row.name}
              overlay={props.entry.overlay}
              html={row.html}
              source={row.source}
              onLoad={row.onLoad}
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
