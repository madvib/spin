import {
  createEffect,
  createMemo,
  createResource,
  createSignal,
  For,
  onCleanup,
  Show,
} from "solid-js";
import { cx, rem, sub, ui, vh, vw } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { icon } from "studio-ui/icons";
import { button, field } from "studio-ui/primitives";
import { caption, mono, quiet, row, smallPanel, spread, stack, surface, words } from "./chrome.ts";
import { Chip, TokenEditor } from "./TokenEditor.tsx";
import {
  axes,
  type CatalogToken,
  type PrimitiveCatalog,
  type PrimitiveEntry,
  type TokenCatalog,
  type TokenDetails,
} from "@spinjs/spinnaret/workbench/contract";
import { asset, scopeOf, type Preview } from "./token-session.ts";

const sections = ["Colors", "Typography", "Scales", "Primitives"] as const;
const panel = cx(
  surface,
  ui({
    position: "fixed",
    top: tokens.spacing[4],
    right: tokens.spacing[4],
    width: rem(25),
    maxWidth: sub(vw(100), tokens.spacing[8]),
    maxHeight: sub(vh(100), tokens.spacing[8]),
    boxSizing: "border-box",
    zIndex: tokens.z_index.toast,
    overflow: "hidden",
    animationName: "fade-in",
    animationDuration: tokens.motion.duration.fast,
    states: { motionReduce: { animationName: "none" } },
  }),
);
const body = cx(stack, ui({ minHeight: 0, overflowY: "auto", overscrollBehavior: "contain" }));
const line = cx(
  button({ tone: "bare", size: "sm" }),
  spread,
  ui({
    width: "full",
    height: "auto",
    minHeight: tokens.spacing[10],
    padding: tokens.spacing[2],
    textAlign: "left",
    whiteSpace: "normal",
    borderRadius: tokens.radius.md,
    states: { hover: { backgroundColor: tokens.color.neutral[200] } },
  }),
);
const name = ui({ textStyle: "label", overflowWrap: "anywhere" });
const heading = ui({ textStyle: "heading", overflowWrap: "anywhere" });
const accent = ui({ color: tokens.color.primary, flexShrink: 0 });
const groupTitle = cx(
  accent,
  ui({
    textStyle: "caption-emphasized",
    paddingInline: tokens.spacing[2],
    paddingBlock: tokens.spacing[1],
  }),
);
const pair = cx(stack, ui({ gap: tokens.spacing[1], alignItems: "start" }));
const valueText = cx(
  mono,
  ui({
    maxWidth: tokens.spacing[24],
    whiteSpace: "nowrap",
    textOverflow: "ellipsis",
    overflow: "hidden",
  }),
);
const tile = cx(stack, smallPanel);

async function readJson<T>(name: string, search = ""): Promise<T> {
  const url = asset(name);
  url.search = search;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Unavailable in this build");
  return response.json();
}

function sectionOf({ type, token }: CatalogToken) {
  if (type === "color") return "Colors";
  if (
    /^(font|element|typography)\./.test(token) ||
    type === "typography" ||
    type.startsWith("font")
  )
    return "Typography";
  return "Scales";
}

function Specimen(props: { entry: CatalogToken; value: string }) {
  const { token, type } = props.entry;
  if (type === "color") return <Chip color={props.value} />;
  if (sectionOf(props.entry) === "Typography")
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 40 28"
        class={cx(
          accent,
          ui({
            width: tokens.spacing[10],
            height: tokens.spacing[7],
            fontSize: tokens.font.size.lg,
          }),
        )}
      >
        <text
          x="0"
          y="21"
          fill="currentColor"
          font-family={type === "fontFamily" ? props.value : undefined}
          font-weight={type === "fontWeight" ? props.value : undefined}
          font-size={token.startsWith("font.size.") ? `min(${props.value}, 1.5em)` : undefined}
        >
          Ag
        </text>
      </svg>
    );
  if (type === "dimension")
    return (
      <svg
        aria-hidden="true"
        class={cx(accent, ui({ width: tokens.spacing[16], height: tokens.spacing[5] }))}
      >
        <rect
          x="0"
          y="7"
          width={props.value.replace(/^-/, "")}
          height="6"
          rx="3"
          fill="currentColor"
        />
      </svg>
    );
  return <span class={cx(accent, icon("ruler", { size: "md" }))} />;
}

function Variants(props: { values: string[] }) {
  return (
    <Show when={props.values.length}>
      <div class={cx(row, ui({ flexWrap: "wrap" }))}>
        <For each={props.values}>
          {(value) => (
            <span
              class={cx(
                caption,
                ui({
                  backgroundColor: tokens.color.neutral[200],
                  borderRadius: tokens.radius.md,
                  paddingInline: tokens.spacing[2],
                  paddingBlock: tokens.spacing[1],
                }),
              )}
            >
              {value}
            </span>
          )}
        </For>
      </div>
    </Show>
  );
}

export function DesignSystem(props: { preview: Preview; document: Document; close: () => void }) {
  const [scope, setScope] = createSignal(scopeOf(props.document));
  const [query, setQuery] = createSignal("");
  const [tab, setTab] = createSignal<(typeof sections)[number]>("Colors");
  const [primitive, setPrimitive] = createSignal<PrimitiveEntry>();
  const [part, setPart] = createSignal<string>();
  const [token, setToken] = createSignal<string>();
  const [catalog] = createResource(scope, (search) =>
    readJson<TokenCatalog>("catalog.json", search),
  );
  const [primitives] = createResource(() => readJson<PrimitiveCatalog>("primitives.json"));
  const address = (path: string) => {
    const search = new URLSearchParams(scope());
    search.set("token", path);
    return search.toString();
  };
  const [details] = createResource(
    () => token() && address(token()!),
    (key) => readJson<TokenDetails>("token.json", key),
  );
  createEffect(() => {
    const root = props.document.documentElement;
    const watch = new MutationObserver(() => setScope(scopeOf(props.document)));
    watch.observe(root, { attributes: true, attributeFilter: axes.map((axis) => `data-${axis}`) });
    onCleanup(() => watch.disconnect());
  });
  const entries = createMemo(() => (catalog.error ? [] : (catalog()?.tokens ?? [])));
  const byToken = createMemo(() => new Map(entries().map((entry) => [entry.token, entry])));
  const computed = createMemo(
    () => {
      props.preview.revision();
      const doc = props.document;
      return doc.defaultView?.getComputedStyle(doc.documentElement);
    },
    undefined,
    { equals: false },
  );
  function valueOf(entry: CatalogToken) {
    const value = computed()?.getPropertyValue(entry.variable).trim();
    return value || props.preview.active(address(entry.token)) || entry.value;
  }
  const term = () => query().trim().toLowerCase();
  const groups = createMemo(() => {
    const map = new Map<string, CatalogToken[]>();
    for (const entry of entries()) {
      if (
        term()
          ? !`${entry.token} ${entry.value}`.toLowerCase().includes(term())
          : sectionOf(entry) !== tab()
      )
        continue;
      const at = entry.token.lastIndexOf(".");
      const key = at < 0 ? entry.type : entry.token.slice(0, at);
      const rows = map.get(key);
      if (rows) rows.push(entry);
      else map.set(key, [entry]);
    }
    return [...map];
  });
  const matching = createMemo(() => {
    if (primitives.error || (!term() && tab() !== "Primitives")) return [];
    const all = primitives()?.primitives ?? [];
    return !term()
      ? all
      : all.filter((item) =>
          [item.name, item.category, ...item.tags].some((field) =>
            field?.toLowerCase().includes(term()),
          ),
        );
  });
  const tokenRow = (path: string, short = false) => {
    const entry = () => byToken().get(path);
    return (
      <Show when={entry()} keyed fallback={<span class={mono}>{path} · not in this theme</span>}>
        {(item) => {
          const value = createMemo(() => valueOf(item));
          return (
            <button
              type="button"
              class={line}
              aria-label={`Edit ${path}`}
              title={`${path} · ${value()}`}
              on:click={() => setToken(path)}
            >
              <span class={row}>
                <Specimen entry={item} value={value()} />
                <span class={name}>{short ? path.slice(path.lastIndexOf(".") + 1) : path}</span>
              </span>
              <span class={row}>
                <span class={valueText}>{value()}</span>
                <span class={icon("chevron-right", { size: "sm" })} />
              </span>
            </button>
          );
        }}
      </Show>
    );
  };
  function back() {
    if (token()) setToken(undefined);
    else {
      setPrimitive(undefined);
      setPart(undefined);
    }
  }
  return (
    <section aria-label="Design system" class={panel}>
      <header class={spread}>
        <div class={row}>
          <span class={cx(icon("swatch-book", { size: "md" }), accent)} />
          <span class={heading}>Design system</span>
        </div>
        <div class={row}>
          <Show when={props.preview.latest()}>
            {(key) => (
              <button
                type="button"
                class={quiet}
                aria-label="Undo token edit"
                title={`Undo ${new URLSearchParams(key()).get("token")}`}
                on:click={props.preview.undo}
              >
                <span class={icon("undo-2", { size: "sm" })} />
              </button>
            )}
          </Show>
          <button
            type="button"
            class={quiet}
            aria-label="Close design system"
            on:click={props.close}
          >
            <span class={icon("close", { size: "sm" })} />
          </button>
        </div>
      </header>
      <Show when={props.preview.failure()}>
        <span role="alert" class={caption}>
          {props.preview.failure()}
        </span>
      </Show>
      <Show
        when={!catalog.error && !primitives.error}
        fallback={
          <span role="alert" class={caption}>
            Project data unavailable. Reopen after rebuilding.
          </span>
        }
      >
        <div class={spread}>
          <Show when={primitive() || token()}>
            <button type="button" class={quiet} on:click={back}>
              <span class={icon("arrow-left", { size: "sm" })} />
              Back
            </button>
          </Show>
          <Show when={catalog()}>
            {(data) => (
              <span class={caption}>
                {[data().theme, data().mode, data().palette, data().spacing]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            )}
          </Show>
          <Show when={props.preview.latest()}>
            <span class={cx(accent, caption)}>Local preview</span>
          </Show>
        </div>
        <Show when={!token() && !primitive()}>
          <label class={cx(row, ui({ position: "relative" }))}>
            <span
              class={cx(
                icon("search", { size: "sm" }),
                ui({
                  position: "absolute",
                  left: tokens.spacing[3],
                  color: tokens.color.neutral[700],
                  pointerEvents: "none",
                }),
              )}
            />
            <input
              type="search"
              aria-label="Find tokens or primitives"
              placeholder="Find tokens or primitives"
              class={cx(
                field(),
                ui({ paddingInlineStart: tokens.spacing[10], minWidth: 0, width: "full" }),
              )}
              value={query()}
              on:input={(e) => setQuery(e.currentTarget.value)}
            />
          </label>
          <div
            role="group"
            aria-label="Design system sections"
            class={cx(row, ui({ gap: tokens.spacing[1], flexWrap: "wrap" }))}
          >
            <For each={sections}>
              {(item) => {
                const active = () => !term() && tab() === item;
                return (
                  <button
                    type="button"
                    aria-pressed={active()}
                    class={cx(
                      button({ tone: "bare", size: "sm" }),
                      ui({
                        minHeight: tokens.spacing[8],
                        paddingInline: tokens.spacing[2],
                        textStyle: "caption-emphasized",
                        borderRadius: tokens.radius.md,
                      }),
                      active()
                        ? ui({
                            backgroundColor: tokens.color.primary,
                            color: tokens.color.on_primary,
                          })
                        : ui({
                            color: tokens.color.neutral[700],
                            states: { hover: { backgroundColor: tokens.color.neutral[200] } },
                          }),
                    )}
                    on:click={() => {
                      setQuery("");
                      setTab(item);
                    }}
                  >
                    {item}
                  </button>
                );
              }}
            </For>
          </div>
          <div class={body}>
            <Show when={catalog.loading || primitives.loading}>
              <span role="status" class={caption}>
                Reading project…
              </span>
            </Show>
            <Show
              when={
                !catalog.loading && !primitives.loading && !groups().length && !matching().length
              }
            >
              <span class={caption}>No matching tokens or primitives</span>
            </Show>
            <For each={matching()}>
              {(entry) => (
                <button
                  type="button"
                  class={line}
                  aria-label={`Open ${entry.name} primitive`}
                  on:click={() => setPrimitive(entry)}
                >
                  <span class={row}>
                    <span class={cx(icon("box", { size: "md" }), accent)} />
                    <span class={pair}>
                      <span class={name}>{words(entry.name)}</span>
                      <span class={caption}>
                        {entry.category ?? entry.kind} ·{" "}
                        {entry.parts
                          ? `${entry.parts.length} parts`
                          : `${entry.tokens.length} ${entry.tokens.length === 1 ? "token" : "tokens"}`}
                      </span>
                    </span>
                  </span>
                  <span class={icon("chevron-right", { size: "sm" })} />
                </button>
              )}
            </For>
            <For each={groups()}>
              {([key, rows]) => (
                <div class={stack}>
                  <div class={groupTitle}>{words(key)}</div>
                  <For each={rows}>{(entry) => tokenRow(entry.token, true)}</For>
                </div>
              )}
            </For>
          </div>
        </Show>
        <Show when={!token() && primitive()} keyed>
          {(entry) => (
            <section aria-label={`${entry.name} primitive`} class={body}>
              <span class={heading}>{words(entry.name)}</span>
              <Show when={entry.note}>
                <span class={caption}>{entry.note}</span>
              </Show>
              <Variants values={entry.variants} />
              <For each={entry.tokens}>{(path) => tokenRow(path)}</For>
              <For each={entry.parts}>
                {(item) => {
                  const expanded = () => part() === item.name;
                  return (
                    <div class={stack}>
                      <button
                        type="button"
                        class={line}
                        aria-label={`${item.name} part`}
                        aria-expanded={expanded()}
                        on:click={() => setPart(expanded() ? undefined : item.name)}
                      >
                        <span class={name}>{words(item.name)}</span>
                        <span class={cx(caption, row)}>
                          {item.tokens.length} {item.tokens.length === 1 ? "token" : "tokens"}
                          <span
                            class={
                              expanded()
                                ? icon("chevron-down", { size: "sm" })
                                : icon("chevron-right", { size: "sm" })
                            }
                          />
                        </span>
                      </button>
                      <Show when={expanded()}>
                        <Variants values={item.variants} />
                        <For
                          each={item.tokens}
                          fallback={<span class={caption}>This part uses no tokens directly.</span>}
                        >
                          {(path) => tokenRow(path)}
                        </For>
                      </Show>
                    </div>
                  );
                }}
              </For>
            </section>
          )}
        </Show>
        <Show when={token()} keyed>
          {(path) => (
            <section aria-label="Token detail" class={body}>
              <span class={heading}>{path}</span>
              <Show
                when={!details.error}
                fallback={
                  <span role="alert" class={caption}>
                    Could not resolve this token.
                  </span>
                }
              >
                <Show
                  when={!details.loading && details()}
                  keyed
                  fallback={<span class={caption}>Resolving token…</span>}
                >
                  {(data) => (
                    <>
                      <div class={tile}>
                        <div class={spread}>
                          <span class={caption}>{data.owner}</span>
                          <span class={mono}>{data.variable}</span>
                        </div>
                        <Show when={byToken().get(path)} keyed>
                          {(entry) => {
                            const value = createMemo(() => valueOf(entry));
                            return (
                              <>
                                <div class={row}>
                                  <Specimen entry={entry} value={value()} />
                                  <span class={mono}>{value()}</span>
                                </div>
                                <TokenEditor
                                  details={data}
                                  preview={props.preview}
                                  address={address(path)}
                                  observed={value()}
                                />
                              </>
                            );
                          }}
                        </Show>
                      </div>
                      <div class={groupTitle}>Used in · {data.readers.length}</div>
                      <For
                        each={data.readers}
                        fallback={<span class={caption}>No direct uses in this build.</span>}
                      >
                        {(read) => (
                          <div class={tile}>
                            <span class={name}>
                              {[read.part, read.property, read.state, read.breakpoint]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                            <span class={mono}>
                              {read.file}:{read.line}
                            </span>
                          </div>
                        )}
                      </For>
                    </>
                  )}
                </Show>
              </Show>
            </section>
          )}
        </Show>
      </Show>
    </section>
  );
}
