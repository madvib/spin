import { icon } from "spin/icons";
import { For, Show, type JSX } from "solid-js";
import { A, useLocation } from "@solidjs/router";
import { hostPath } from "../lib/client.ts";
import { studioBase } from "../lib/mount.ts";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";

const NAV_ROW =
  "bare flex min-w-0 items-center gap-2 rounded-md px-2 py-1 type-caption no-underline transition-colors";

/** The six groups as navigation rows, with room for in-page jump links. */
export function TokenGroupNav(props: { extra?: JSX.Element }) {
  const location = useLocation();
  /** Both route prefixes name the same groups, and the router may be based. */
  const here = (): string => {
    const base = studioBase(location.pathname);
    const path =
      base !== "" && location.pathname.startsWith(base)
        ? location.pathname.slice(base.length) || "/"
        : location.pathname;
    return path.replace(/^\/themes(\/|$)/, "/tokens$1");
  };
  const active = (path: string): boolean => {
    const current = here();
    if (current === "/tokens") return path === GROUPS[0][0];
    return current === path || current.startsWith(`${path}/`);
  };

  return (
    <nav
      class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}
      aria-label="Token groups"
    >
      <For each={GROUPS}>
        {([path, label, icon]) => (
          <A
            href={hostPath(path)}
            class={NAV_ROW}
            classList={{
              "bg-surface-sunken text-primary": active(path),
              "text-muted hover:bg-surface-sunken": !active(path),
            }}
            aria-current={active(path) ? "page" : undefined}
          >
            <span class={`icon-sm shrink-0 ${icon}`} aria-hidden="true" />
            <span
              class={ui({
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                textStyle: "label",
              })}
            >
              {label}
            </span>
          </A>
        )}
      </For>
      <Show when={props.extra}>
        {(extra) => (
          <div
            class={ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[2],
              borderTopWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              paddingTop: tokens.spacing[3],
            })}
          >
            <span class={ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted })}>
              On this page
            </span>
            {extra()}
          </div>
        )}
      </Show>
    </nav>
  );
}

/**
 * The token-group side list: six static rows, no grouping, no search.
 *
 * The same split shape the components gallery lays out — a rail beside the
 * page, a strip above it in the drawer or on a narrow window — but six rows
 * need neither the gallery's grouping nor its filter. The links spell their
 * own paths: the groups are children of this route, and a child path is the
 * one thing a table cannot name without becoming the router.
 */
export const GROUPS: ReadonlyArray<
  readonly [path: string, label: string, icon: string, description: string]
> = [
  ["/tokens/colors", "Color", icon("palette"), "Roles, ramps, and contrast floors"],
  ["/tokens/type", "Type", icon("type"), "Faces, styles, and scales"],
  ["/tokens/spacing", "Spacing", icon("ruler"), "Scale steps and breakpoints"],
  ["/tokens/style", "Style", icon("contrast"), "Radius, elevation, borders, and focus"],
  ["/tokens/motion", "Motion", icon("square-play"), "Durations, easings, and transitions"],
  ["/tokens/icons", "Icons", icon("layers"), "Glyph library and saved icons"],
];

export default function ThemesLayout(props: { children?: JSX.Element }) {
  return (
    <div
      class={ui({ display: "flex", minHeight: 0, minWidth: 0, flex: 1, flexDirection: "column" })}
    >
      {props.children}
    </div>
  );
}
