import {
  createEffect,
  createMemo,
  createResource,
  createSignal,
  For,
  onCleanup,
  Show,
} from "solid-js";
import { cx, ui, vh } from "@spinjs/spinnaret/runtime";
import type { TokenRead } from "@spinjs/spinnaret";
import { tokens } from "studio-ui/tokens";
import { icon } from "studio-ui/icons";
import { button } from "studio-ui/primitives";
import { caption, mono, quiet, row, smallPanel, spread, stack, words } from "./chrome.ts";
import type { Selection } from "./probe.ts";
import { axes, type Declaration, type TokenDetails } from "@spinjs/spinnaret/workbench/contract";
import { asset, scopeOf, type Preview } from "./token-session.ts";
import { Chip, TokenEditor } from "./TokenEditor.tsx";

const list = ui({
  overflowY: "auto",
  overscrollBehavior: "contain",
  minHeight: 0,
  animationName: "fade-in",
  animationDuration: tokens.motion.duration.fast,
  states: { motionReduce: { animationName: "none" } },
});
const line = cx(
  button({ tone: "bare", size: "sm" }),
  spread,
  ui({
    width: "full",
    height: "auto",
    minHeight: tokens.spacing[10],
    paddingBlock: tokens.spacing[2],
    paddingInline: tokens.spacing[2],
    borderRadius: tokens.radius.md,
    textAlign: "left",
    whiteSpace: "normal",
    states: { hover: { backgroundColor: tokens.color.neutral[200] } },
  }),
);
const name = ui({ textStyle: "label", overflowWrap: "anywhere" });
const tile = cx(stack, smallPanel);
const groupTitle = ui({
  textStyle: "caption-emphasized",
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[2],
  color: tokens.color.primary,
});
const pair = ui({
  display: "flex",
  flexDirection: "column",
  alignItems: "start",
  minWidth: 0,
  gap: tokens.spacing[1],
});
const truncate = ui({
  minWidth: 0,
  maxWidth: tokens.spacing[24],
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
  overflow: "hidden",
});
const partOf = (read: Declaration) =>
  read.part?.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
const condition = (read: Declaration) =>
  [read.branch, read.state, read.breakpoint].filter(Boolean).join(" · ");
const label = (read: Declaration) => {
  const when = condition(read);
  return `${when ? when[0]!.toUpperCase() + when.slice(1) + " " : ""}${read.property} · ${read.token}`;
};
const property = (read: Declaration) =>
  words(read.property.replace(/^background-color$/, "fill").replace(/^box-shadow$/, "shadow"));
const tokenName = (token: string) => words(token.replace(/^color\./, ""));
const fileName = (file: string) => file.slice(file.lastIndexOf("/") + 1);

async function readJson<T>(name: string, search: string): Promise<T> {
  const url = asset(name);
  url.search = search;
  const result = await fetch(url);
  if (!result.ok) throw new Error("Unavailable in this build");
  return result.json();
}

function subject(selection: Selection, read: Declaration) {
  if (!read.file) return selection.element;
  if (selection.source !== read.file) return;
  if (selection.part) return partOf(read) === selection.part ? selection.element : undefined;
  const part = partOf(read);
  if (!part) return selection.host;
  return selection.host.querySelector(`[data-part="${CSS.escape(part)}"]`);
}

function PreviewValue(props: { value: string; token: string }) {
  return (
    <span class={row}>
      <Show when={props.token.startsWith("color.") && CSS.supports("color", props.value)}>
        <Chip color={props.value} />
      </Show>
      <span class={cx(mono, truncate)} title={props.value}>
        {props.value || "Unresolved"}
      </span>
    </span>
  );
}

function Uses(props: {
  details: TokenDetails;
  read: Declaration;
  follow: (read: TokenRead) => void;
}) {
  const priority = (item: TokenRead) =>
    item.file === props.read.file ? (item.line === props.read.line ? 2 : 1) : 0;
  const uses = createMemo(() =>
    props.details.readers.slice().sort((a, b) => priority(b) - priority(a)),
  );
  return (
    <>
      <div class={spread}>
        <span class={name}>
          Used in {uses().length} {uses().length === 1 ? "place" : "places"}
        </span>
        <span class={caption} title="Direct token uses in the project build">
          In this build
        </span>
      </div>
      <div
        role="region"
        aria-label="Token uses"
        tabIndex={0}
        class={cx(list, ui({ maxHeight: tokens.spacing[40] }))}
      >
        <For each={uses()}>
          {(read) => (
            <button
              type="button"
              class={line}
              title={`${read.file}:${read.line}`}
              aria-label={`${[read.part, condition(read), read.property].filter(Boolean).join(" · ")} ${read.file}:${read.line}`}
              on:click={() => props.follow(read)}
            >
              <span class={pair}>
                <span class={name}>
                  {[
                    read.part,
                    condition(read) && read.branch !== "base" && words(condition(read)),
                    property(read),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                <span class={caption}>
                  {fileName(read.file)}:{read.line}
                </span>
              </span>
              <span class={icon("chevron-right", { size: "sm" })} />
            </button>
          )}
        </For>
      </div>
    </>
  );
}

export function TokenPanel(props: {
  selection: Selection;
  preview: Preview;
  matches?: Declaration[];
}) {
  const picked = props.selection;
  const doc = picked.element.ownerDocument;
  const [open, setOpen] = createSignal(false);
  const [origin, setOrigin] = createSignal<Declaration>();
  const [other, setOther] = createSignal<TokenRead>();
  const [technical, setTechnical] = createSignal(false);
  const [scope, setScope] = createSignal(scopeOf(doc));
  const [generation, update] = createSignal(0);
  const [reads] = createResource(
    () => open() && (other()?.file ?? picked.source),
    (file) => readJson<TokenRead[]>("reads.json", new URLSearchParams({ file }).toString()),
  );
  const address = createMemo(() => {
    const read = origin();
    if (!read) return;
    const search = new URLSearchParams(scope());
    search.set("token", read.token);
    return search.toString();
  });
  const [details] = createResource(address, (key) => readJson<TokenDetails>("token.json", key));
  const changed = () => update((v) => v + 1);
  createEffect(() => {
    if (!open()) return;
    const root = doc.documentElement;
    const updateScope = () => {
      setScope(scopeOf(doc));
      changed();
    };
    updateScope();
    const watch = new MutationObserver(updateScope);
    watch.observe(root, { attributes: true, attributeFilter: axes.map((axis) => `data-${axis}`) });
    watch.observe(picked.host, {
      attributes: true,
      subtree: true,
      attributeFilter: ["class"],
      childList: true,
    });
    picked.host.addEventListener("transitionend", changed);
    onCleanup(() => {
      watch.disconnect();
      picked.host.removeEventListener("transitionend", changed);
    });
  });
  const group = (read: Declaration) => {
    const when = [read.branch !== "base" && read.branch, read.state, read.breakpoint]
      .filter(Boolean)
      .join(" · ");
    return (
      [!picked.part && read.part, when && words(when)].filter(Boolean).join(" · ") || "Default"
    );
  };
  const groups = createMemo(() => {
    if (reads.error) return [];
    const peer = other();
    const found = new Map<string, Declaration[]>();
    for (const read of (!peer && props.matches) || reads() || []) {
      if (peer) {
        if (read.line !== peer.line || read.part !== peer.part || read.branch !== peer.branch)
          continue;
      } else if (
        picked.part &&
        (partOf(read) !== picked.part || (picked.binding && picked.binding.key !== read.binding))
      )
        continue;
      const heading = group(read);
      const groupRows = found.get(heading);
      if (groupRows) groupRows.push(read);
      else found.set(heading, [read]);
    }
    const result = Array.from(found);
    if (picked.part) result.sort(([a], [b]) => Number(a === "Default") - Number(b === "Default"));
    return result;
  });
  const view = doc.defaultView!;
  function valueOf(read: Declaration) {
    generation();
    props.preview.revision();
    const element = subject(picked, read);
    const style = view.getComputedStyle(element ?? doc.documentElement);
    return {
      token: style.getPropertyValue(read.variable).trim(),
      property: element && style.getPropertyValue(read.property),
    };
  }
  const observed = createMemo(() => {
    const read = origin();
    return read && valueOf(read);
  });
  const nested = picked.element.closest("[data-theme],[data-mode],[data-palette],[data-spacing]");
  const readOnly = nested && nested !== doc.documentElement;
  function back() {
    if (origin()) setOrigin(undefined);
    else if (other()) setOther(undefined);
    else setOpen(false);
  }
  function follow(reader: TokenRead) {
    setOther(reader);
    setOrigin(undefined);
  }
  function select(read: Declaration) {
    setTechnical(false);
    setOrigin(read);
  }
  return (
    <div class={cx(stack, ui({ flexShrink: 0 }))} data-preserve-focus="">
      <div class={spread}>
        <button
          type="button"
          class={quiet}
          aria-label="Tokens"
          aria-expanded={origin() || other() ? undefined : open()}
          on:click={() => (open() ? back() : setOpen(true))}
        >
          <Show
            when={origin() || other()}
            fallback={<span class={icon("swatch-book", { size: "sm" })} />}
          >
            <span class={icon("arrow-left", { size: "sm" })} />
          </Show>
          Tokens
          <Show when={!origin() && !other()}>
            <span
              class={
                open()
                  ? icon("chevron-down", { size: "sm" })
                  : icon("chevron-right", { size: "sm" })
              }
            />
          </Show>
        </button>
        <Show
          when={props.preview.latest()}
          fallback={
            open() && (
              <span class={caption}>
                {origin()
                  ? "Tab preview only"
                  : props.matches
                    ? "Matched styles"
                    : "Component styles"}
              </span>
            )
          }
        >
          <button
            type="button"
            class={quiet}
            aria-label="Undo token edit"
            title={`Undo ${new URLSearchParams(props.preview.latest()).get("token")}`}
            on:click={props.preview.undo}
          >
            <span class={icon("undo-2", { size: "sm" })} />
            Undo
          </button>
        </Show>
      </div>
      <Show when={props.preview.failure()}>
        <span role="alert" class={caption}>
          {props.preview.failure()}
        </span>
      </Show>
      <Show when={open()}>
        <Show
          when={!reads.error && !details.error}
          fallback={
            <span role="alert" class={caption}>
              Source unavailable. Reopen Tokens after the project rebuilds.
            </span>
          }
        >
          <Show
            when={origin()}
            keyed
            fallback={
              <>
                <Show when={other()}>
                  {(read) => (
                    <span class={mono}>
                      {read().file}:{read().line}
                    </span>
                  )}
                </Show>
                <div
                  class={cx(list, ui({ maxHeight: vh(40) }))}
                  tabIndex={0}
                  role="region"
                  aria-label="Component tokens"
                >
                  <For
                    each={groups()}
                    fallback={
                      <span class={caption}>
                        {reads.loading
                          ? "Reading project…"
                          : "No direct token uses traced for this part."}
                      </span>
                    }
                  >
                    {([heading, items]) => (
                      <div>
                        <div class={groupTitle}>{heading}</div>
                        <For each={items}>
                          {(read) => {
                            const value = createMemo(() => (origin() ? "" : valueOf(read).token));
                            const present = () => {
                              generation();
                              return subject(picked, read)?.classList.contains(read.utility);
                            };
                            return (
                              <button
                                type="button"
                                class={line}
                                aria-label={
                                  !picked.part && read.part
                                    ? `${read.part} · ${label(read)}`
                                    : label(read)
                                }
                                title={read.token}
                                on:click={() => select(read)}
                              >
                                <span class={pair}>
                                  <span class={name}>{property(read)}</span>
                                  <span class={cx(caption, ui({ overflowWrap: "anywhere" }))}>
                                    {read.token}
                                  </span>
                                </span>
                                <span class={row}>
                                  <PreviewValue token={read.token} value={value()} />
                                  <Show when={present()}>
                                    <span
                                      title="Style present on this part"
                                      class={cx(
                                        icon("check", { size: "sm" }),
                                        ui({ color: tokens.color.primary }),
                                      )}
                                    />
                                  </Show>
                                  <span class={icon("chevron-right", { size: "sm" })} />
                                </span>
                              </button>
                            );
                          }}
                        </For>
                      </div>
                    )}
                  </For>
                </div>
              </>
            }
          >
            {(read) => (
              <Show
                when={!details.loading && details()}
                keyed
                fallback={<span class={caption}>Resolving token…</span>}
              >
                {(token) => (
                  <section aria-label="Token details" class={stack}>
                    <div class={tile}>
                      <div class={spread}>
                        <div class={pair}>
                          <span class={name}>{tokenName(read.token)}</span>
                          <span class={caption}>
                            {token.theme} · {token.mode}
                          </span>
                        </div>
                        <PreviewValue token={read.token} value={observed()!.token} />
                      </div>
                      <Show
                        when={
                          !readOnly &&
                          ["color", "dimension", "duration"].includes(token.type) &&
                          observed()?.token
                        }
                        fallback={
                          <span class={caption}>
                            Read only · {readOnly ? "nested theme" : token.type}
                          </span>
                        }
                      >
                        <TokenEditor
                          details={token}
                          address={address()!}
                          observed={observed()!.token}
                          preview={props.preview}
                        />
                      </Show>
                      <button
                        type="button"
                        class={line}
                        aria-label="Style details"
                        aria-expanded={technical()}
                        on:click={() => setTechnical((v) => !v)}
                      >
                        <span class={caption}>Style details</span>
                        <span
                          class={
                            technical()
                              ? icon("chevron-up", { size: "sm" })
                              : icon("chevron-down", { size: "sm" })
                          }
                        />
                      </button>
                      <Show when={technical()}>
                        <span class={mono}>{read.variable}</span>
                        <span class={caption}>
                          {token.owner} · {token.value}
                        </span>
                        <Show when={observed()?.property}>
                          {(value) => (
                            <span class={mono}>
                              {read.property} now · {value()}
                            </span>
                          )}
                        </Show>
                      </Show>
                    </div>
                    <Uses read={read} details={token} follow={follow} />
                  </section>
                )}
              </Show>
            )}
          </Show>
        </Show>
      </Show>
    </div>
  );
}
