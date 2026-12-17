import { createMemo, createResource, createSignal, For, Show } from "solid-js";
import { Web } from "@spinjs/kit/web";
import { cx, rem, sub, ui, vh, vw } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { icon } from "studio-ui/icons";
import { button, field } from "studio-ui/primitives";
import { caption, mono, quiet, row, spread, surface, words } from "./chrome.ts";
import { asset } from "./token-session.ts";
import type { Subject } from "./Isolation.tsx";

const folder = (item: Subject) => item.file.slice(0, item.file.lastIndexOf("/") + 1);
export const componentTitle = (item: Subject) =>
  words(item.file.slice(folder(item).length).replace(/\.spin$/, ""));
let inventoryRequest: Promise<Subject[]> | undefined;
export function projectComponents() {
  return (inventoryRequest ??= fetch(asset("components.json"))
    .then(async (response) => {
      if (!response.ok) throw new Error("Project component index unavailable");
      return response.json() as Promise<Subject[]>;
    })
    .catch((error) => {
      inventoryRequest = undefined;
      throw error;
    }));
}
const component = cx(
  button({ tone: "bare" }),
  row,
  ui({
    width: "full",
    height: "auto",
    padding: tokens.spacing[2],
    flexShrink: 0,
    textAlign: "left",
    borderRadius: tokens.radius.md,
    transitionProperty: "colors",
    transitionDuration: tokens.motion.duration.fast,
    states: { hover: { backgroundColor: tokens.color.neutral[200] } },
  }),
);

export function Library(props: {
  open: (subject: Subject) => void;
  active?: string;
  close?: () => void;
  standalone: boolean;
}) {
  const [inventory] = createResource(projectComponents);
  const [query, setQuery] = createSignal("");
  const results = createMemo(() => {
    if (inventory.error) return [];
    const term = query().toLowerCase().trim();
    const all = inventory() ?? [];
    return term
      ? all.filter((item) =>
          `${item.tag} ${item.file} ${componentTitle(item)}`.toLowerCase().includes(term),
        )
      : all;
  });
  return (
    <nav
      aria-label="Project components"
      class={cx(
        surface,
        ui({ boxSizing: "border-box", minHeight: 0, maxWidth: sub(vw(100), tokens.spacing[6]) }),
        props.active
          ? ui({ width: "full", height: "full" })
          : ui({
              width: rem(22),
              maxHeight: sub(vh(100), tokens.spacing[36]),
              animationName: "slide-up",
              animationDuration: tokens.motion.duration.fast,
              states: { motionReduce: { animationName: "none" } },
            }),
      )}
    >
      <div class={spread}>
        <div class={row}>
          <Web
            class={ui({
              width: tokens.spacing[6],
              height: tokens.spacing[6],
              color: tokens.color.primary,
              flexShrink: 0,
            })}
          />
          <span class={ui({ textStyle: "heading" })}>Components</span>
          <span class={caption}>{results().length}</span>
        </div>
        <Show when={props.close}>
          <button type="button" class={quiet} aria-label="Close library" on:click={props.close}>
            <span class={icon("close", { size: "sm" })} />
          </button>
        </Show>
      </div>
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
          aria-label="Find components"
          placeholder="Find a component"
          disabled={inventory.loading}
          class={cx(
            field(),
            ui({ paddingInlineStart: tokens.spacing[10], width: "full", minWidth: 0 }),
          )}
          value={query()}
          on:input={(event) => setQuery(event.currentTarget.value)}
          on:keydown={(event) => {
            if (event.isComposing) return;
            if (event.key === "Enter") {
              event.preventDefault();
              const first = results()[0];
              if (first) props.open(first);
            } else if (event.key === "Escape" && query()) {
              event.preventDefault();
              setQuery("");
            }
          }}
        />
      </label>
      <div
        class={ui({
          display: "flex",
          flexDirection: "column",
          gap: tokens.spacing[1],
          overflowY: "auto",
          overscrollBehavior: "contain",
          minHeight: 0,
        })}
      >
        <Show
          when={!inventory.error}
          fallback={<span role="alert">Project component index unavailable</span>}
        >
          <For
            each={results()}
            fallback={
              <span class={caption}>
                {inventory.loading
                  ? "Loading components…"
                  : query()
                    ? "No matching components"
                    : "No project components found"}
              </span>
            }
          >
            {(item, i) => {
              const active = () => props.active === item.tag;
              const here = !props.standalone && document.getElementsByTagName(item.tag).length > 0;
              return (
                <>
                  <Show
                    when={folder(item) && (!i() || folder(results()[i() - 1]!) !== folder(item))}
                  >
                    <div
                      class={cx(
                        row,
                        caption,
                        ui({ paddingBlock: tokens.spacing[1], overflowWrap: "anywhere" }),
                      )}
                    >
                      <span class={icon("folder-open", { size: "sm" })} />
                      {folder(item).slice(0, -1)}
                    </div>
                  </Show>
                  <button
                    type="button"
                    aria-label={item.tag}
                    aria-current={active() ? "page" : undefined}
                    title={item.file}
                    class={cx(
                      component,
                      active() && ui({ backgroundColor: tokens.color.neutral[200] }),
                    )}
                    on:click={() => props.open(item)}
                  >
                    <span
                      class={cx(
                        icon("box", { size: "md" }),
                        ui({ color: tokens.color.primary, flexShrink: 0 }),
                      )}
                    />
                    <span
                      class={ui({
                        display: "flex",
                        flexDirection: "column",
                        flex: 1,
                        minWidth: 0,
                        whiteSpace: "normal",
                        overflowWrap: "anywhere",
                      })}
                    >
                      <span class={ui({ textStyle: "label" })}>{componentTitle(item)}</span>
                      <span class={mono}>{item.tag}</span>
                    </span>
                    <Show when={active()} fallback={here && <span class={caption}>On page</span>}>
                      <span
                        class={cx(
                          icon("check", { size: "sm" }),
                          ui({ color: tokens.color.primary }),
                        )}
                      />
                    </Show>
                  </button>
                </>
              );
            }}
          </For>
        </Show>
      </div>
    </nav>
  );
}
