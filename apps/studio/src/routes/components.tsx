/** The component library's navigation, shared by the gallery and the workbench. */

import { createEffect, createMemo, createSignal, For, Match, Show, Switch } from "solid-js";
import type { JSX } from "solid-js";
import { A, useLocation } from "@solidjs/router";
import { COMPONENT_ICONS } from "@spinjs/components";
import { primitiveElements } from "@spinjs/preset";
import {
  displayComponentName,
  unifiedComponentGroups,
  type RpcComponent,
} from "../lib/primitives.ts";
import { library } from "../lib/store.ts";
import { studioBase } from "../lib/mount.ts";
import StudioSelect from "../components/StudioSelect.tsx";

const ICONS: Readonly<Record<string, string>> = Object.fromEntries([
  ...primitiveElements.map((element) => [element.name, element.icon] as const),
  ...Object.entries(COMPONENT_ICONS).map(
    ([name, icon]) => [`component-${name}`, icon] as const,
  ),
]);

const NAV_LINK =
  "flex w-full items-center gap-2 justify-start rounded-md border border-solid border-transparent bg-transparent p-2 text-left type-body normal-case text-muted no-underline cursor-pointer hover:border-primary hover:bg-surface-raised data-[current]:border-primary data-[current]:bg-surface-sunken";

const NAV_BAND =
  "mt-4 mb-2 flex items-center gap-2 px-2 py-1 type-body-emphasized normal-case first:mt-0";

/** The router path without the studio's mount base. */
function routePath(pathname: string): string {
  const base = studioBase(pathname);
  if (base === "" || !pathname.startsWith(base)) return pathname;
  return pathname.slice(base.length) || "/";
}

function parseKind(search: string): "all" | "css" | "spin" {
  const kind = new URLSearchParams(search).get("kind");
  if (kind === "css" || kind === "primitive") return "css";
  if (kind === "spin" || kind === "machine") return "spin";
  return "all";
}

/** Navigator for `WorkbenchShell.left`: filter, count, and the taxonomy list. */
export function ComponentNav() {
  const location = useLocation();
  const [query, setQuery] = createSignal("");
  const [kindFilter, setKindFilter] = createSignal<"all" | "css" | "spin">(
    parseKind(location.search),
  );
  createEffect(() => setKindFilter(parseKind(location.search)));

  const pickKind = (kind: "all" | "css" | "spin"): void => {
    setKindFilter(kind);
    const url = new URL(window.location.href);
    if (kind === "all") url.searchParams.delete("kind");
    else url.searchParams.set("kind", kind);
    window.history.replaceState(null, "", url);
  };

  const needle = () => query().trim().toLowerCase();
  const total = () => library()?.length ?? 0;
  const shown = () => {
    const asked = needle();
    const kind = kindFilter();
    return (library() ?? []).filter((component) =>
      (kind === "all" || component.kind === kind) &&
      (asked === "" ||
        displayComponentName(component.name).includes(asked) ||
        component.name.replace(/-/g, " ").includes(asked))
    );
  };
  const groups = createMemo(() =>
    unifiedComponentGroups(library() ?? [], kindFilter(), query(), ICONS),
  );
  const byName = createMemo(
    () => new Map((library() ?? []).map((component) => [component.name, component] as const)),
  );
  const indicator = (name: string): string => {
    const component: RpcComponent | undefined = byName().get(name);
    if (component === undefined) return "css";
    if (component.source === "project") return "project";
    return component.kind === "spin" ? "spin" : "css";
  };

  return (
    <div class="stack-sm">
      <div class="flex flex-col gap-2">
        <label class="flex min-w-0 items-center gap-2">
          <span class="i-lucide-search icon-sm shrink-0 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={query()}
            onInput={(event) => setQuery(event.currentTarget.value)}
            aria-label="Filter the components"
            placeholder="filter…"
            class="min-w-0 w-full flex-1 s-sm"
          />
        </label>
        <span class="flex items-center gap-2 type-caption text-muted">
          <span class="sr-only">Kind</span>
          <StudioSelect
            label="Component kind"
            value={kindFilter()}
            items={[
              { value: "all", label: "All" },
              { value: "css", label: "CSS Primitives" },
              { value: "spin", label: ".spin Components" },
            ]}
            onPick={(value) => pickKind(value as "all" | "css" | "spin")}
          />
        </span>
      </div>
      <div class="flex items-center justify-between gap-2 type-caption text-muted">
        <span>
          {needle() === "" && kindFilter() === "all"
            ? `${total()} components`
            : `${shown().length} of ${total()}`}
        </span>
      </div>
      <Switch
        fallback={
          <Show
            when={shown().length > 0}
            fallback={<p class="text-muted">No component matches “{query()}”.</p>}
          >
            <nav aria-label="Components" class="stack-sm">
              <For each={groups()}>
                {(group) => (
                  <>
                    <div class={NAV_BAND}>{group.label}</div>
                    <ul class="stack-xs">
                      <For each={group.rows}>
                        {(row) => (
                          <li>
                            <A
                              href={`/components/${encodeURIComponent(row.name)}`}
                              class={NAV_LINK}
                              data-current={
                                routePath(location.pathname) ===
                                  `/components/${encodeURIComponent(row.name)}` ||
                                routePath(location.pathname) === `/components/${row.name}`
                                  ? ""
                                  : undefined
                              }
                              activeClass=""
                              inactiveClass=""
                            >
                              <i class={`${row.icon} icon-md shrink-0`} aria-hidden="true" />
                              <span class="min-w-0 truncate capitalize">
                                {displayComponentName(row.name)}
                              </span>
                              <span class="ms-auto shrink-0 type-caption text-muted">
                                {indicator(row.name)}
                              </span>
                            </A>
                          </li>
                        )}
                      </For>
                    </ul>
                  </>
                )}
              </For>
            </nav>
          </Show>
        }
      >
        <Match when={library() === undefined}>
          <p class="text-muted">loading…</p>
        </Match>
        <Match when={(library() ?? []).length === 0}>
          <p class="text-muted">No components. Is the daemon running?</p>
        </Match>
      </Switch>
    </div>
  );
}

export default function ComponentsLayout(props: { children?: JSX.Element }) {
  return (
    <div class="flex min-h-0 min-w-0 flex-1 flex-col">
      {props.children}
    </div>
  );
}
