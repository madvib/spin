import { icon } from "studio-ui/icons";
import { For, Show, type JSX } from "solid-js";
import { A, useLocation } from "@solidjs/router";
import { hostPath } from "../lib/client.ts";
import { studioBase } from "../lib/mount.ts";
import { cx, em, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { ROUTES } from "../lib/routes.ts";

const TOKENS_PATH = ROUTES.find((route) => route.path === "/tokens")!.path;

const NAV_ROW = ui({
  display: "flex",
  minWidth: 0,
  alignItems: "center",
  gap: tokens.spacing[2],
  borderRadius: tokens.radius.md,
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  textStyle: "caption",
  textDecorationLine: "none",
  transitionProperty: "colors",
});
const NAV_COLUMN = ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] });
const NAV_ROW_ACTIVE = ui({ backgroundColor: tokens.color.surface_sunken, color: tokens.color.primary });
const NAV_ROW_IDLE = ui({
  color: tokens.color.text_muted,
  states: { hover: { backgroundColor: tokens.color.surface_sunken } },
});
const NAV_ICON = ui({
  display: "inline-block",
  verticalAlign: em(-0.125),
  fontSize: tokens.icon.sm,
  flexShrink: 0,
});
const NAV_LABEL = ui({
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  textStyle: "label",
});

export function TokenGroupNav(props: { extra?: JSX.Element }) {
  const location = useLocation();
  /** Both route prefixes name the same groups, and the router may be based. */
  const here = (): string => {
    const base = studioBase(location.pathname);
    const path =
      base !== "" && location.pathname.startsWith(base)
        ? location.pathname.slice(base.length) || "/"
        : location.pathname;
    return path.replace(/^\/themes(\/|$)/, `${TOKENS_PATH}$1`);
  };
  const active = (path: string): boolean => {
    const current = here();
    if (current === TOKENS_PATH) return path === GROUPS[0][0];
    return current === path || current.startsWith(`${path}/`);
  };

  return (
    <nav class={NAV_COLUMN} aria-label="Token groups">
      <For each={GROUPS}>
        {([path, label, icon]) => (
          <A
            href={hostPath(path)}
            class={cx(NAV_ROW, active(path) ? NAV_ROW_ACTIVE : NAV_ROW_IDLE)}
            aria-current={active(path) ? "page" : undefined}
          >
            <span class={cx(icon, NAV_ICON)} aria-hidden="true" />
            <span class={NAV_LABEL}>{label}</span>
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

export const GROUPS: ReadonlyArray<
  readonly [path: string, label: string, icon: string, description: string]
> = [
  [`${TOKENS_PATH}/colors`, "Color", icon("palette"), "Roles, ramps, and contrast floors"],
  [`${TOKENS_PATH}/type`, "Type", icon("type"), "Faces, styles, and scales"],
  [`${TOKENS_PATH}/spacing`, "Spacing", icon("ruler"), "Scale steps and breakpoints"],
  [`${TOKENS_PATH}/style`, "Style", icon("contrast"), "Radius, elevation, borders, and focus"],
  [`${TOKENS_PATH}/motion`, "Motion", icon("square-play"), "Durations, easings, and transitions"],
  [`${TOKENS_PATH}/icons`, "Icons", icon("layers"), "Glyph library and saved icons"],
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
