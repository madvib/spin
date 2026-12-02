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
const HOVER_OPEN_MS = 150;
const HOVER_CLOSE_MS = 100;

const CARD_GRID = "grid grid-cols-1 gap-2 sm:grid-cols-2";
const CARD_TILE =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-md border bg-surface text-primary";
const CARD_LINK =
  "bare flex min-w-0 items-start gap-2 rounded-lg border border-transparent bg-surface-raised p-2 text-left no-underline transition-colors hover:border-primary hover:bg-surface-sunken";
const CARD_ROW =
  "flex items-center gap-2 rounded-md px-2 py-1 text-muted no-underline transition-colors hover:bg-surface-sunken";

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
        <span class={`icon-sm ${props.icon}`} />
      </span>
      <span class="flex min-w-0 flex-1 flex-col gap-1">
        <span class="flex min-w-0 items-center gap-2">
          <span class="min-w-0 truncate type-label text-primary">{props.label}</span>
          <Show when={props.badge?.()}>
            {(badge) => (
              <span class="shrink-0 whitespace-nowrap rounded-full border bg-surface px-2 py-1 type-caption text-muted">
                {badge()}
              </span>
            )}
          </Show>
        </span>
        <span class="truncate type-caption text-muted">{props.description}</span>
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
    icon: "i-lucide-layout-dashboard",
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
    icon: "i-lucide-box",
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
    icon: "i-lucide-square-mouse-pointer",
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
      class="inline-flex min-w-0 max-w-full items-center gap-1"
    >
      <A
        href={hostPath("/")}
        data-testid="studio-home"
        title="Overview"
        aria-label="Overview"
        class="bare inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-primary transition-colors hover:bg-surface"
        onClick={close}
      >
        <Web size={16} class="h-4 w-4 shrink-0 text-primary" />
      </A>

      <span class="select-none text-muted type-caption" aria-hidden="true">
        /
      </span>

      <span
        class="relative inline-flex min-w-0 shrink items-center"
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
        <studio-nav ref={setEl} class="min-w-0 max-w-full">
          <span
            slot="title"
            class="inline-flex min-w-0 flex-1 items-center gap-1 truncate text-center type-label"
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
            <span class="select-none text-muted type-caption" aria-hidden="true">
              /
            </span>
            <span
              class="relative inline-flex shrink-0 items-center"
              onPointerEnter={(e) => enterCrumb("area", e)}
              onPointerLeave={() => leaveCrumb("area")}
            >
              <button
                type="button"
                data-testid="crumb-themes"
                class="bare inline-flex h-8 items-center gap-1 rounded-md px-2 type-label text-muted transition-colors hover:bg-surface"
                aria-expanded={openCrumb() === "area"}
                onClick={() => setOpenCrumb((c) => (c === "area" ? null : "area"))}
              >
                <span>{group()[1]}</span>
                <span
                  class="inline-block icon-sm i-lucide-chevron-down text-muted"
                  aria-hidden="true"
                />
              </button>
              <Show when={openCrumb() === "area"}>
                <div class="absolute left-0 top-full z-dropdown pt-1">
                  <div
                    class={`${CARD_GRID} rounded-lg border bg-surface-raised p-3 shadow-lg`}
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
            <span class="select-none text-muted type-caption" aria-hidden="true">
              /
            </span>
            <span
              class="relative inline-flex shrink-0 items-center"
              onPointerEnter={(e) => enterCrumb("section", e)}
              onPointerLeave={() => leaveCrumb("section")}
            >
              <button
                type="button"
                data-testid="crumb-type"
                class="bare inline-flex h-8 items-center gap-1 rounded-md px-2 type-label text-muted transition-colors hover:bg-surface"
                aria-expanded={openCrumb() === "section"}
                onClick={() => setOpenCrumb((c) => (c === "section" ? null : "section"))}
              >
                <span>{leaf().label}</span>
                <span
                  class="inline-block icon-sm i-lucide-chevron-down text-muted"
                  aria-hidden="true"
                />
              </button>
              <Show when={openCrumb() === "section"}>
                <div class="absolute left-0 top-full z-dropdown pt-1">
                  <div
                    class="flex w-36 flex-col gap-1 rounded-lg border bg-surface-raised p-2 shadow-lg"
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
                          <span class="min-w-0 truncate type-label">{tab.label}</span>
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
        <span class="select-none text-muted type-caption" aria-hidden="true">
          /
        </span>
        <Show
          when={componentLeaf()}
          fallback={
            <span
              class="relative inline-flex shrink-0 items-center"
              onPointerEnter={(e) => enterCrumb("area", e)}
              onPointerLeave={() => leaveCrumb("area")}
            >
              <button
                type="button"
                data-testid="crumb-components"
                class="bare inline-flex h-8 items-center gap-1 rounded-md px-2 type-label text-muted transition-colors hover:bg-surface"
                aria-expanded={openCrumb() === "area"}
                onClick={() => setOpenCrumb((c) => (c === "area" ? null : "area"))}
              >
                <span>{componentKind()?.label ?? "All"}</span>
                <span
                  class="inline-block icon-sm i-lucide-chevron-down text-muted"
                  aria-hidden="true"
                />
              </button>
              <Show when={openCrumb() === "area"}>
                <div class="absolute left-0 top-full z-dropdown pt-1">
                  <div
                    class={`${CARD_GRID} rounded-lg border bg-surface-raised p-3 shadow-lg`}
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
          {(title) => <span class="truncate px-2 type-label text-muted">{title()}</span>}
        </Show>
      </Show>
    </nav>
  );
}
