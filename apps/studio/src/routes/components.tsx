/** The component library's navigation, shared by the gallery and the workbench. */

import { icon } from "spin/icons";
import { createMemo, createSignal, For, Match, Show, Switch } from "solid-js";
import type { JSX } from "solid-js";
import { A, useLocation, useSearchParams } from "@solidjs/router";
import { COMPONENT_ICONS } from "@spinjs/components";
import { primitiveElements } from "@spinjs/primitives/catalog";
import {
  componentHref,
  componentScope,
  displayComponentName,
  unifiedComponentGroups,
  type RpcComponent,
} from "../lib/primitives.ts";
import { library } from "../lib/store.ts";
import { studioBase } from "../lib/mount.ts";
import StudioSelect from "../components/StudioSelect.tsx";
import { cx, em, inset, pct, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { field } from "spin/primitives";

const ICONS: Readonly<Record<string, string>> = Object.fromEntries([
  ...primitiveElements().map((element) => [element.name, element.icon] as const),
  ...Object.entries(COMPONENT_ICONS).map(([name, icon]) => [`component-${name}`, icon] as const),
]);

const NAV_LINK_BASE = ui({
  display: "flex",
  width: "full",
  alignItems: "center",
  gap: tokens.spacing[2],
  justifyContent: "start",
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: "transparent",
  backgroundColor: "transparent",
  padding: tokens.spacing[2],
  textAlign: "left",
  textStyle: "body",
  textTransform: "none",
  color: tokens.color.text_muted,
  textDecoration: "none",
  cursor: "pointer",
  states: {
    hover: { borderColor: tokens.color.primary, backgroundColor: tokens.color.surface_raised },
  },
});

const NAV_LINK_CURRENT = ui({
  display: "flex",
  width: "full",
  alignItems: "center",
  gap: tokens.spacing[2],
  justifyContent: "start",
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.primary,
  backgroundColor: tokens.color.surface_sunken,
  padding: tokens.spacing[2],
  textAlign: "left",
  textStyle: "body",
  textTransform: "none",
  color: tokens.color.text_muted,
  textDecoration: "none",
  cursor: "pointer",
  states: {
    hover: { borderColor: tokens.color.primary, backgroundColor: tokens.color.surface_raised },
  },
});

const NAV_BAND = ui({
  marginTop: tokens.spacing[4],
  marginBottom: tokens.spacing[2],
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[2],
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  textStyle: "body-emphasized",
  textTransform: "none",
  states: { first: { marginTop: 0 } },
});

/** The router path without the studio's mount base. */
function routePath(pathname: string): string {
  const base = studioBase(pathname);
  if (base === "" || !pathname.startsWith(base)) return pathname;
  return pathname.slice(base.length) || "/";
}

export function componentKind(search: string): "all" | "css" | "spin" {
  const kind = new URLSearchParams(search).get("kind");
  if (kind === "css" || kind === "primitive") return "css";
  if (kind === "spin" || kind === "machine") return "spin";
  return "all";
}

/** Navigator for `WorkbenchShell.left`: filter, count, and the taxonomy list. */
export function ComponentNav() {
  const location = useLocation();
  const [, setParams] = useSearchParams();
  const [query, setQuery] = createSignal("");
  const scope = () => componentScope(location.search);
  const inventory = () => library(scope());
  const kindFilter = () => componentKind(location.search);
  const pickKind = (kind: "all" | "css" | "spin"): void =>
    setParams({ kind: kind === "all" ? undefined : kind }, { replace: true });

  const needle = () => query().trim().toLowerCase();
  const total = () => inventory()?.length ?? 0;
  const shown = () => {
    const asked = needle();
    const kind = kindFilter();
    return (inventory() ?? []).filter(
      (component) =>
        (kind === "all" || component.kind === kind) &&
        (asked === "" ||
          displayComponentName(component.name).includes(asked) ||
          component.name.replace(/-/g, " ").includes(asked)),
    );
  };
  const groups = createMemo(() =>
    unifiedComponentGroups(inventory() ?? [], kindFilter(), query(), ICONS),
  );
  const byName = createMemo(
    () => new Map((inventory() ?? []).map((component) => [component.name, component] as const)),
  );
  const disconnected = () => library("library")?.[0]?.disconnected === true;
  const indicator = (name: string): string => {
    const component: RpcComponent | undefined = byName().get(name);
    if (component === undefined) return "css";
    if (component.source === "project") return "project";
    return component.kind === "spin" ? "spin" : "css";
  };

  return (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
      <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
        <label
          class={ui({ display: "flex", minWidth: 0, alignItems: "center", gap: tokens.spacing[2] })}
        >
          <span
            class={cx(
              icon("search", { size: "sm" }),
              ui({
                display: "inline-block",
                verticalAlign: em(-0.125),
                fontSize: tokens.icon.sm,
                flexShrink: 0,
                color: tokens.color.text_muted,
              }),
            )}
            aria-hidden="true"
          />
          <input
            type="search"
            value={query()}
            onInput={(event) => setQuery(event.currentTarget.value)}
            aria-label="Filter the components"
            placeholder="filter…"
            class={cx(field({ size: "sm" }), ui({ minWidth: 0, width: "full", flex: 1 }))}
          />
        </label>
        <span
          class={ui({
            display: "flex",
            alignItems: "center",
            gap: tokens.spacing[2],
            textStyle: "caption",
            color: tokens.color.text_muted,
          })}
        >
          <span
            class={ui({
              position: "absolute",
              width: 1,
              height: 1,
              overflow: "hidden",
              whiteSpace: "nowrap",
              clipPath: inset(pct(50)),
            })}
          >
            Kind
          </span>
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
      <div
        class={ui({
          display: "flex",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[2],
          textStyle: "caption",
          color: tokens.color.text_muted,
        })}
      >
        <span>
          {needle() === "" && kindFilter() === "all"
            ? `${total()} components`
            : `${shown().length} of ${total()}`}
        </span>
      </div>
      <Show when={disconnected()} fallback={
        <nav aria-label="Component inventory" class={ui({ display: "flex", gap: tokens.spacing[1] })}>
          <A href={componentHref(undefined, "project")}
            class={scope() === "project" ? NAV_LINK_CURRENT : NAV_LINK_BASE}
            aria-current={scope() === "project" ? "page" : undefined}
          >Installed</A>
          <A href={componentHref(undefined, "library")}
            class={scope() === "library" ? NAV_LINK_CURRENT : NAV_LINK_BASE}
            aria-current={scope() === "library" ? "page" : undefined}
          >Browse library</A>
        </nav>
      }>
        <p class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
          Curated demo — no live project build stands behind these specimens.
        </p>
      </Show>
      <Switch
        fallback={
          <Show
            when={shown().length > 0}
            fallback={
              <p class={ui({ color: tokens.color.text_muted })}>
                No component matches “{query()}”.
              </p>
            }
          >
            <nav
              aria-label="Components"
              class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}
            >
              <For each={groups()}>
                {(group) => (
                  <>
                    <div class={NAV_BAND}>{group.label}</div>
                    <ul
                      class={ui({
                        display: "flex",
                        flexDirection: "column",
                        gap: tokens.spacing[1],
                      })}
                    >
                      <For each={group.rows}>
                        {(row) => (
                          <li>
                            <A
                              href={componentHref(row.name, scope())}
                              class={
                                routePath(location.pathname) ===
                                  `/components/${encodeURIComponent(row.name)}` ||
                                routePath(location.pathname) === `/components/${row.name}`
                                  ? NAV_LINK_CURRENT
                                  : NAV_LINK_BASE
                              }
                              activeClass=""
                              inactiveClass=""
                            >
                              <i
                                class={`${row.icon} ${ui({ display: "inline-block", verticalAlign: em(-0.125), fontSize: tokens.icon.md, flexShrink: 0 })}`}
                                aria-hidden="true"
                              />
                              <span
                                class={ui({
                                  minWidth: 0,
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                  textTransform: "capitalize",
                                })}
                              >
                                {displayComponentName(row.name)}
                              </span>
                              <span
                                class={ui({
                                  marginInlineStart: "auto",
                                  flexShrink: 0,
                                  textStyle: "caption",
                                  color: tokens.color.text_muted,
                                })}
                              >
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
        <Match when={inventory() === undefined}>
          <p class={ui({ color: tokens.color.text_muted })}>loading…</p>
        </Match>
        <Match when={inventory()?.length === 0}>
          <p class={ui({ color: tokens.color.text_muted })}>
            {scope() === "project" ? "No components adopted by this project." : "No library components available."}
          </p>
        </Match>
      </Switch>
    </div>
  );
}

export default function ComponentsLayout(props: { children?: JSX.Element }) {
  return (
    <div
      class={ui({ display: "flex", minHeight: 0, minWidth: 0, flex: 1, flexDirection: "column" })}
    >
      {props.children}
    </div>
  );
}
