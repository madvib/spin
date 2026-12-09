/**
 * The `/components/*` world layout: the unified taxonomy rail on the left,
 * the gallery or detail page beside it.
 */
import { A, useLocation, useNavigate } from "@solidjs/router";
import type { RouteSectionProps } from "@solidjs/router";
import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import { COMPONENT_GROUPS } from "../shell/nav.ts";
import { icon } from "spin/icons";
import { cx, em, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { button, field } from "@spinjs/primitives";

export type ComponentKindFilter = "all" | "primitive" | "machine";

function kindOfHref(href: string): "primitive" | "machine" {
  return href.includes("/machine-") ? "machine" : "primitive";
}

/**
 * Rail glyphs, resolved through static icon() calls: the catalogs carry
 * semantic names (primitives) and preset-era `i-lucide-*` strings
 * (machines), neither of which is a class the compiler emits. The literal
 * calls below are what let the compiler prove each glyph; unknown names
 * fall back to the box glyph the catalogs themselves default to.
 */
const GLYPHS: Readonly<Record<string, string>> = {
  "badge-check": icon("check-circle", { size: "sm" }),
  bell: icon("bell", { size: "sm" }),
  box: icon("box", { size: "sm" }),
  boxes: icon("package", { size: "sm" }),
  calendar: icon("calendar", { size: "sm" }),
  "calendar-days": icon("calendar", { size: "sm" }),
  "chevron-down": icon("chevron-down", { size: "sm" }),
  "chevron-right": icon("chevron-right", { size: "sm" }),
  "chevrons-left-right": icon("move-horizontal", { size: "sm" }),
  "chevrons-up-down": icon("chevron-down", { size: "sm" }),
  "circle-dot": icon("circle", { size: "sm" }),
  "circle-user": icon("circle-user-round", { size: "sm" }),
  "columns-2": icon("frame", { size: "sm" }),
  compass: icon("compass", { size: "sm" }),
  crop: icon("frame", { size: "sm" }),
  "folder-tree": icon("folder", { size: "sm" }),
  form: icon("file-text", { size: "sm" }),
  "gallery-horizontal": icon("image", { size: "sm" }),
  gauge: icon("activity", { size: "sm" }),
  hash: icon("plus", { size: "sm" }),
  image: icon("image", { size: "sm" }),
  "key-round": icon("key-round", { size: "sm" }),
  keyboard: icon("layout-grid", { size: "sm" }),
  "layout-list": icon("list", { size: "sm" }),
  list: icon("list", { size: "sm" }),
  "list-filter": icon("filter", { size: "sm" }),
  "list-ordered": icon("list", { size: "sm" }),
  "list-tree": icon("folder", { size: "sm" }),
  loader: icon("loader-circle", { size: "sm" }),
  menu: icon("menu", { size: "sm" }),
  "message-circle": icon("message-square", { size: "sm" }),
  "message-circle-off": icon("message-square", { size: "sm" }),
  "message-square": icon("message-square", { size: "sm" }),
  minus: icon("minus", { size: "sm" }),
  "mouse-pointer-click": icon("mouse-pointer", { size: "sm" }),
  navigation: icon("compass", { size: "sm" }),
  palette: icon("palette", { size: "sm" }),
  "panel-top": icon("monitor", { size: "sm" }),
  "pen-line": icon("pen-tool", { size: "sm" }),
  pencil: icon("edit", { size: "sm" }),
  route: icon("map-pin", { size: "sm" }),
  "rows-3": icon("list", { size: "sm" }),
  sigma: icon("bar-chart-3", { size: "sm" }),
  "sliders-horizontal": icon("settings", { size: "sm" }),
  square: icon("square", { size: "sm" }),
  "square-check": icon("check-circle", { size: "sm" }),
  "square-dashed": icon("square-dashed", { size: "sm" }),
  "square-mouse-pointer": icon("mouse-pointer-2", { size: "sm" }),
  star: icon("star", { size: "sm" }),
  "sun-moon": icon("sun", { size: "sm" }),
  "table-2": icon("layout-grid", { size: "sm" }),
  tag: icon("layers", { size: "sm" }),
  tags: icon("layers", { size: "sm" }),
  timer: icon("clock", { size: "sm" }),
  "toggle-left": icon("circle", { size: "sm" }),
  "toggle-right": icon("check-circle", { size: "sm" }),
  "triangle-alert": icon("warning", { size: "sm" }),
  upload: icon("upload", { size: "sm" }),
  "whole-word": icon("align-left", { size: "sm" }),
};


export function ComponentsRail(props: {
  filter: string;
  kind: ComponentKindFilter;
  onKind: (kind: ComponentKindFilter) => void;
  onSelect?: () => void;
}): JSX.Element {
  const location = useLocation();
  const groups = createMemo(() => {
    const query = props.filter.trim().toLowerCase();
    return COMPONENT_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          (props.kind === "all" || kindOfHref(item.href) === props.kind) &&
          (query === "" || item.name.toLowerCase().includes(query)),
      ),
    })).filter((group) => group.items.length > 0);
  });
  return (
    <div class={ui({ display: "grid", gap: tokens.spacing[1] })}>
      <div
        role="group"
        aria-label="Component kind"
        class={ui({
          display: "flex",
          alignItems: "center",
          gap: tokens.spacing[1],
          borderRadius: tokens.radius.md,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface_raised,
          padding: tokens.spacing[1],
        })}
      >
        <For
          each={
            [
              { id: "all", label: "All" },
              { id: "primitive", label: "Elements" },
              { id: "machine", label: "Interactive" },
            ] as const
          }
        >
          {(entry) => {
            const active = () => props.kind === entry.id;
            return (
              <button
                type="button"
                aria-pressed={active()}
                onClick={() => props.onKind(entry.id)}
                class={
                  active()
                    ? cx(
                        button({ tone: "bare" }),
                        ui({
                          display: "inline-flex",
                          height: tokens.spacing[6],
                          flex: 1,
                          alignItems: "center",
                          justifyContent: "center",
                          borderRadius: tokens.radius.sm,
                          paddingInline: tokens.spacing[2],
                          textStyle: "caption-emphasized",
                          backgroundColor: tokens.color.primary,
                          color: tokens.color.on_primary,
                          transitionProperty: "colors",
                        }),
                      )
                    : cx(
                        button({ tone: "bare" }),
                        ui({
                          display: "inline-flex",
                          height: tokens.spacing[6],
                          flex: 1,
                          alignItems: "center",
                          justifyContent: "center",
                          borderRadius: tokens.radius.sm,
                          paddingInline: tokens.spacing[2],
                          textStyle: "caption-emphasized",
                          color: tokens.color.text_muted,
                          transitionProperty: "colors",
                          states: { hover: { backgroundColor: tokens.color.surface } },
                        }),
                      )
                }
              >
                {entry.label}
              </button>
            );
          }}
        </For>
      </div>
      <Show when={props.kind !== "all"}>
        <span
          class={ui({
            paddingInline: tokens.spacing[1],
            textStyle: "caption",
            color: tokens.color.text_muted,
          })}
        >
          {props.kind === "primitive"
            ? "Native HTML tags · CSS only"
            : "Stateful UI · @spinjs/components"}
        </span>
      </Show>
      <A
        href="/components"
        end
        onClick={() => props.onSelect?.()}
        class={cx(
          ui({
            display: "block",
            borderRadius: tokens.radius.sm,
            paddingInline: tokens.spacing[2],
            paddingBlock: tokens.spacing[1],
            textStyle: "label",
            textDecorationLine: "none",
            transitionProperty: "colors",
            transitionDuration: tokens.motion.duration.fast,
          }),
          location.pathname === "/components"
            ? ui({
                backgroundColor: tokens.color.surface_raised,
                color: tokens.color.primary,
              })
            : ui({ color: tokens.color.text_muted }),
        )}
      >
        Overview
      </A>
      <For each={groups()}>
        {(group) => (
          <>
            <span
              class={ui({
                paddingTop: tokens.spacing[2],
                textStyle: "overline",
                textTransform: "uppercase",
                color: tokens.color.text_muted,
              })}
            >
              {group.label}
            </span>
            <For each={group.items}>
              {(item) => {
                const itemKind = kindOfHref(item.href);
                return (
                  <A
                    href={item.href}
                    onClick={() => props.onSelect?.()}
                    class={cx(
                      ui({
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "between",
                        gap: tokens.spacing[2],
                        borderRadius: tokens.radius.sm,
                        paddingInline: tokens.spacing[2],
                        paddingBlock: tokens.spacing[1],
                        textStyle: "label",
                        textDecorationLine: "none",
                        transitionProperty: "colors",
                        transitionDuration: tokens.motion.duration.fast,
                      }),
                      location.pathname === item.href
                        ? ui({
                            backgroundColor: tokens.color.surface_raised,
                            color: tokens.color.primary,
                          })
                        : ui({ color: tokens.color.text_muted }),
                    )}
                  >
                    <span
                      class={ui({
                        display: "flex",
                        minWidth: 0,
                        alignItems: "center",
                        gap: tokens.spacing[2],
                      })}
                    >
                      <span
                        class={cx(
                          GLYPHS[item.icon.replace(/^i-lucide-/, "")] ?? GLYPHS["box"]!,
                          ui({
                            display: "inline-block",
                            verticalAlign: em(-0.125),
                            fontSize: tokens.icon.sm,
                            flexShrink: 0,
                          }),
                        )}
                        aria-hidden="true"
                      />
                      <span
                        class={ui({
                          minWidth: 0,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        })}
                      >
                        {item.name}
                      </span>
                    </span>
                    <span
                      class={ui({
                        flexShrink: 0,
                        textStyle: "caption",
                        color: tokens.color.text_muted,
                        opacity: 0.6,
                      })}
                    >
                      {itemKind === "primitive" ? "html" : "ui"}
                    </span>
                  </A>
                );
              }}
            </For>
          </>
        )}
      </For>
    </div>
  );
}

export function ComponentsLayout(props: RouteSectionProps): JSX.Element {
  const location = useLocation();
  const navigate = useNavigate();
  let scrollEl: HTMLDivElement | undefined;
  const [query, setQuery] = createSignal("");
  const [kind, setKind] = createSignal<ComponentKindFilter>("all");

  createEffect(() => {
    void location.pathname;
    if (scrollEl !== undefined) {
      scrollEl.scrollTop = 0;
    }
  });

  createEffect(() => {
    if (location.pathname !== "/components") return;
    const search = new URLSearchParams(location.search);
    const param = search.get("kind");
    if (param === "primitives") setKind("primitive");
    else if (param === "machines") setKind("machine");
    else setKind("all");
  });

  const handleKind = (next: ComponentKindFilter) => {
    setKind(next);
    if (location.pathname === "/components") {
      const suffix =
        next === "primitive" ? "?kind=primitives" : next === "machine" ? "?kind=machines" : "";
      navigate(`/components${suffix}`, { replace: true });
    }
  };

  return (
    <div
      ref={scrollEl}
      class={ui({
        display: "flex",
        height: "full",
        minHeight: 0,
        alignItems: "start",
        overflowY: "auto",
        backgroundColor: tokens.color.surface,
      })}
    >
      <nav
        class={ui({
          position: "sticky",
          top: 0,
          display: { base: "none", md: "flex" },
          height: "full",
          width: tokens.spacing[64],
          flexShrink: 0,
          flexDirection: "column",
          gap: tokens.spacing[4],
          overflowY: "auto",
          borderInlineEndWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          paddingInline: tokens.spacing[4],
          paddingBlock: tokens.spacing[6],
        })}
        aria-label="components"
      >
        <input
          type="search"
          placeholder="Filter components..."
          value={query()}
          onInput={(event) => setQuery(event.currentTarget.value)}
          aria-label="filter components"
          class={cx(field({ size: "sm" }), ui({ width: "full" }))}
        />
        <ComponentsRail filter={query()} kind={kind()} onKind={handleKind} />
      </nav>
      <div class={ui({ minWidth: 0, flex: 1 })}>{props.children}</div>
    </div>
  );
}
