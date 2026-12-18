/** One catalog entry's detail page; the id is the docs route param. */
import { createMemo, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import type { ClassDoc } from "@spinjs/primitives/fixtures";
import { PRIMITIVE_SOURCES } from "@spinjs/primitives/primitive-sources";
import { ELEMENT_ROLES } from "@spinjs/theme";
import * as library from "@spinjs/spin/machines";
import { A, Navigate, useParams } from "@solidjs/router";
import { EXAMPLE_DESIGN_SYSTEM, primitiveExampleSource, Specimen, type CatalogEntry } from "@spinjs/kit";
import { CATALOG } from "../../shell/catalog.ts";
import { Chip, Section } from "@docs/ui/page-header.tsx";
import { Code } from "@docs/ui/code-frame.tsx";
import { Markdown } from "../../markdown/markdown.tsx";

import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { table } from "minimal-ui/primitives";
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
const NAV_LINK_CLASS = ui({
  color: tokens.color.text_muted,
  textDecorationLine: "none",
  states: { hover: { color: tokens.color.primary } },
});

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
          </div>
          <Show when={entry()!.note.trim() !== ""}>
            <Markdown text={entry()!.note} class={ui({ marginTop: tokens.spacing[3], marginBottom: 0 })} />
          </Show>
          <Show when={(entry()!.tags ?? []).length > 0}>
            <p class={ui({ textStyle: "caption", color: tokens.color.text_muted, marginTop: tokens.spacing[2] })}>
              {(entry()!.tags ?? []).slice(0, 8).map((tag) => `<${tag}>`).join(" ")}
              {(entry()!.tags ?? []).length > 8 ? ` +${(entry()!.tags ?? []).length - 8} more` : ""}
            </p>
          </Show>

          <Section title="In your app" class={ui({ marginTop: tokens.spacing[10] })}>
            <UsingExamples kind="primitive" iconEntry={entry()!.id === "icon"} />
            <For each={entry()!.examples}>
              {(row) => {
                const source = row.source === undefined ? undefined : primitiveExampleSource(row.source);
                return (
                  <Specimen
                    name={row.name}
                    html={row.html}
                    source={source}
                    onLoad={row.onLoad ?? entry()!.onLoad}
                    overlay={entry()!.overlay}
                  />
                );
              }}
            </For>
          </Section>

          <Show when={PRIMITIVE_SOURCES[entry()!.id]}>
            <Section title="Definition">
              <Markdown
                text={`The shipped definition. \`spin primitive copy ${entry()!.id}\` vendors it into \`spin/primitives/\` as your override; projects override by defining their own under the same name.`}
              />
              <Code lang="ts" code={PRIMITIVE_SOURCES[entry()!.id]!} />
            </Section>
          </Show>

          <Show when={entry()!.id !== "icon"}>
            <Section title="Customize the definition">
              <Markdown text="To change how this primitive looks everywhere, [copy its definition](/docs/primitives/custom-css#copy) into your local design system. Your copy replaces the built-in definition for every use. The imports stay the same." />
              <Code lang="bash" code={`npx spin primitive copy ${entry()!.id}`} />
            </Section>
          </Show>

          <Show when={(entry()!.classes ?? []).length > 0}>
            <Section title="Style reference">
              <StyleReference entries={entry()!.classes ?? []} />
            </Section>
          </Show>

          <Show when={(entry()!.contractTokens ?? []).length > 0}>
            <Section title="Theme tokens">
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

/**
 * How the examples reach a reader's app, collapsed: the copy command is the
 * automatic path; swapping the placeholder and registering by hand is the
 * fallback the overview documents.
 */
function UsingExamples(props: {
  readonly kind?: "machine" | "primitive";
  readonly iconEntry?: boolean;
}): JSX.Element {
  const register = `register your components once ([how the app gets a custom element](/docs/components/overview#how-the-app-gets-a-custom-element))`;
  const swap = `swap \`${EXAMPLE_DESIGN_SYSTEM}\` for your design system's import name`;
  const react = "The examples use .spin syntax; in React, use the same calls with `className`.";
  const text =
    props.kind === "primitive"
      ? `These snippets use the primitives your design system already exports — \`spin init\` wired that up, so copy the markup as-is. One command exists here and it is not for using the primitive: \`spin primitive copy <name>\` vendors your own override of the definition into \`spin/primitives\`, for when you want to customize the primitive itself. Copying markup by hand outside a Spin project? ${swap}, and ${register}. ${react}`
      : `Use an example's Copy menu and choose Copy CLI command: Spin writes the component into your design system with your import name already wired, refreshes its registration, and prints the element tag. \`spin init\` set that up, so there is nothing to substitute by hand. Copying markup yourself instead? ${swap}, and ${register}. ${react}`;
  return (
    <details class={ui({ marginTop: tokens.spacing[3] })}>
      <summary
        class={ui({ cursor: "pointer", textStyle: "caption", color: tokens.color.text_muted })}
      >
        Using these examples in your app
      </summary>
      <Markdown
        class={ui({ marginTop: tokens.spacing[2] })}
        text={text + (props.iconEntry === true ? " For icons, choose a name available in your brand." : "")}
      />
    </details>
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


      <Section title="In your app" class={ui({ marginTop: tokens.spacing[10] })}>
        <UsingExamples />
        <For each={props.entry.examples}>
          {(row) => (
            <Specimen
              name={row.name}
              overlay={props.entry.overlay}
              html={row.html}
              source={row.source}
              onLoad={row.onLoad}
              brandPrefix={EXAMPLE_DESIGN_SYSTEM}
              cliCommand={`spin component copy ${props.entry.id} ${row.stem ?? "basic"}`}
            />
          )}
        </For>
      </Section>

      <Show when={handle() !== undefined}>
        <Show when={(handle()?.fields ?? []).length > 0}>
          <Section title="Props">
            <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] })}>
              <For each={handle()?.fields ?? []}>{(field) => <Chip>{field}</Chip>}</For>
            </div>
          </Section>
        </Show>
        <Show when={events().length > 0}>
          <Section title="Events">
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
          <Section title="Commands & readers">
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
          <Section title="Template anatomy">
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


      <Show when={componentTokens().length > 0}>
        <Section title="Theme tokens">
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
