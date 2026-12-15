/** One catalog entry's detail page; the id is the docs route param. */
import { icon } from "minimal-ui/icons";
import { createMemo, createSignal, For, Show, onCleanup } from "solid-js";
import type { JSX } from "solid-js";
import type { ClassDoc } from "@spinjs/primitives/fixtures";
import { ELEMENT_ROLES } from "@spinjs/theme";
import * as library from "@spinjs/runtime";
import { A, Navigate, useParams } from "@solidjs/router";
import { Specimen, type CatalogEntry } from "@spinjs/kit";
import { CATALOG } from "../../shell/catalog.ts";
import { Chip, Section } from "@docs/ui/page-header.tsx";
import { ExampleRow } from "../../playground/example-row.tsx";

import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button, table } from "minimal-ui/primitives";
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

/** Library export named by the entry's `exportName`. */
function handleOf(entry: CatalogEntry): ComponentHandle | undefined {
  if (entry.exportName === undefined) return undefined;
  const handle = (library as unknown as Record<string, unknown>)[entry.exportName];
  if (handle === undefined || handle === null) return undefined;
  if (typeof handle !== "function" && typeof handle !== "object") return undefined;
  return handle as ComponentHandle;
}

/** Docs route params in rail order, for the prev/next footer. */
const RAIL_ORDER: readonly string[] = CATALOG.groups.flatMap((group) =>
  group.entries.map((entry) => entry.docsParam),
);

const PAGE_CLASS = ui({
  marginInline: "auto",
  minWidth: 0,
  width: "full",
  maxWidth: tokens.breakpoint.lg,
  paddingInline: tokens.spacing[6],
  paddingBlock: tokens.spacing[8],
});
const OVERLINE_CLASS = ui({
  display: "block",
  textStyle: "overline",
  textTransform: "uppercase",
  color: tokens.color.text_muted,
});
const HEADER_ROW_CLASS = ui({
  borderBottomWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  color: tokens.color.text_muted,
});
const BODY_ROW_CLASS = ui({
  borderBottomWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  states: { last: { borderBottomWidth: 0 } },
});
const TABLE_CLASS = cx(table({ wrap: "true" }), ui({ width: "full", borderCollapse: "collapse", textAlign: "left" }));
const COPY_RESET_MS = 1200;
const NAV_LINK_CLASS = ui({
  color: tokens.color.text_muted,
  textDecorationLine: "none",
  states: { hover: { color: tokens.color.primary } },
});

function CopyCliButton(props: {
  readonly command: () => string;
  readonly ariaLabel: string;
}): JSX.Element {
  const [copied, setCopied] = createSignal(false);
  let timer: number | undefined;
  onCleanup(() => clearTimeout(timer));
  const copy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(props.command());
    }
    setCopied(true);
    clearTimeout(timer);
    timer = window.setTimeout(() => setCopied(false), COPY_RESET_MS);
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={props.ariaLabel}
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
      <span>{props.command()}</span>
      <span
        class={
          copied()
            ? cx(icon("check", { size: "sm" }), ui({ color: tokens.color.semantic.success }))
            : icon("copy", { size: "sm" })
        }
        aria-hidden="true"
      />
    </button>
  );
}

function TableBox(props: { readonly children: JSX.Element; readonly marginTop?: boolean }): JSX.Element {
  return (
    <div
      class={cx(
        props.marginTop === true ? ui({ marginTop: tokens.spacing[3] }) : "",
        ui({
          overflowX: "auto",
          borderRadius: tokens.radius.lg,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface,
        }),
      )}
    >
      <table class={TABLE_CLASS}>{props.children}</table>
    </div>
  );
}

function TokenTable(props: {
  readonly rows: readonly { readonly path: string; readonly type: string; readonly value: string | number | boolean }[];
}): JSX.Element {
  return (
    <TableBox marginTop>
      <thead>
        <tr class={HEADER_ROW_CLASS}>
          <th>Token</th>
          <th>Type</th>
          <th>Default</th>
        </tr>
      </thead>
      <tbody>
        <For each={props.rows}>
          {(token) => (
            <tr class={BODY_ROW_CLASS}>
              <td class={ui({ textStyle: "code", color: tokens.color.primary })}>
                <code class={ui({ textStyle: "code" })}>{token.path}</code>
              </td>
              <td class={ui({ textStyle: "code", color: tokens.color.text_muted })}>{token.type}</td>
              <td class={ui({ textStyle: "code", color: tokens.color.text_muted })}>{token.value}</td>
            </tr>
          )}
        </For>
      </tbody>
    </TableBox>
  );
}


export default function ComponentPage(): JSX.Element {
  const params = useParams<{ id: string }>();
  const entry = createMemo(() => CATALOG.docsEntryFor(params.id));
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
        <main class={PAGE_CLASS}>
          <span class={OVERLINE_CLASS}>
            {`${entry()!.groupLabel} · Primitive`}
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
            </div>
          </div>
          <Show when={entry()!.note.trim() !== ""}>
            <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>{entry()!.note}</p>
          </Show>
          <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted, marginTop: tokens.spacing[2] })}>
            A design-system recipe. Apps import it from your design system's primitives module
            and bind it to the element — no copy needed unless you customize it.
          </p>

          <Section title="In your app" fact="App">
          <div
            class={ui({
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
                  brandPrefix="minimal-ui"
                />
              )}
            </For>
          </div>
          </Section>

          <Show when={entry()!.id !== "icon"}>
            <Section title="Customize" fact="Design system">
              <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
                Copy the recipe source into your design system to change its variants or
                tokens. Apps keep importing the same primitives module.
              </p>
              <div class={ui({ marginTop: tokens.spacing[3] })}>
                <CopyCliButton
                  command={() => `npx spin primitive copy ${entry()?.id ?? params.id}`}
                  ariaLabel="Copy CLI primitive command"
                />
              </div>
            </Section>
          </Show>

          <Show when={(entry()!.classes ?? []).length > 0}>
            <Section title="Style reference" fact="Design system">
              <StyleReference entries={entry()!.classes ?? []} />
            </Section>
          </Show>

          <Show when={(entry()!.contractTokens ?? []).length > 0}>
            <Section title="Theme tokens" fact="Design system">
              <TokenTable rows={entry()!.contractTokens ?? []} />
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
          <A href={`/components/${name()}`} class={NAV_LINK_CLASS}>
            ← {labelOf(name())}
          </A>
        )}
      </Show>
      <Show when={props.next} fallback={<span />}>
        {(name) => (
          <A href={`/components/${name()}`} class={NAV_LINK_CLASS}>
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
  const cliCommand = () => `npx spin component copy ${props.entry.id} basic`;

  return (
    <main class={PAGE_CLASS}>
      <span class={OVERLINE_CLASS}>
        {`${props.entry.groupLabel} · Component`}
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
      </div>

      <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted, marginTop: tokens.spacing[3] })}>
        A .spin component owned by your design system. Apps register it once from the
        components module, then use it as an element with props.
      </p>

      <Section title="In your app" fact="App">
      <div class={ui({ marginTop: tokens.spacing[3] })}>
        <For each={props.entry.examples}>
          {(row) => (
            <ExampleRow
              name={row.name}
              overlay={props.entry.overlay}
              html={row.html}
              source={row.source}
              onLoad={row.onLoad}
              brandPrefix="minimal-ui"
            />
          )}
        </For>
      </div>
      </Section>

      <Show when={handle() !== undefined}>
        <Show when={(handle()?.fields ?? []).length > 0}>
          <Section title="Props" fact="App">
            <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] })}>
              <For each={handle()?.fields ?? []}>{(field) => <Chip>{field}</Chip>}</For>
            </div>
          </Section>
        </Show>
        <Show when={events().length > 0}>
          <Section title="Events" fact="App">
            <TableBox>
              <thead>
                <tr class={HEADER_ROW_CLASS}>
                  <th>DOM event</th>
                  <th>Callback prop</th>
                </tr>
              </thead>
              <tbody>
                <For each={events()}>
                  {([dom, prop]) => (
                    <tr class={BODY_ROW_CLASS}>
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
            </TableBox>
          </Section>
        </Show>
        <Show when={(manifest()?.commands ?? []).length > 0 || (manifest()?.readers ?? []).length > 0}>
          <Section title="Commands & readers" fact="App">
            <Show when={(manifest()?.commands ?? []).length > 0}>
              <h3 class={ui({ textStyle: "heading" })}>Commands</h3>
              <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] })}>
                <For each={manifest()?.commands ?? []}>{(name) => <Chip>{name}</Chip>}</For>
              </div>
            </Show>
            <Show when={(manifest()?.readers ?? []).length > 0}>
              <h3 class={ui({ textStyle: "heading", marginTop: tokens.spacing[3] })}>Readers</h3>
              <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] })}>
                <For each={manifest()?.readers ?? []}>{(name) => <Chip>{name}</Chip>}</For>
              </div>
            </Show>
          </Section>
        </Show>
        <Show when={(manifest()?.parts ?? []).length > 0 || (manifest()?.slots ?? []).length > 0}>
          <Section title="Template anatomy" fact="Design system">
            <TableBox>
              <tbody>
                <For
                  each={[
                    ...(manifest()?.parts ?? []).length > 0
                      ? [{ label: "Parts", value: (manifest()?.parts ?? []).join(", ") }]
                      : [],
                    ...(manifest()?.slots ?? []).length > 0
                      ? [{ label: "Slots", value: (manifest()?.slots ?? []).join(", ") }]
                      : [],
                  ]}
                >
                  {(row) => (
                    <tr class={BODY_ROW_CLASS}>
                      <th>{row.label}</th>
                      <td class={ui({ textStyle: "code", color: tokens.color.text_muted })}>{row.value}</td>
                    </tr>
                  )}
                </For>
              </tbody>
            </TableBox>
          </Section>
        </Show>
      </Show>

      <Section title="Vendor" fact="Design system">
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          Copy the component source into your design system to reskin or extend it. Apps keep
          using the same element.
        </p>
        <div class={ui({ marginTop: tokens.spacing[3] })}>
          <CopyCliButton command={cliCommand} ariaLabel="Copy CLI scaffold command" />
        </div>
      </Section>

      <Show when={componentTokens().length > 0}>
        <Section title="Theme tokens" fact="Design system">
          <TokenTable rows={componentTokens()} />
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
