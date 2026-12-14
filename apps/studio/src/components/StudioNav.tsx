/**
 * Studio navigation: the title is the menu trigger. Hover opens on
 * pointer devices only (never touch); click and keyboard always work.
 */
import { icon } from "spin/icons";
import { createEffect, createSignal, For, onCleanup, Show } from "solid-js";
import { A, useLocation } from "@solidjs/router";
import { menu } from "@spinjs/runtime/menu";
import { Web } from "@spinjs/kit";
import { CHILD_PATHS, CONCERNS, MARK, REDIRECTS, ROUTES } from "../lib/routes.ts";
import type { StudioRoute } from "../lib/routes.ts";
import { GROUPS } from "../routes/themes.tsx";
import { hostPath } from "../lib/client.ts";
import { studioBase } from "../lib/mount.ts";
import { activeBrand, library, activeThemeWritable } from "../lib/store.ts";
import { cx, em, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button } from "spin/primitives";
const HOVER_OPEN_MS = 150;
const HOVER_CLOSE_MS = 100;

const CARD_GRID = ui({
  display: "grid",
  gridTemplateColumns: { base: 1, sm: 2 },
  gap: tokens.spacing[2],
});
const CARD_TILE = ui({
  display: "flex",
  height: tokens.spacing[8],
  width: tokens.spacing[8],
  flexShrink: 0,
  alignItems: "center",
  justifyContent: "center",
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  color: tokens.color.primary,
});
const CARD_LINK = ui({
  display: "flex",
  minWidth: 0,
  alignItems: "start",
  gap: tokens.spacing[2],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: "transparent",
  backgroundColor: tokens.color.surface_raised,
  padding: tokens.spacing[2],
  textAlign: "left",
  textDecorationLine: "none",
  transitionProperty: "colors",
  states: {
    hover: {
      borderColor: tokens.color.primary,
      backgroundColor: tokens.color.surface_sunken,
    },
  },
});
const CARD_ROW = ui({
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[2],
  borderRadius: tokens.radius.md,
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  color: tokens.color.text_muted,
  textDecorationLine: "none",
  transitionProperty: "colors",
  states: { hover: { backgroundColor: tokens.color.surface_sunken } },
});
const CARD_PANEL = cx(
  CARD_GRID,
  ui({
    borderRadius: tokens.radius.lg,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface_raised,
    padding: tokens.spacing[3],
    boxShadow: tokens.shadow.lg,
  }),
);
const ICON_SPAN = ui({
  display: "inline-block",
  verticalAlign: em(-0.125),
  fontSize: tokens.icon.sm,
});
const CRUMB_SEP = ui({
  userSelect: "none",
  color: tokens.color.text_muted,
  textStyle: "caption",
});
const CRUMB_WRAP = ui({
  position: "relative",
  display: "inline-flex",
  flexShrink: 0,
  alignItems: "center",
});
const CRUMB_BUTTON = cx(
  button({ tone: "bare" }),
  ui({
    display: "inline-flex",
    height: tokens.spacing[8],
    alignItems: "center",
    gap: tokens.spacing[1],
    borderRadius: tokens.radius.md,
    paddingInline: tokens.spacing[2],
    backgroundColor: "transparent",
    textStyle: "caption",
    color: tokens.color.text_muted,
    transitionProperty: "colors",
    states: { hover: { backgroundColor: tokens.color.surface } },
  }),
);
const CRUMB_DROPDOWN = ui({
  position: "absolute",
  left: 0,
  top: "full",
  zIndex: tokens.z_index.dropdown,
  paddingTop: tokens.spacing[1],
});
const CHEVRON_ICON = cx(
  icon("chevron-down", { size: "sm" }),
  ui({
    display: "inline-block",
    verticalAlign: em(-0.125),
    fontSize: tokens.icon.sm,
    color: tokens.color.text_muted,
  }),
);
const NAV_CARD_BODY = ui({ display: "flex", minWidth: 0, flex: 1, flexDirection: "column", gap: tokens.spacing[1] });
const NAV_CARD_TOP = ui({ display: "flex", minWidth: 0, alignItems: "center", gap: tokens.spacing[2] });
const NAV_CARD_LABEL = ui({
  minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
  textStyle: "label", color: tokens.color.primary,
});
const NAV_CARD_BADGE = ui({
  flexShrink: 0, whiteSpace: "nowrap", borderRadius: tokens.radius.full,
  borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1], textStyle: "caption", color: tokens.color.text_muted,
});
const NAV_CARD_DESC = ui({
  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
  textStyle: "caption", color: tokens.color.text_muted,
});
const NAV_BAR = ui({
  display: "inline-flex", minWidth: 0, maxWidth: "full", alignItems: "center", gap: tokens.spacing[1],
});
const NAV_TITLE = ui({
  display: "inline-flex", minWidth: 0, flex: 1, alignItems: "center", gap: tokens.spacing[1],
  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textAlign: "center", textStyle: "label",
});
const HOME_LINK = cx(
  button({ tone: "bare" }),
  ui({
    display: "inline-flex", height: tokens.spacing[8], width: tokens.spacing[8], flexShrink: 0,
    alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.md,
    color: tokens.color.primary, transitionProperty: "colors",
    states: { hover: { backgroundColor: tokens.color.surface } },
  }),
);
const HOME_ICON = ui({
  height: tokens.spacing[4], width: tokens.spacing[4], flexShrink: 0, color: tokens.color.primary,
});
const TYPE_PANEL = ui({
  display: "flex", width: tokens.spacing[36], flexDirection: "column", gap: tokens.spacing[1],
  borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid",
  borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised,
  padding: tokens.spacing[2], boxShadow: tokens.shadow.lg,
});
const TAB_LABEL = ui({
  minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textStyle: "label",
});
const LEAF_TITLE = ui({
  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
  paddingInline: tokens.spacing[2], textStyle: "label", color: tokens.color.text_muted,
});
const NAV_MENU = ui({ minWidth: 0, maxWidth: "full" });
const MENU_WRAP = ui({
  position: "relative", display: "inline-flex", minWidth: 0, flexShrink: 1, alignItems: "center",
});
const TOKENS_PATH = GROUPS[0]?.[0].replace(/\/[^/]+$/, "") ?? "/tokens";
const TYPE_PATH = `${TOKENS_PATH}/type`;
const COMPONENTS_PATH =
  CHILD_PATHS.find((p) => p.endsWith("/:name"))?.replace(/\/:name$/, "") ?? "/components";

/** Legacy `/themes` paths name the same groups as `/tokens`; known ones via `REDIRECTS`. */
const tokenPath = (path: string): string =>
  REDIRECTS[path] ?? path.replace(/^\/themes(\/|$)/, "/tokens$1");

/** A card the route table does not own: a section anchor, a kind filter. */
interface OwnedCard {
  readonly href: string;
  readonly value: string;
  readonly label: string;
  readonly icon: string;
  readonly description: string;
  readonly badge?: () => string | undefined;
}

function NavCard(props: {
  readonly href: string;
  readonly value: string;
  readonly label: string;
  readonly icon: string;
  readonly description: string;
  readonly badge?: () => string | undefined;
  readonly testId?: string;
  readonly onFollow: () => void;
}) {
  return (
    <A
      href={hostPath(props.href)}
      role="menuitem"
      aria-label={props.label}
      data-value={props.value}
      data-testid={props.testId}
      class={CARD_LINK}
      onClick={() => props.onFollow()}
    >
      <span class={CARD_TILE} aria-hidden="true">
        <span class={cx(props.icon, ICON_SPAN)} />
      </span>
      <span class={NAV_CARD_BODY}>
        <span class={NAV_CARD_TOP}>
          <span class={NAV_CARD_LABEL}>{props.label}</span>
          <Show when={props.badge?.()}>
            {(badge) => <span class={NAV_CARD_BADGE}>{badge()}</span>}
          </Show>
        </span>
        <span class={NAV_CARD_DESC}>{props.description}</span>
      </span>
    </A>
  );
}

function componentCounts(): { readonly css: number; readonly spin: number } | undefined {
  const listed = library();
  if (listed === undefined) return undefined;
  let css = 0;
  let spin = 0;
  for (const entry of listed) {
    if (entry.kind === "css") css += 1;
    else spin += 1;
  }
  return { css, spin };
}

function routeBadge(route: StudioRoute): string | undefined {
  if (route.path === TOKENS_PATH) return `${GROUPS.length} groups`;
  if (route.path === COMPONENTS_PATH) {
    const counts = componentCounts();
    return counts === undefined ? undefined : `${counts.css} CSS · ${counts.spin} .spin`;
  }
  if (route.path === "/brand") {
    return activeThemeWritable() ? activeBrand()?.name : "Read-only";
  }
  return undefined;
}

const COMPONENT_CARDS: readonly OwnedCard[] = [
  {
    href: COMPONENTS_PATH,
    value: COMPONENTS_PATH,
    label: "All",
    icon: icon("layout-dashboard"),
    description: "Every CSS primitive and .spin component",
    badge: () => {
      const counts = componentCounts();
      return counts === undefined ? undefined : `${counts.css} CSS · ${counts.spin} .spin`;
    },
  },
  {
    href: `${COMPONENTS_PATH}?kind=css`,
    value: `${COMPONENTS_PATH}?kind=css`,
    label: "CSS Primitives",
    icon: icon("box"),
    description: "Zero-JS HTML element styles and token reads",
    badge: () => {
      const counts = componentCounts();
      return counts === undefined ? undefined : `${counts.css}`;
    },
  },
  {
    href: `${COMPONENTS_PATH}?kind=spin`,
    value: `${COMPONENTS_PATH}?kind=spin`,
    label: ".spin Components",
    icon: icon("square-mouse-pointer"),
    description: "Multi-part and statechart-driven .spin SFCs",
    badge: () => {
      const counts = componentCounts();
      return counts === undefined ? undefined : `${counts.spin}`;
    },
  },
];

const TYPE_TABS: readonly { readonly path: string; readonly label: string }[] = [
  "styles",
  "faces",
  "ramps",
].flatMap((leaf) => {
  const path = CHILD_PATHS.find((p) => p === `${TYPE_PATH}/${leaf}`);
  const first = leaf[0];
  return path === undefined || first === undefined
    ? []
    : [{ path, label: `${first.toUpperCase()}${leaf.slice(1)}` }];
});

function RouteCard(props: { route: StudioRoute; onFollow: () => void }) {
  return (
    <NavCard
      href={props.route.path}
      value={props.route.path}
      label={props.route.label}
      icon={props.route.icon}
      description={props.route.description}
      badge={() => routeBadge(props.route)}
      onFollow={props.onFollow}
    />
  );
}

function OwnedRouteCard(props: { card: OwnedCard; onFollow: () => void }) {
  return (
    <NavCard
      href={props.card.href}
      value={props.card.value}
      label={props.card.label}
      icon={props.card.icon}
      description={props.card.description}
      badge={props.card.badge}
      onFollow={props.onFollow}
    />
  );
}

export default function StudioNav() {
  const location = useLocation();
  const [menuEl, setMenuEl] = createSignal<HTMLElementTagNameMap["studio-nav"]>();
  const closeMenu = (): void => {
    menuEl()?.close();
  };
  const openMenu = (): void => {
    menuEl()?.open();
  };
  const [openCrumb, setOpenCrumb] = createSignal<"area" | "section" | null>(null);
  createEffect(() => {
    void location.pathname;
    void location.search;
    closeMenu();
    setOpenCrumb(null);
  });
  const cleanPath = (): string => {
    const base = studioBase(location.pathname);
    return base !== "" && location.pathname.startsWith(base)
      ? location.pathname.slice(base.length) || "/"
      : location.pathname;
  };
  const inTokens = (): boolean => {
    const path = tokenPath(cleanPath());
    return path === TOKENS_PATH || path.startsWith(`${TOKENS_PATH}/`);
  };
  const inComponents = (): boolean => {
    const path = cleanPath();
    return path === COMPONENTS_PATH || path.startsWith(`${COMPONENTS_PATH}/`);
  };
  const areaLabel = (): string => {
    const path = cleanPath();
    if (inTokens()) return "Tokens";
    if (inComponents()) return "Components";
    const found = ROUTES.find((route) => path === route.path || path === hostPath(route.path));
    return found?.label ?? MARK.label;
  };
  const tokenGroup = (): (typeof GROUPS)[number] | undefined => {
    const path = tokenPath(cleanPath());
    if (path === TOKENS_PATH) return GROUPS[0];
    for (const entry of GROUPS) {
      const [group] = entry;
      if (path === group || path === hostPath(group)) return entry;
      if (group === TYPE_PATH && path.startsWith(`${group}/`)) return entry;
    }
    return undefined;
  };
  const typeLeaf = (): { readonly path: string; readonly label: string } | undefined => {
    const path = tokenPath(cleanPath());
    return TYPE_TABS.find((tab) => path === tab.path) ??
      (path === TYPE_PATH ? TYPE_TABS[0] : undefined);
  };
  const componentKind = (): OwnedCard | undefined => {
    if (!inComponents()) return undefined;
    const kind = new URLSearchParams(location.search).get("kind");
    if (kind === "css" || kind === "primitive") return COMPONENT_CARDS[1];
    if (kind === "spin" || kind === "machine") return COMPONENT_CARDS[2];
    return COMPONENT_CARDS[0];
  };
  const componentLeaf = (): string | undefined => {
    const path = cleanPath();
    if (!path.startsWith(`${COMPONENTS_PATH}/`)) return undefined;
    const raw = path.slice(COMPONENTS_PATH.length + 1).split("/")[0];
    if (!raw || raw.length === 0) return undefined;
    let slug = raw;
    try {
      slug = decodeURIComponent(raw);
    } catch {
      // Undecodable stays raw.
    }
    const cleanSlug = slug.replace(/^(primitive|component)-/, "");
    return cleanSlug
      .split(/[-/]/)
      .map((w) => (w[0] ? w[0].toUpperCase() + w.slice(1) : w))
      .join(" ");
  };
  let navEl: HTMLElement | undefined;
  let openTimer: ReturnType<typeof setTimeout> | undefined;
  let closeTimer: ReturnType<typeof setTimeout> | undefined;
  const onDocPointer = (event: PointerEvent): void => {
    if (openCrumb() === null) return;
    if (navEl !== undefined && event.target instanceof Node && navEl.contains(event.target)) return;
    setOpenCrumb(null);
  };
  const onDocKey = (event: KeyboardEvent): void => {
    if (event.key === "Escape") setOpenCrumb(null);
  };
  globalThis.addEventListener("pointerdown", onDocPointer);
  globalThis.addEventListener("keydown", onDocKey);
  let crumbOpenTimer: ReturnType<typeof setTimeout> | undefined;
  let crumbCloseTimer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    clearTimeout(crumbOpenTimer);
    clearTimeout(crumbCloseTimer);
    globalThis.removeEventListener("pointerdown", onDocPointer);
    globalThis.removeEventListener("keydown", onDocKey);
  });
  const cancelOpen = (): void => {
    clearTimeout(openTimer);
    openTimer = undefined;
  };
  const cancelClose = (): void => {
    clearTimeout(closeTimer);
    closeTimer = undefined;
  };
  const enterCrumb = (target: "area" | "section", event: PointerEvent): void => {
    if (event.pointerType === "touch") return;
    clearTimeout(crumbCloseTimer);
    crumbCloseTimer = undefined;
    cancelOpen();
    closeMenu();
    if (openCrumb() === target) return;
    clearTimeout(crumbOpenTimer);
    crumbOpenTimer = setTimeout(() => {
      crumbOpenTimer = undefined;
      setOpenCrumb(target);
    }, HOVER_OPEN_MS);
  };
  const leaveCrumb = (target: "area" | "section"): void => {
    clearTimeout(crumbOpenTimer);
    crumbOpenTimer = undefined;
    clearTimeout(crumbCloseTimer);
    crumbCloseTimer = setTimeout(() => {
      crumbCloseTimer = undefined;
      setOpenCrumb((c) => (c === target ? null : c));
    }, HOVER_CLOSE_MS);
  };
  const close = (): void => {
    cancelOpen();
    cancelClose();
    clearTimeout(crumbOpenTimer);
    crumbOpenTimer = undefined;
    clearTimeout(crumbCloseTimer);
    crumbCloseTimer = undefined;
    closeMenu();
    setOpenCrumb(null);
  };
  return (
    <nav
      ref={(node) => {
        navEl = node;
      }}
      aria-label="Breadcrumb"
      class={NAV_BAR}
    >
      <A
        href={hostPath(MARK.path)}
        data-testid="studio-home"
        title={MARK.label}
        aria-label={MARK.label}
        class={HOME_LINK}
        onClick={close}
      >
        <Web size={16} class={HOME_ICON} />
      </A>

      <span class={CRUMB_SEP} aria-hidden="true">/</span>

      <span
        class={MENU_WRAP}
        onPointerEnter={(event) => {
          if (event.pointerType === "touch") return;
          cancelClose();
          setOpenCrumb(null);
          if (openTimer !== undefined) return;
          openTimer = setTimeout(() => {
            openTimer = undefined;
            openMenu();
          }, HOVER_OPEN_MS);
        }}
        onPointerLeave={() => {
          cancelOpen();
          if (closeTimer !== undefined) return;
          closeTimer = setTimeout(() => {
            closeTimer = undefined;
            closeMenu();
          }, HOVER_CLOSE_MS);
        }}
      >
        <studio-nav ref={(el) => setMenuEl(el)} class={NAV_MENU}>
          <span slot="title" class={NAV_TITLE}>
            <span>{areaLabel()}</span>
          </span>
          <div slot="cards">
            <div class={CARD_GRID} role="menu" aria-label="Navigate">
              <For each={CONCERNS}>{(route) => <RouteCard route={route} onFollow={close} />}</For>
            </div>
          </div>
        </studio-nav>
      </span>

      <Show when={tokenGroup()}>
        {(group) => (
          <>
            <span class={CRUMB_SEP} aria-hidden="true">/</span>
            <span
              class={CRUMB_WRAP}
              onPointerEnter={(e) => enterCrumb("area", e)}
              onPointerLeave={() => leaveCrumb("area")}
            >
              <button
                type="button"
                data-testid="crumb-themes"
                class={CRUMB_BUTTON}
                aria-expanded={openCrumb() === "area"}
                onClick={() => setOpenCrumb((c) => (c === "area" ? null : "area"))}
              >
                <span>{group()[1]}</span>
                <span class={CHEVRON_ICON} aria-hidden="true" />
              </button>
              <Show when={openCrumb() === "area"}>
                <div
                  class={CRUMB_DROPDOWN}
                >
                  <div
                    class={CARD_PANEL}
                    role="menu"
                    aria-label="Tokens"
                  >
                    <For each={GROUPS}>
                      {([path, label, icon, description]) => (
                        <NavCard
                          href={path}
                          value={path}
                          label={label}
                          icon={icon}
                          description={description}
                          onFollow={close}
                        />
                      )}
                    </For>
                  </div>
                </div>
              </Show>
            </span>
          </>
        )}
      </Show>

      <Show when={typeLeaf()}>
        {(leaf) => (
          <>
            <span class={CRUMB_SEP} aria-hidden="true">/</span>
            <span
              class={CRUMB_WRAP}
              onPointerEnter={(e) => enterCrumb("section", e)}
              onPointerLeave={() => leaveCrumb("section")}
            >
              <button
                type="button"
                data-testid="crumb-type"
                class={CRUMB_BUTTON}
                aria-expanded={openCrumb() === "section"}
                onClick={() => setOpenCrumb((c) => (c === "section" ? null : "section"))}
              >
                <span>{leaf().label}</span>
                <span class={CHEVRON_ICON} aria-hidden="true" />
              </button>
              <Show when={openCrumb() === "section"}>
                <div
                  class={CRUMB_DROPDOWN}
                >
                  <div class={TYPE_PANEL} role="menu" aria-label="Type">
                    <For each={TYPE_TABS}>
                      {(tab) => (
                        <A
                          href={hostPath(tab.path)}
                          role="menuitem"
                          data-value={tab.path}
                          class={CARD_ROW}
                          onClick={close}
                        >
                          <span class={TAB_LABEL}>{tab.label}</span>
                        </A>
                      )}
                    </For>
                  </div>
                </div>
              </Show>
            </span>
          </>
        )}
      </Show>

      <Show when={inComponents()}>
        <span class={CRUMB_SEP} aria-hidden="true">/</span>
        <Show
          when={componentLeaf()}
          fallback={
            <span
              class={CRUMB_WRAP}
              onPointerEnter={(e) => enterCrumb("area", e)}
              onPointerLeave={() => leaveCrumb("area")}
            >
              <button
                type="button"
                data-testid="crumb-components"
                class={CRUMB_BUTTON}
                aria-expanded={openCrumb() === "area"}
                onClick={() => setOpenCrumb((c) => (c === "area" ? null : "area"))}
              >
                <span>{componentKind()?.label ?? "All"}</span>
                <span class={CHEVRON_ICON} aria-hidden="true" />
              </button>
              <Show when={openCrumb() === "area"}>
                <div
                  class={CRUMB_DROPDOWN}
                >
                  <div
                    class={CARD_PANEL}
                    role="menu"
                    aria-label="Components"
                  >
                    <For each={COMPONENT_CARDS}>
                      {(card) => <OwnedRouteCard card={card} onFollow={close} />}
                    </For>
                  </div>
                </div>
              </Show>
            </span>
          }
        >
          {(title) => <span class={LEAF_TITLE}>{title()}</span>}
        </Show>
      </Show>
    </nav>
  );
}
