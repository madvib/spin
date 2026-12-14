/** Studio shell: chrome under its own theme; only the preview follows the picker. */

import { MetaProvider, Title } from "@solidjs/meta";
import { Route, Router, useLocation } from "@solidjs/router";
import { studioBase } from "./lib/mount.ts";
import ColorsPage from "./routes/colors.tsx";
import TypePage from "./routes/type.tsx";
import TypeFacesPage from "./routes/themes/type-faces.tsx";
import TypeStylesPage from "./routes/themes/type-styles.tsx";
import TypeRampsPage from "./routes/themes/type-ramps.tsx";
import IconsPage from "./routes/icons.tsx";
import MotionPage from "./routes/motion.tsx";
import SpacingPage from "./routes/spacing.tsx";
import StylePage from "./routes/style.tsx";
import ThemesLayout from "./routes/themes.tsx";
import ComponentsLayout from "./routes/components.tsx";
import ComponentsIndex from "./routes/components/index.tsx";
import ComponentPage from "./routes/components/[name].tsx";
import OverviewPage from "./routes/index.tsx";
import BrandPage from "./routes/brand.tsx";
import InitPage from "./routes/init.tsx";
import PreferencesPage from "./routes/preferences.tsx";
import FindingsPage from "./routes/findings.tsx";
import InboxPage from "./routes/inbox.tsx";
import { createEffect, createSignal, For, onCleanup, onMount, Suspense, type Component } from "solid-js";
import { toast } from "@spinjs/runtime/toast";
import "../spin/styles.css";
import PreviewStyles from "./components/PreviewStyles.tsx";
import StudioError from "./components/StudioError.tsx";
import TopBar from "./components/TopBar.tsx";
import { REDIRECTS, type RoutePath, ROUTES } from "./lib/routes.ts";

import { activeMode, activeName, lastNotice, lastRefusal } from "./lib/store.ts";
import { installShortcuts } from "./lib/shortcuts.ts";
import { ui, vh } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";

const STUDIO_THEME = "studio";

/** Page per route path; exhaustive via `satisfies Record<RoutePath, …>`. */
const PAGES = {
  "/": OverviewPage,
  "/brand": BrandPage,
  "/init": InitPage,
  "/preferences": PreferencesPage,
  "/tokens": ThemesLayout,
  "/components": ComponentsLayout,
  "/diagnostics": FindingsPage,
  "/inbox": InboxPage,
} satisfies Record<RoutePath, Component>;

type RouteEntry = (typeof ROUTES)[number];

/** Child paths as types: each route's `path` joined with each of its children. */
type ChildPath = RouteEntry extends {
  children: readonly (infer Child)[];
}
  ? `${RouteEntry["path"]}${Child & string}`
  : never;

/** The page each child pattern renders, keyed by the path it becomes. */
const CHILDREN = {
  "/components": ComponentsIndex,
  "/components/:name": ComponentPage,
  "/tokens": ColorsPage,
  "/tokens/colors": ColorsPage,
  "/tokens/type": TypePage,
  "/tokens/type/faces": TypeFacesPage,
  "/tokens/type/styles": TypeStylesPage,
  "/tokens/type/ramps": TypeRampsPage,
  "/tokens/icons": IconsPage,
  "/tokens/motion": MotionPage,
  "/tokens/spacing": SpacingPage,
  "/tokens/style": StylePage,
} satisfies Record<ChildPath, Component>;

/** Child page by composite path; the cast is covered by `CHILDREN`'s exhaustive keys. */
function childPage(path: string, child: string): Component {
  return CHILDREN[`${path}${child}` as ChildPath];
}
function Redirect(props: { to: string }) {
  const location = useLocation();
  onMount(() => {
    const base = studioBase(window.location.pathname);
    window.location.replace(`${base}${props.to}${location.search}${location.hash}`);
  });
  return null;
}

/** Standing refusal/notice signals as toasts; resolution dismisses them. */
function ToastTray() {
  const [trayEl, setTrayEl] = createSignal<HTMLElementTagNameMap["studio-toast-tray"]>();
  const live = new Set<string>();
  createEffect(() => {
    const el = trayEl();
    if (el === undefined) {
      live.clear();
      return;
    }
    const tray = el;
    const refusal = lastRefusal();
    const notice = lastNotice();
    const want = new Map<string, { title: string; description: string }>();
    if (refusal !== undefined) {
      want.set("refusal", { title: "Not applied", description: refusal });
    }
    if (notice !== undefined) {
      want.set("notice", { title: "Studio", description: notice });
    }
    for (const [id, toast] of want) {
      if (live.has(id)) continue;
      live.add(id);
      tray.create({
        id,
        title: toast.title,
        description: toast.description,
        type: id === "refusal" ? "error" : "info",
        duration: 0,
      });
    }
    for (const id of [...live]) {
      if (want.has(id)) continue;
      live.delete(id);
      tray.dismiss(id);
    }
  });
  return (
    <studio-toast-tray
      ref={(el) => setTrayEl(el)}
    />
  );
}

const FLEX_COLUMN = ui({ display: "flex", minHeight: 0, minWidth: 0, flex: 1, flexDirection: "column" });

export default function App() {
  onMount(() => onCleanup(installShortcuts()));

  return (
    <Router
      base={studioBase(location.pathname)}
      root={(props) => (
        <MetaProvider>
          <Title>spin theme studio</Title>
          <div
            data-theme={STUDIO_THEME}
            data-mode={activeMode()}
            class={ui({
              display: "flex",
              height: vh(100),
              minHeight: 0,
              flexDirection: "column",
              overflow: "hidden",
              backgroundColor: tokens.color.surface,
            })}
          >
            <StudioError>
              <div class={FLEX_COLUMN}>
                <TopBar />
                <main class={FLEX_COLUMN}>
                  <ToastTray />
                  <div
                    data-theme={activeName()}
                    data-mode={activeMode()}
                    data-spin-preview=""
                    class={ui({
                      minHeight: 0,
                      minWidth: 0,
                      flex: 1,
                      display: "flex",
                      flexDirection: "column",
                      overflowY: "auto",
                      backgroundColor: tokens.color.surface,
                    })}
                  >
                    <PreviewStyles />
                    <Suspense>{props.children}</Suspense>
                  </div>
                </main>
              </div>
            </StudioError>
          </div>
        </MetaProvider>
      )}
    >
      <For each={ROUTES}>
        {(route) => (
          <Route path={route.path} component={PAGES[route.path]}>
            {("children" in route ? route.children : []).map((child) => (
              <Route path={child} component={childPage(route.path, child)} />
            ))}
          </Route>
        )}
      </For>
      <For each={Object.entries(REDIRECTS)}>
        {([from, to]) => <Route path={from} component={() => <Redirect to={to} />} />}
      </For>
    </Router>
  );
}
