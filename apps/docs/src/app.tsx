// Filesystem router: `_layout.tsx` wraps its directory subtree.
import { icon } from "minimal-ui/icons";
import { A, Navigate, Router, useLocation, useNavigate } from "@solidjs/router";
import type { RouteDefinition, RouteSectionProps } from "@solidjs/router";
import type { JSX } from "solid-js";
import { createEffect, createSignal, For, lazy, onCleanup, Show } from "solid-js";
import { BrandFavicon, Logo, mode, theme, ThemePicker } from "@spinjs/kit";
import {
  aliasTarget,
  demoPalettes,
  designLanguages,
  isDesignLanguage,
  parseTokens,
  resolveTheme,
  themeModes,
  validateTheme,
  valuesInMode,
} from "@spinjs/theme";
import { ComponentsRail, type ComponentKindFilter } from "./layouts/components-layout.tsx";
import { DocsRail } from "./layouts/docs-layout.tsx";
import { CATALOG } from "./shell/catalog.ts";
import { docsPageContext, LEGACY_DOCS_REDIRECTS, pageTitle, TOP_SECTIONS } from "./shell/nav.ts";
import { SearchDialog } from "./shell/search.tsx";
import "@spinjs/spin/mode-picker/examples/basic.spin";
import "@spinjs/spin/theme-picker/examples/basic.spin";
import { cx, dvh, em, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { badge, button, field } from "minimal-ui/primitives";

function segmentToRoute(segment: string): string {
  if (segment.startsWith("[...")) return "*";
  if (segment.startsWith("[")) return ":" + segment.slice(1, -1);
  return segment;
}

const pages = import.meta.glob<{ default: (props: RouteSectionProps) => JSX.Element }>(
  "./pages/**/*.tsx",
);

function buildRoutes(): RouteDefinition[] {
  const redirect =
    (to: string): (() => JSX.Element) =>
    () => <Navigate href={to} />;

  const layouts = new Map<
    string,
    { component: ReturnType<typeof lazy>; children: RouteDefinition[] }
  >();

  for (const [file, load] of Object.entries(pages)) {
    const rel = file.slice("./pages/".length, -".tsx".length);
    const segments = rel.split("/");
    const base = segments[segments.length - 1] ?? "";
    if (base === "_layout") {
      const dir = "/" + segments.slice(0, -1).join("/");
      layouts.set(dir, { component: lazy(load), children: [] });
    }
  }

  const layoutDirs = [...layouts.keys()].sort((a, b) => b.length - a.length);
  const flat: RouteDefinition[] = [];

  for (const [file, load] of Object.entries(pages)) {
    const rel = file.slice("./pages/".length, -".tsx".length);
    const segments = rel.split("/");
    const base = segments[segments.length - 1] ?? "";
    if (base.startsWith("_")) continue;

    const fullSegments = segments.filter((s) => s !== "index").map(segmentToRoute);
    const fullPath = fullSegments.join("/") === "*" ? "*" : "/" + fullSegments.join("/");

    const matchedDir = layoutDirs.find((dir) => fullPath === dir || fullPath.startsWith(`${dir}/`));

    if (matchedDir !== undefined) {
      const entry = layouts.get(matchedDir)!;
      const childRel = fullPath === matchedDir ? "" : fullPath.slice(matchedDir.length + 1);
      entry.children.push({
        path: childRel,
        component: lazy(load),
      });
    } else {
      flat.push({
        path: fullPath,
        component: lazy(load),
      });
    }
  }

  // Nested `/docs/*` redirects not in LEGACY_DOCS_REDIRECTS; the rest
  // (including "" for `/docs` itself) derive from that single source below.
  const docsChildRedirects: Readonly<Record<string, string>> = {
    primitives: "/docs/primitives/overview",
    "themes/overview": "/docs/theme/overview",
    "themes/palettes": "/docs/theme/palettes",
    "themes/modes": "/docs/theme/modes",
    "themes/fonts": "/docs/theme/fonts",
    "themes/facets": "/docs/theme/facets",
    "themes/density": "/docs/theme/density",
    "themes/customization": "/docs/theme/customization",
    "themes/validation": "/docs/theme/validation",
    "themes/reference": "/docs/theme/reference",
    styling: "/docs/primitives/overview",
    "styling/elements": "/docs/primitives/overview",
    "styling/prose": "/docs/theme/long-form",
    "styling/tailwind": "/docs/utilities/overview",
    "styling/space": "/docs/utilities/layout",
    "styling/color": "/docs/utilities/surfaces",
    "styling/animation": "/docs/utilities/motion",
    "styling/utilities": "/docs/utilities/patterns",
    "styling/catalog": "/docs/utilities/catalog",
    "utilities/shortcuts": "/docs/utilities/patterns",
    "authoring/components": "/docs/components/overview",
    "authoring/machines": "/docs/components/machines",
  };

  for (const [dir, entry] of layouts) {
    if (dir === "/docs") {
      const childRedirects: Record<string, string> = { ...docsChildRedirects };
      for (const [from, to] of Object.entries(LEGACY_DOCS_REDIRECTS)) {
        if (from === "/docs") childRedirects[""] = to;
        else if (from.startsWith("/docs/")) childRedirects[from.slice("/docs/".length)] = to;
      }
      entry.children.push(
        ...Object.entries(childRedirects).map(([path, to]) => ({
          path,
          component: redirect(to),
        })),
      );
    }
    flat.push({
      path: dir,
      component: entry.component,
      children: entry.children,
    });
  }

  for (const [from, to] of Object.entries(LEGACY_DOCS_REDIRECTS)) {
    if (from === "/docs" || from.startsWith("/docs/")) continue;
    flat.push({ path: from, component: redirect(to) });
  }

  return flat;
}

const ROUTES: RouteDefinition[] = buildRoutes();

/** `index.html` carries the home page's title; keep it before a route replaces it. */
const HOME_TITLE = typeof document === "undefined" ? "Spin" : document.title;

function routeTitle(pathname: string): string {
  const path = pathname.replace(/\/+$/, "");
  if (!path) return HOME_TITLE;
  const prefix = "/components/";
  if (path.startsWith(prefix)) {
    const id = path.slice(prefix.length);
    return pageTitle(CATALOG.docsEntryFor(CATALOG.docsAliasFor(id) ?? id)?.title ?? "Not Found");
  }
  const page = docsPageContext(path).current ?? TOP_SECTIONS.find(({ href }) => href === path);
  return pageTitle(page?.title ?? "Not Found");
}

function activePrimary(): string {
  const name = theme();
  const doc = isDesignLanguage(name) ? designLanguages[name] : designLanguages.minimal;
  const value = resolveTheme(doc, "light").values["color.primary"];
  return typeof value === "string" ? value : "";
}

function WorkWithMeLink(): JSX.Element {
  return (
    <a
      href="https://micahcotton.com"
      target="_blank"
      rel="noreferrer"
      class={cx(
        button({ tone: "subtle", size: "sm" }),
        ui({
          height: tokens.height.control_sm,
          paddingInline: tokens.spacing[2],
          whiteSpace: "nowrap",
          textDecorationLine: "none",
          color: tokens.color.text_muted,
          transitionProperty: "colors",
          states: { hover: { color: tokens.color.primary } },
        }),
      )}
    >
      Work with me
    </a>
  );
}

function GitHubLink(props: { title?: string }): JSX.Element {
  return (
    <a
      href="https://github.com/madvib/spin"
      target="_blank"
      rel="noreferrer"
      role="button"
      aria-label="Spin on GitHub"
      title={props.title}
      class={cx(
        button({ tone: "subtle", size: "sm" }),
        ui({
          height: tokens.height.control_sm,
          width: tokens.height.control_sm,
          padding: 0,
        }),
      )}
    >
      <svg
        viewBox="0 0 24 24"
        class={ui({ width: tokens.spacing[4], height: tokens.spacing[4], flexShrink: 0 })}
        width="16"
        height="16"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
      </svg>
    </a>
  );
}

function SectionLink(props: {
  section: (typeof TOP_SECTIONS)[number];
  onClick?: () => void;
}): JSX.Element {
  const location = useLocation();
  const active = () =>
    props.section.active.some(
      (prefix) => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`),
    );
  return (
    <A
      href={props.section.href}
      onClick={props.onClick}
      class={cx(
        ui({
          display: "block",
          borderRadius: tokens.radius.sm,
          paddingInline: tokens.spacing[3],
          paddingBlock: tokens.spacing[1],
          textStyle: "label",
          textDecorationLine: "none",
          transitionProperty: "colors",
          transitionDuration: tokens.motion.duration.fast,
        }),
        active()
          ? ui({
              backgroundColor: tokens.color.surface_raised,
              color: tokens.color.primary,
            })
          : ui({ color: tokens.color.text_muted }),
      )}
    >
      {props.section.title}
    </A>
  );
}

function TopNav(props: {
  onOpenSearch: () => void;
  mobileNavOpen: boolean;
  onToggleMobileNav: () => void;
}): JSX.Element {
  const location = useLocation();
  const isHome = () => location.pathname === "/" && !props.mobileNavOpen;
  return (
    <header
      class={cx(
        ui({
          flexShrink: 0,
          zIndex: tokens.z_index.dropdown,
          display: "flex",
          height: rem(3.5),
          alignItems: "center",
          justifyContent: "between",
          gap: { base: tokens.spacing[2], md: tokens.spacing[4] },
          borderBottomWidth: tokens.border.width,
          borderStyle: "solid",
          paddingInline: { base: tokens.spacing[4], md: tokens.spacing[6] },
        }),
        isHome()
          ? ui({ borderColor: "transparent", backgroundColor: "transparent" })
          : ui({
              borderColor: tokens.color.neutral[300],
              backgroundColor: tokens.color.surface,
            }),
      )}
    >
      <div
        class={ui({ display: "flex", minWidth: 0, alignItems: "center", gap: tokens.spacing[4] })}
      >
        <div
          class={ui({
            display: "flex",
            flexShrink: 0,
            alignItems: "center",
            gap: tokens.spacing[2],
          })}
        >
          <A
            href="/"
            end
            class={ui({ flexShrink: 0, color: tokens.color.text, textDecorationLine: "none" })}
            aria-label="spin home"
          >
            <Logo size="md" />
          </A>
          <span
            class={ui({
              textStyle: "caption-emphasized",
              color: tokens.color.accent,
              flexShrink: 0,
            })}
          >
            alpha
          </span>
        </div>
        <nav
          class={ui({
            display: { base: "none", md: "flex" },
            alignItems: "center",
            gap: tokens.spacing[1],
          })}
          aria-label="sections"
        >
          <For each={TOP_SECTIONS}>
            {(section) => <SectionLink section={section} />}
          </For>
        </nav>
      </div>
      <div
        class={ui({
          display: { base: "none", md: "flex" },
          flexShrink: 0,
          alignItems: "center",
          gap: tokens.spacing[2],
        })}
      >
        <button
          type="button"
          onClick={props.onOpenSearch}
          aria-label="Search documentation"
          class={cx(
            button({ tone: "subtle", size: "sm" }),
            ui({
              height: tokens.height.control_sm,
              paddingBlock: 0,
              whiteSpace: "nowrap",
              gap: tokens.spacing[3],
              color: tokens.color.text_muted,
              transitionProperty: "colors",
            }),
          )}
        >
          <span
            class={cx(
              icon("search", { size: "sm" }),
              ui({
                display: "inline-block",
                verticalAlign: em(-0.125),
                fontSize: tokens.icon.sm,
                flexShrink: 0,
              }),
            )}
            aria-hidden="true"
          />
          <span>Search</span>
          <kbd>⌘K</kbd>
        </button>
        <ThemePicker />
        <WorkWithMeLink />
        <GitHubLink title="View source on GitHub" />
      </div>
      <button
        type="button"
        onClick={props.onToggleMobileNav}
        aria-expanded={props.mobileNavOpen}
        aria-label="Toggle navigation menu"
        class={cx(
          button({ tone: "subtle", size: "sm" }),
          ui({
            display: { base: "inline-flex", md: "none" },
            height: tokens.height.control_sm,
            width: tokens.height.control_sm,
            padding: 0,
          }),
        )}
      >
        <span
          class={props.mobileNavOpen ? icon("close") : icon("menu")}
          aria-hidden="true"
        />
      </button>
    </header>
  );
}

function tokenValue(tree: unknown, mode: string, path: string): string | undefined {
  const effective = valuesInMode(tree as never, mode);
  const seen = new Set<string>();
  let cursor = path;
  for (;;) {
    if (seen.has(cursor)) return undefined;
    seen.add(cursor);
    const raw = effective.get(cursor);
    if (raw === undefined) return undefined;
    const value =
      typeof raw === "string" || typeof raw === "number" ? String(raw) : JSON.stringify(raw);
    const target = aliasTarget(value);
    if (target === null) return value;
    cursor = target;
  }
}

function Layout(props: RouteSectionProps): JSX.Element {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = createSignal(false);
  const [mobileNavOpen, setMobileNavOpen] = createSignal(false);
  const [mobileCompQuery, setMobileCompQuery] = createSignal("");
  const [mobileCompKind, setMobileCompKind] = createSignal<ComponentKindFilter>("all");
  const inStudio = () => location.pathname.replace(/\/$/, "") === "/studio";

  createEffect(() => {
    void location.pathname;
    setMobileNavOpen(false);
  });

  createEffect(() => {
    document.title = routeTitle(location.pathname);
  });

  createEffect(() => {
    if (inStudio()) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (event.key === "Escape" && mobileNavOpen()) {
        setMobileNavOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    onCleanup(() => window.removeEventListener("keydown", onKeyDown));
  });

  createEffect(() => {
    let style = document.getElementById("docs-theme-swatches");
    if (style === null) {
      style = document.createElement("style");
      style.id = "docs-theme-swatches";
      document.head.appendChild(style);
    }
    const activeMode = mode() === "dark" ? "dark" : "light";
    const rules: string[] = [];
    const declFor =
      (tree: unknown, swatchMode: string) =>
      (path: string, prop: string): string => {
        const value = tokenValue(tree, swatchMode, path);
        return value === undefined ? "" : `${prop}: ${value};`;
      };
    const swatchModeFor = (doc: never): string => {
      const modes = themeModes(doc);
      return modes.includes(activeMode) ? activeMode : (modes[0] ?? "light");
    };
    for (const [name, doc] of Object.entries(designLanguages)) {
      const { tree } = validateTheme(JSON.stringify(doc));
      if (tree === undefined) continue;
      const decl = declFor(tree, swatchModeFor(doc as never));
      rules.push(
        `[data-swatch-theme="${name}"] { ${decl("color.surface", "--color-surface")} ${decl("color.primary", "--color-primary")} ${decl("color.accent", "--color-accent")} ${decl("color.on-primary", "--color-on-primary")} ${decl("color.text", "--color-text")} ${decl("color.border", "--color-border")} }`,
      );
    }
    for (const [name, doc] of Object.entries(demoPalettes)) {
      const parsed = parseTokens(doc);
      if (!parsed.ok) continue;
      const decl = declFor(parsed.tree, swatchModeFor(doc as never));
      rules.push(
        `[data-swatch-palette="${name}"] { ${decl("color.surface", "--color-surface")} ${decl("color.primary", "--color-primary")} ${decl("color.accent", "--color-accent")} }`,
      );
    }
    style.textContent = rules.join("\n");
  });

  const onNavigate = (href: string) => {
    setSearchOpen(false);
    setMobileNavOpen(false);
    navigate(href);
  };

  return (
    <div
      class={ui({
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        height: dvh(100),
        backgroundColor: tokens.color.surface,
      })}
    >
      <BrandFavicon getPrimary={activePrimary} />
      <Show when={!inStudio()}>
        <SearchDialog
          open={searchOpen()}
          onClose={() => setSearchOpen(false)}
          onNavigate={onNavigate}
        />
        <TopNav
          onOpenSearch={() => setSearchOpen(true)}
          mobileNavOpen={mobileNavOpen()}
          onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
        />
      </Show>
      <div class={ui({ position: "relative", minHeight: 0, flex: 1 })}>
        <Show when={mobileNavOpen()}>
          <nav
            aria-label="Mobile navigation"
            class={ui({
              position: "absolute",
              inset: 0,
              zIndex: tokens.z_index.modal,
              display: { base: "flex", md: "none" },
              flexDirection: "column",
              gap: tokens.spacing[4],
              overflowY: "auto",
              scrollbarWidth: "none",
              backgroundColor: tokens.color.surface,
              paddingInline: tokens.spacing[4],
              paddingBlock: tokens.spacing[4],
            })}
          >
            <div
              class={ui({
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "between",
                gap: tokens.spacing[2],
                borderBottomWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.neutral[300],
                paddingBottom: tokens.spacing[3],
              })}
            >
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setSearchOpen(true);
                }}
                class={cx(
                  button({ tone: "subtle", size: "sm" }),
                  ui({
                    height: tokens.height.control_sm,
                    paddingBlock: 0,
                    flex: 1,
                    gap: tokens.spacing[2],
                    color: tokens.color.text_muted,
                    transitionProperty: "colors",
                  }),
                )}
              >
                <span
                  class={cx(
                    icon("search", { size: "sm" }),
                    ui({
                      display: "inline-block",
                      verticalAlign: em(-0.125),
                      fontSize: tokens.icon.sm,
                    }),
                  )}
                  aria-hidden="true"
                />
                <span>Search...</span>
              </button>
              <ThemePicker id="docs-mobile-appearance" />
              <WorkWithMeLink />
              <GitHubLink />
            </div>
            <div
              class={ui({
                display: "flex",
                flexWrap: "wrap",
                gap: tokens.spacing[1],
                borderBottomWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.neutral[300],
                paddingBottom: tokens.spacing[3],
              })}
            >
              <For each={TOP_SECTIONS}>
                {(section) => (
                  <SectionLink section={section} onClick={() => setMobileNavOpen(false)} />
                )}
              </For>
            </div>
            <Show
              when={location.pathname.startsWith("/components")}
              fallback={<DocsRail onSelect={() => setMobileNavOpen(false)} />}
            >
              <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] })}>
                <input
                  type="search"
                  placeholder="Filter components..."
                  value={mobileCompQuery()}
                  onInput={(event) => setMobileCompQuery(event.currentTarget.value)}
                  aria-label="filter components"
                  class={cx(field({ size: "sm" }), ui({ width: "full" }))}
                />
                <ComponentsRail
                  filter={mobileCompQuery()}
                  kind={mobileCompKind()}
                  onKind={setMobileCompKind}
                  onSelect={() => setMobileNavOpen(false)}
                />
              </div>
            </Show>
          </nav>
        </Show>

        <div class={ui({ height: "full", overflowY: "auto" })}>{props.children}</div>
      </div>
    </div>
  );
}

export function App(): JSX.Element {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "") || "/";
  return (
    <Router root={Layout} base={base}>
      {ROUTES}
    </Router>
  );
}
