import { createMemo, createSignal, For, Show, type Accessor } from "solid-js";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";
import { icon } from "minimal-ui/icons";
import { Logo, ThemePicker, type ThemeState } from "@spinjs/kit";
import { CATALOG } from "./catalog.ts";
import { MONTAGE_ROUTE } from "./routes.ts";
import { RECIPE_SECTIONS } from "@spinjs/spinnaret/organization";
import { THEMES } from "./themes.ts";
import { SECTION_COUNTS } from "./utilities.tsx";
import { glyphFor } from "./app-theme.tsx";
import { APP_HEADER, COUNT_BADGE, CURRENT_TILE, MUTED_CODE, RAIL_BAND, RAIL_EMPTY, RAIL_HEAD, RAIL_LINK, RAIL_NAV, SEARCH_FIELD, SEARCH_INPUT, SEGMENT_GROUP, SURFACE_LINK, TRUNC_LABEL } from "./app-styles.tsx";

export const COMPONENTS_ROUTE = "/components";
export const UTILITIES_ROUTE = "/utilities";

/** Utilities section named by a route; "" for the bare route. */
export function routeSection(route: string): string {
  const parts = route.split("/");
  if (parts[1] !== "utilities") return "";
  return parts[2] ?? "";
}

/** Rail header: brand lockup (not a control) + theme picker. Search lives in the rail list it filters. */
export function AppHeader(props: { state: ThemeState }) {
  return (
    <div class={APP_HEADER}>
      <div
        class={ui({
          display: "flex",
          alignItems: "center",
          gap: tokens.spacing[2],
          paddingBlock: tokens.spacing[4],
        })}
      >
        <Logo size="sm" />
      </div>
      <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
        <span class={cx(MUTED_CODE, ui({ flexShrink: 0 }))}>theme</span>
        <ThemePicker state={props.state} class={ui({ minWidth: 0, flex: 1 })} />
      </div>
    </div>
  );
}

/** Rail row union: components carry a glyph, sections carry a utility count. */
interface RailRow {
  readonly id: string;
  readonly title: string;
  readonly icon?: string;
  readonly count?: number;
}

/** Rail: header, surface switch, search filter, banded list. Empty groups are hidden. */
export function Rail(props: {
  route: Accessor<string>;
  query: Accessor<string>;
  setQuery: (query: string) => void;
  state: ThemeState;
}) {
  const [kindFilter, setKindFilter] = createSignal<"all" | "primitive" | "machine">("all");
  const needle = createMemo(() => props.query().trim().toLowerCase());
  const utilities = () => props.route().startsWith(UTILITIES_ROUTE);
  // Montage is a page, not a component surface: the switch is its only rail control.
  const montage = () => props.route().startsWith(MONTAGE_ROUTE);

  const components = createMemo(() =>
    [...CATALOG.entries]
      .filter((entry) => entry.title.toLowerCase().includes(needle()))
      .sort((a, b) => a.title.localeCompare(b.title)),
  );

  const sections = createMemo(() =>
    RECIPE_SECTIONS.filter((s) => s.title.toLowerCase().includes(needle())),
  );

  const shown = () => (utilities() ? sections().length : components().length);
  const total = () => (utilities() ? RECIPE_SECTIONS.length : CATALOG.entries.length);

  const visible = createMemo(() => new Set(components().map((entry) => entry.key)));

  /** Rail groups: catalog groups (components) or recipe sections (utilities). */
  const groups = createMemo<
    readonly {
      readonly label: string;
      readonly id?: string;
      readonly count?: number;
      readonly rows: readonly RailRow[];
    }[]
  >(() =>
    utilities()
      ? sections().map((sec) => ({
          label: sec.title,
          id: sec.id,
          count: SECTION_COUNTS[sec.id] ?? 0,
          // Utilities sections navigate by band name; they have no row pages.
          rows: [],
        }))
      : CATALOG.groups.map((group) => ({
          label: group.label,
          rows: group.entries
            .filter(
              (entry) =>
                (kindFilter() === "all" || entry.kind === kindFilter()) && visible().has(entry.key),
            )
            .map((entry) => ({
              id: entry.referenceHash.slice(COMPONENTS_ROUTE.length + 1),
              title: entry.title,
              icon: entry.icon,
            })),
        })).filter((group) => group.rows.length > 0),
  );

  return (
    <nav class={RAIL_NAV}>
      <div
        class={ui({
          flexShrink: 0,
          paddingInline: tokens.spacing[4],
          paddingTop: tokens.spacing[4],
          paddingBottom: tokens.spacing[3],
        })}
      >
        <AppHeader state={props.state} />
        <div class={SEGMENT_GROUP}>
          <button
            type="button"
            onClick={() => (location.hash = `#${UTILITIES_ROUTE}`)}
            aria-current={utilities() || undefined}
            class={cx(SURFACE_LINK, utilities() && CURRENT_TILE)}
          >
            utilities
          </button>
          <button
            type="button"
            onClick={() => (location.hash = `#${COMPONENTS_ROUTE}`)}
            aria-current={(!utilities() && !montage()) || undefined}
            class={cx(SURFACE_LINK, !utilities() && !montage() && CURRENT_TILE)}
          >
            primitives
          </button>
          <button
            type="button"
            onClick={() => (location.hash = `#${MONTAGE_ROUTE}`)}
            aria-current={montage() || undefined}
            class={cx(SURFACE_LINK, montage() && CURRENT_TILE)}
          >
            themes
          </button>
        </div>
        <Show when={!montage()}>
          <label class={SEARCH_FIELD}>
            <i
              class={cx(icon("search", { size: "sm" }), ui({ flexShrink: 0, color: tokens.color.text_muted }))}
              aria-hidden="true"
            />
            <input
              type="search"
              value={props.query()}
              onInput={(event) => props.setQuery(event.currentTarget.value)}
              aria-label="Filter the rail"
              class={SEARCH_INPUT}
            />
          </label>
          <Show when={!utilities()}>
            <div
              role="group"
              aria-label="Component kind"
              class={ui({ display: "flex", gap: tokens.spacing[1] })}
            >
              <For each={["all", "primitive", "machine"] as const}>
                {(kind) => (
                  <button
                    type="button"
                    aria-pressed={kindFilter() === kind}
                    onClick={() => setKindFilter(kind)}
                    class={cx(
                      "button-bare",
                      ui({
                        borderRadius: tokens.radius.sm,
                        paddingInline: tokens.spacing[2],
                        paddingBlock: tokens.spacing[1],
                        textStyle: "caption",
                        color: tokens.color.text_muted,
                      }),
                      kindFilter() === kind && ui({ backgroundColor: tokens.color.surface_raised }),
                    )}
                  >
                    {kind === "all" ? "all" : kind === "primitive" ? "primitives" : "interactive"}
                  </button>
                )}
              </For>
            </div>
          </Show>
        </Show>
      </div>
      <div
        class={ui({
          minHeight: 0,
          flex: 1,
          overflowY: "auto",
          paddingInline: tokens.spacing[4],
          paddingBottom: tokens.spacing[4],
        })}
      >
        <div class={RAIL_HEAD}>
          <span>{montage() ? "themes" : utilities() ? "sections" : "components"}</span>
          <span class={ui({ textStyle: "code" })}>
            {montage()
              ? `${THEMES.length}`
              : needle() === ""
                ? `${total()}`
                : `${shown()} of ${total()}`}
          </span>
        </div>
        <Show
          when={!montage() && groups().length > 0}
          fallback={
            <p class={RAIL_EMPTY}>
              {montage()
                ? "Every language, side by side. The page compares them."
                : `No ${utilities() ? "section" : "component"} matches “${props.query()}”.`}
            </p>
          }
        >
          <For each={groups()}>
            {(group) => (
              <>
                {/* Row-less group is its own row (utilities sections). */}
                <Show when={group.rows.length === 0}>
                  <button
                    type="button"
                    onClick={() => (location.hash = `#${UTILITIES_ROUTE}/${group.id ?? ""}`)}
                    aria-current={routeSection(props.route()) === (group.id ?? "") || undefined}
                    class={cx(
                      "button-ghost",
                      RAIL_LINK,
                      routeSection(props.route()) === (group.id ?? "") && CURRENT_TILE,
                    )}
                  >
                    <span class={TRUNC_LABEL}>{group.label}</span>
                    <span class={COUNT_BADGE}>{group.count}</span>
                  </button>
                </Show>
                <Show when={group.rows.length > 0}>
                  <div class={RAIL_BAND}>{group.label}</div>
                </Show>
                <For each={group.rows}>
                  {(row) => {
                    const current = () =>
                      utilities()
                        ? routeSection(props.route()) === row.id
                        : props.route() === `${COMPONENTS_ROUTE}/${row.id}`;
                    return (
                      <button
                        type="button"
                        onClick={() =>
                          (location.hash = `#${utilities() ? UTILITIES_ROUTE : COMPONENTS_ROUTE}/${row.id}`)
                        }
                        aria-current={current() || undefined}
                        class={cx(RAIL_LINK, current() && CURRENT_TILE)}
                      >
                        <Show when={row.icon !== undefined}>
                          <i class={glyphFor(row.icon, "md")} aria-hidden="true" />
                        </Show>
                        <span class={TRUNC_LABEL}>{row.title}</span>
                        <Show when={row.count !== undefined}>
                          <span class={COUNT_BADGE}>{row.count}</span>
                        </Show>
                      </button>
                    );
                  }}
                </For>
              </>
            )}
          </For>
        </Show>
      </div>
    </nav>
  );
}

/** Utilities section named by a route; "" for the bare route. */
