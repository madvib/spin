import { createEffect, createMemo, createSignal, For, Match, Show, Switch } from "solid-js";
import { A, useLocation } from "@solidjs/router";
import type { JSX } from "solid-js";
import { COMPONENT_ICONS } from "@spinjs/components";
import { primitiveElements } from "@spinjs/preset";
import {
  displayComponentName,
  unifiedComponentGroups,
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

/**
 * The component gallery's side list, read from the daemon.
 *
 * It used to be four hardcoded entries — and one of them (`modal`) was not a
 * component name at all, so it navigated to a page that could not resolve.
 * A list typed by hand is a list that is wrong the moment the library
 * changes; this one is the same `primitives.list` the page renders, so the
 * navigation and the content cannot disagree.
 *
 * The list is GROUPED, and every row wears the glyph its element is known
 * by. The groups are the ones the taxonomy files the elements by — the same
 * ones the reference app's rail draws and the same ones the docs' gallery
 * reads — so an element cannot be filed in one app and drawn in another.
 *
 * A flat alphabetical list is a filing convention rather than a way to find
 * anything: a reader looks for the control they want — something to type
 * into, something to click — not for the first letter of its name. So the
 * rows are bucketed by what the thing is FOR, and the group headings are
 * what a reader scans.
 *
 * The search narrows THIS list and lives here beside it: a filter that sits
 * somewhere else looks like it applies to the page. The count says what the
 * filter did without the reader having to remember what was there before,
 * and a group the search empties is hidden rather than drawn over nothing.
 */

/**
 * The quiet row every entry shares: a hole until it is the row you are on, at
 * which point the surface is raised, the edge answers and the ink is full.
 *
 * The state paints the whole tile rather than the glyph and the text: a hit
 * target that stops at the end of the word is a hit target a reader has to
 * aim at.
 *
 * The reference app's rows are buttons and carry `ghost` — the button variant
 * that takes the theme's paint off a control. A row here is a LINK, and the
 * variant is scoped to buttons, so the class would style nothing.
 *
 * The state is drawn by `data-[current]:` rather than `aria-[current]:`,
 * because the router's own active class would leave a gallery row dark on
 * every page inside it, and a state a stylesheet can see has to be the state
 * the reader is in.
 *
 * The edge that answers is the ACTING colour: the row you are on and the
 * row the pointer is on both say so in the colour the theme spends on the
 * thing that is doing something. A raised surface on a raised rail is
 * nothing at all, which is what the row used to be.
 */
const RAIL_LINK =
  "flex w-full items-center gap-2 justify-start rounded-md border border-solid border-transparent bg-transparent p-2 text-left type-body normal-case text-muted no-underline cursor-pointer hover:border-primary hover:bg-surface-raised data-[current]:border-primary data-[current]:bg-surface-sunken";

/**
 * The band a run of rows is bucketed into.
 *
 * A heading outranks the rows under it: a size that is the same or larger, a
 * heavier weight, and full ink rather than the muted step — a rail whose
 * group titles are SMALLER than its members reads as one flat list of
 * unrelated things, and one whose titles are quieter reads as a caption over
 * the very things it captions. The air above is a bigger step than the air
 * below, so the heading belongs to its group rather than to the rail.
 *
 * The padding is a step wider than the row's own, so the band hangs over the
 * column of tiles instead of hiding in it.
 *
 * The size steps down on a narrow window, where the rail is a strip rather
 * than a column and the groups are read across rather than down.
 */
const RAIL_BAND =
  "mt-4 mb-2 flex items-center gap-2 px-2 py-1 type-body-emphasized normal-case first:mt-0";

/** One row of the list: the component it names, and the glyph it wears. */
interface Row {
  /** The element's name, as the library lists it. */
  readonly name: string;
  /** The glyph the element wears: the whole class, name included. */
  readonly icon: string;
}

/** The rail's list, as a stable component the split can place. */
function NavBody(props: {
  listClass: () => string;
  query: () => string;
  setQuery: (query: string) => void;
  kindFilter: () => "all" | "css" | "spin";
  setKindFilter: (kind: "all" | "css" | "spin") => void;
  needle: () => string;
  total: () => number;
  shown: () => readonly { readonly name: string }[];
  groups: () => readonly { readonly label: string; readonly rows: readonly Row[] }[];
  path: () => string;
}) {
  return (
    <>
      <div class="flex flex-col gap-2">
        <label class="flex min-w-0 items-center gap-2">
          <span class="i-lucide-search icon-sm shrink-0 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={props.query()}
            onInput={(event) => props.setQuery(event.currentTarget.value)}
            aria-label="Filter the components"
            placeholder="filter…"
            class="min-w-0 w-full flex-1 s-sm"
          />
        </label>
        <span class="flex items-center gap-2 type-caption text-muted">
          <span class="sr-only">Kind</span>
          <StudioSelect
            label="Component kind"
            value={props.kindFilter()}
            items={[
              { value: "all", label: "All" },
              { value: "css", label: "CSS Primitives" },
              { value: "spin", label: ".spin Components" },
            ]}
            onPick={(value) => props.setKindFilter(value as "all" | "css" | "spin")}
          />
        </span>
      </div>
      <div class="flex items-center justify-between gap-2 type-caption text-muted">
        <span>
          {props.needle() === "" ? `${props.total()} components` : `${props.shown().length} of ${props.total()}`}
        </span>
      </div>
      <Switch
        fallback={
          <Show
            when={props.shown().length > 0}
            fallback={
              <p class="text-muted">
                No component matches “{props.query()}”.
              </p>
            }
          >
            <div class="flex flex-col">
              <For each={props.groups()}>
                {(group) => (
                  <>
                    <div class={RAIL_BAND}>{group.label}</div>
                    <ul class={props.listClass()}>
                      <For each={group.rows}>
                        {(row) => (
                          <li>
                            <A
                              href={`/components/${encodeURIComponent(row.name)}`}
                              class={RAIL_LINK}
                              data-current={props.path() ===
                                  `/components/${encodeURIComponent(row.name)}` ||
                                  props.path() === `/components/${row.name}`
                                ? ""
                                : undefined}
                              activeClass=""
                              inactiveClass=""
                            >
                              <i
                                class={`${row.icon} icon-md shrink-0`}
                                aria-hidden="true"
                              />
                              <span class="min-w-0 truncate capitalize">
                                {displayComponentName(row.name)}
                              </span>
                            </A>
                          </li>
                        )}
                      </For>
                    </ul>
                  </>
                )}
              </For>
            </div>
          </Show>
        }
      >
        <Match when={library() === undefined}>
          <p class="text-muted">loading…</p>
        </Match>
        <Match when={(library() ?? []).length === 0}>
          <p class="text-muted">
            No components. Is the daemon running?
          </p>
        </Match>
      </Switch>
    </>
  );
}

/** The router path without the studio's mount base: `/studio/components` reads `/components`. */
function routePath(pathname: string): string {
  const base = studioBase(pathname);
  if (base === "" || !pathname.startsWith(base)) return pathname;
  return pathname.slice(base.length) || "/";
}

export default function ComponentsLayout(props: { children?: JSX.Element }) {
  const location = useLocation();
  const [query, setQuery] = createSignal("");
  const parseKind = (search: string): "all" | "css" | "spin" => {
    const k = new URLSearchParams(search).get("kind");
    if (k === "css" || k === "primitive") return "css";
    if (k === "spin" || k === "machine") return "spin";
    return "all";
  };
  const [kindFilter, setKindFilter] = createSignal<"all" | "css" | "spin">(
    parseKind(location.search),
  );
  createEffect(() => {
    setKindFilter(parseKind(location.search));
  });
  /** Seats the filter and says so in the URL, so a kind card's link lands seated. */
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
    const all = library() ?? [];
    const asked = needle();
    const kind = kindFilter();
    return all.filter((c) =>
      (kind === "all" || c.kind === kind) &&
      (asked === "" ||
        displayComponentName(c.name).includes(asked) ||
        c.name.replace(/-/g, " ").includes(asked))
    );
  };

  const groups = createMemo(() =>
    unifiedComponentGroups(library() ?? [], kindFilter(), query(), ICONS)
  );

  /** A narrow window lays the rail out as a strip until it can be a column. */
  const navClass = () =>
    "flex w-full shrink-0 flex-col gap-3 border-b bg-surface-raised p-4 lg:w-[13rem] lg:border-b-0 lg:border-r lg:overflow-y-auto";
  const listClass = () =>
    "flex flex-wrap gap-x-2 gap-y-1 flow-list lg:flex-col lg:flex-nowrap lg:gap-1";

  return (
      <div class="flex min-h-0 flex-1 flex-col lg:flex-row">
        <nav data-studio-chrome="" aria-label="Components" class={navClass()}>
          <NavBody
            listClass={listClass}
            query={query}
            setQuery={setQuery}
            kindFilter={kindFilter}
            setKindFilter={pickKind}
            needle={needle}
            total={total}
            shown={shown}
            groups={groups}
            path={() => routePath(location.pathname)}
          />
        </nav>
        <div class="drawer-scroll flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
          {props.children}
        </div>
      </div>
  );
}
