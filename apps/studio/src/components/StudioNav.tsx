/**
 * The studio's navigation: the page title is the menu.
 *
 * No hamburger: the title in the bar is the trigger, and the card it opens
 * names every route. Click works everywhere; where the pointer hovers,
 * resting on the title opens the card and leaving the surface closes it —
 * touch never opens, and the keyboard path is untouched.
 *
 * The card is a grid of route cards plus the six token-group cards inline —
 * no flyout, no nesting. The menu machine owns the trigger, the position,
 * and the dismiss; the cards are the studio's own links, slotted into the
 * menu's content, so they carry descriptions and icons no menu row can.
 */
import { icon } from "spin/icons";
import { createEffect, createSignal, For, onCleanup, Show } from "solid-js";
import { A, useLocation } from "@solidjs/router";
import { useSpinController } from "@spinjs/components/solid";
import { menu } from "@spinjs/components/menu";
import { Web } from "@spinjs/kit";
import { CONCERNS, MARK, ROUTES } from "../lib/routes.ts";
import type { StudioRoute } from "../lib/routes.ts";
import { GROUPS } from "../routes/themes.tsx";
import { hostPath } from "../lib/client.ts";
import { studioBase } from "../lib/mount.ts";
import { activeBrand, library, activeThemeWritable } from "../lib/store.ts";
import { cx, em, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { button } from "@spinjs/primitives";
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
        <span
          class={cx(
            props.icon,
            ui({
              display: "inline-block",
              verticalAlign: em(-0.125),
              fontSize: tokens.icon.sm,
            }),
          )}
        />
      </span>
      <span
        class={ui({
          display: "flex",
          minWidth: 0,
          flex: 1,
          flexDirection: "column",
          gap: tokens.spacing[1],
        })}
      >
        <span
          class={ui({ display: "flex", minWidth: 0, alignItems: "center", gap: tokens.spacing[2] })}
        >
          <span
            class={ui({
              minWidth: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              textStyle: "label",
              color: tokens.color.primary,
            })}
          >
            {props.label}
          </span>
          <Show when={props.badge?.()}>
            {(badge) => (
              <span
                class={ui({
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                  borderRadius: tokens.radius.full,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface,
                  paddingInline: tokens.spacing[2],
                  paddingBlock: tokens.spacing[1],
                  textStyle: "caption",
                  color: tokens.color.text_muted,
                })}
              >
                {badge()}
              </span>
            )}
          </Show>
        </span>
        <span
          class={ui({
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            textStyle: "caption",
            color: tokens.color.text_muted,
          })}
        >
          {props.description}
        </span>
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
  if (route.path === "/tokens") return `${GROUPS.length} groups`;
  if (route.path === "/components") {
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
    href: "/components",
    value: "/components",
    label: "All",
    icon: icon("layout-dashboard"),
    description: "Every CSS primitive and .spin component",
    badge: () => {
      const counts = componentCounts();
      return counts === undefined ? undefined : `${counts.css} CSS · ${counts.spin} .spin`;
    },
  },
  {
    href: "/components?kind=css",
    value: "/components?kind=css",
    label: "CSS Primitives",
    icon: icon("box"),
    description: "Zero-JS HTML element styles and token reads",
    badge: () => {
      const counts = componentCounts();
      return counts === undefined ? undefined : `${counts.css}`;
    },
  },
  {
    href: "/components?kind=spin",
    value: "/components?kind=spin",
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
  { path: "/tokens/type/styles", label: "Styles" },
  { path: "/tokens/type/faces", label: "Faces" },
  { path: "/tokens/type/ramps", label: "Ramps" },
];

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
  const [el, setEl] = createSignal<HTMLElement>();
  const menuBinding = useSpinController(el, menu);
  const [openCrumb, setOpenCrumb] = createSignal<"area" | "section" | null>(null);
  createEffect(() => {
    void location.pathname;
    void location.search;
    menuBinding.commands.close();
    setOpenCrumb(null);
  });
  const cleanPath = (): string => {
    const base = studioBase(location.pathname);
    return base !== "" && location.pathname.startsWith(base)
      ? location.pathname.slice(base.length) || "/"
      : location.pathname;
  };
  const inTokens = (): boolean => {
    const path = cleanPath();
    return (
      path === "/tokens" ||
      path.startsWith("/tokens/") ||
      path === "/themes" ||
      path.startsWith("/themes/")
    );
  };
  const inComponents = (): boolean => {
    const path = cleanPath();
    return path === "/components" || path.startsWith("/components/");
  };
  const areaLabel = (): string => {
    const path = cleanPath();
    if (inTokens()) return "Tokens";
    if (inComponents()) return "Components";
    const found = ROUTES.find((route) => path === route.path || path === hostPath(route.path));
    return found?.label ?? MARK.label;
  };
  const tokenGroup = (): (typeof GROUPS)[number] | undefined => {
    const path = cleanPath().replace(/^\/themes(\/|$)/, "/tokens$1");
    if (path === "/tokens") return GROUPS[0];
    for (const entry of GROUPS) {
      const [group] = entry;
      if (path === group || path === hostPath(group)) return entry;
      if (group === "/tokens/type" && path.startsWith(`${group}/`)) return entry;
    }
    return undefined;
  };
  const typeLeaf = (): { readonly path: string; readonly label: string } | undefined => {
    const path = cleanPath().replace(/^\/themes(\/|$)/, "/tokens$1");
    if (path === "/tokens/type" || path === "/tokens/type/styles") return TYPE_TABS[0];
    if (path === "/tokens/type/faces") return TYPE_TABS[1];
    if (path === "/tokens/type/ramps") return TYPE_TABS[2];
    return undefined;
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
    if (!path.startsWith("/components/")) return undefined;
    const raw = path.slice("/components/".length).split("/")[0];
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
  onCleanup(() => {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    globalThis.removeEventListener("pointerdown", onDocPointer);
    globalThis.removeEventListener("keydown", onDocKey);
  });
  let crumbOpenTimer: ReturnType<typeof setTimeout> | undefined;
  let crumbCloseTimer: ReturnType<typeof setTimeout> | undefined;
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
    menuBinding.commands.close();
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
    clearTimeout(crumbCloseTimer);
    menuBinding.commands.close();
    setOpenCrumb(null);
  };
  return (
    <nav
      ref={(node) => {
        navEl = node;
      }}
      aria-label="Breadcrumb"
      class={ui({
        display: "inline-flex",
        minWidth: 0,
        maxWidth: "full",
        alignItems: "center",
        gap: tokens.spacing[1],
      })}
    >
      <A
        href={hostPath("/")}
        data-testid="studio-home"
        title="Overview"
        aria-label="Overview"
        class={cx(
          button({ tone: "bare" }),
          ui({
            display: "inline-flex",
            height: tokens.spacing[8],
            width: tokens.spacing[8],
            flexShrink: 0,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: tokens.radius.md,
            color: tokens.color.primary,
            transitionProperty: "colors",
            states: { hover: { backgroundColor: tokens.color.surface } },
          }),
        )}
        onClick={close}
      >
        <Web
          size={16}
          class={ui({
            height: tokens.spacing[4],
            width: tokens.spacing[4],
            flexShrink: 0,
            color: tokens.color.primary,
          })}
        />
      </A>

      <span
        class={ui({ userSelect: "none", color: tokens.color.text_muted, textStyle: "caption" })}
        aria-hidden="true"
      >
        /
      </span>

      <span
        class={ui({
          position: "relative",
          display: "inline-flex",
          minWidth: 0,
          flexShrink: 1,
          alignItems: "center",
        })}
        onPointerEnter={(event) => {
          if (event.pointerType === "touch") return;
          cancelClose();
          setOpenCrumb(null);
          if (openTimer !== undefined) return;
          openTimer = setTimeout(() => {
            openTimer = undefined;
            menuBinding.commands.open();
          }, HOVER_OPEN_MS);
        }}
        onPointerLeave={() => {
          cancelOpen();
          if (closeTimer !== undefined) return;
          closeTimer = setTimeout(() => {
            closeTimer = undefined;
            menuBinding.commands.close();
          }, HOVER_CLOSE_MS);
        }}
      >
        <studio-nav ref={setEl} class={ui({ minWidth: 0, maxWidth: "full" })}>
          <span
            slot="title"
            class={ui({
              display: "inline-flex",
              minWidth: 0,
              flex: 1,
              alignItems: "center",
              gap: tokens.spacing[1],
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              textAlign: "center",
              textStyle: "label",
            })}
          >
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
            <span
              class={ui({
                userSelect: "none",
                color: tokens.color.text_muted,
                textStyle: "caption",
              })}
              aria-hidden="true"
            >
              /
            </span>
            <span
              class={ui({
                position: "relative",
                display: "inline-flex",
                flexShrink: 0,
                alignItems: "center",
              })}
              onPointerEnter={(e) => enterCrumb("area", e)}
              onPointerLeave={() => leaveCrumb("area")}
            >
              <button
                type="button"
                data-testid="crumb-themes"
                class={cx(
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
                )}
                aria-expanded={openCrumb() === "area"}
                onClick={() => setOpenCrumb((c) => (c === "area" ? null : "area"))}
              >
                <span>{group()[1]}</span>
                <span
                  class={cx(
                    icon("chevron-down", { size: "sm" }),
                    ui({
                      display: "inline-block",
                      verticalAlign: em(-0.125),
                      fontSize: tokens.icon.sm,
                      color: tokens.color.text_muted,
                    }),
                  )}
                  aria-hidden="true"
                />
              </button>
              <Show when={openCrumb() === "area"}>
                <div
                  class={ui({
                    position: "absolute",
                    left: 0,
                    top: "full",
                    zIndex: tokens.z_index.dropdown,
                    paddingTop: tokens.spacing[1],
                  })}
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
            <span
              class={ui({
                userSelect: "none",
                color: tokens.color.text_muted,
                textStyle: "caption",
              })}
              aria-hidden="true"
            >
              /
            </span>
            <span
              class={ui({
                position: "relative",
                display: "inline-flex",
                flexShrink: 0,
                alignItems: "center",
              })}
              onPointerEnter={(e) => enterCrumb("section", e)}
              onPointerLeave={() => leaveCrumb("section")}
            >
              <button
                type="button"
                data-testid="crumb-type"
                class={cx(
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
                )}
                aria-expanded={openCrumb() === "section"}
                onClick={() => setOpenCrumb((c) => (c === "section" ? null : "section"))}
              >
                <span>{leaf().label}</span>
                <span
                  class={cx(
                    icon("chevron-down", { size: "sm" }),
                    ui({
                      display: "inline-block",
                      verticalAlign: em(-0.125),
                      fontSize: tokens.icon.sm,
                      color: tokens.color.text_muted,
                    }),
                  )}
                  aria-hidden="true"
                />
              </button>
              <Show when={openCrumb() === "section"}>
                <div
                  class={ui({
                    position: "absolute",
                    left: 0,
                    top: "full",
                    zIndex: tokens.z_index.dropdown,
                    paddingTop: tokens.spacing[1],
                  })}
                >
                  <div
                    class={ui({
                      display: "flex",
                      width: tokens.spacing[36],
                      flexDirection: "column",
                      gap: tokens.spacing[1],
                      borderRadius: tokens.radius.lg,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface_raised,
                      padding: tokens.spacing[2],
                      boxShadow: tokens.shadow.lg,
                    })}
                    role="menu"
                    aria-label="Type"
                  >
                    <For each={TYPE_TABS}>
                      {(tab) => (
                        <A
                          href={hostPath(tab.path)}
                          role="menuitem"
                          data-value={tab.path}
                          class={CARD_ROW}
                          onClick={close}
                        >
                          <span
                            class={ui({
                              minWidth: 0,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              textStyle: "label",
                            })}
                          >
                            {tab.label}
                          </span>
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
        <span
          class={ui({ userSelect: "none", color: tokens.color.text_muted, textStyle: "caption" })}
          aria-hidden="true"
        >
          /
        </span>
        <Show
          when={componentLeaf()}
          fallback={
            <span
              class={ui({
                position: "relative",
                display: "inline-flex",
                flexShrink: 0,
                alignItems: "center",
              })}
              onPointerEnter={(e) => enterCrumb("area", e)}
              onPointerLeave={() => leaveCrumb("area")}
            >
              <button
                type="button"
                data-testid="crumb-components"
                class={cx(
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
                )}
                aria-expanded={openCrumb() === "area"}
                onClick={() => setOpenCrumb((c) => (c === "area" ? null : "area"))}
              >
                <span>{componentKind()?.label ?? "All"}</span>
                <span
                  class={cx(
                    icon("chevron-down", { size: "sm" }),
                    ui({
                      display: "inline-block",
                      verticalAlign: em(-0.125),
                      fontSize: tokens.icon.sm,
                      color: tokens.color.text_muted,
                    }),
                  )}
                  aria-hidden="true"
                />
              </button>
              <Show when={openCrumb() === "area"}>
                <div
                  class={ui({
                    position: "absolute",
                    left: 0,
                    top: "full",
                    zIndex: tokens.z_index.dropdown,
                    paddingTop: tokens.spacing[1],
                  })}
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
          {(title) => (
            <span
              class={ui({
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                paddingInline: tokens.spacing[2],
                textStyle: "label",
                color: tokens.color.text_muted,
              })}
            >
              {title()}
            </span>
          )}
        </Show>
      </Show>
    </nav>
  );
}
