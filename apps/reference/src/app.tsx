import { icon } from "minimal-ui/icons";
import { createMemo, createSignal, For, onCleanup, Show } from "solid-js";
import { cx, neg, rem, ui, vh } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";
import { RECIPE_SECTIONS } from "@spinjs/spinnaret/organization";
import { createThemeState, Logo, Specimen, ThemePicker, type CatalogEntry, type ThemeState, Web } from "@spinjs/kit";
import { MontagePage } from "./montage.tsx";
import { CATALOG, componentRequirement } from "./catalog.ts";
import { MONTAGE_ROUTE } from "./routes.ts";
import { themeDocuments, THEMES } from "./themes.ts";
import { SECTION_COUNTS, UtilitiesLanding, UtilitiesPage } from "./utilities.tsx";

import type { Accessor } from "solid-js";
import { AppHeader, Rail } from "./app-chrome.tsx";
import { LandingPage, PrimitivePage } from "./app-pages.tsx";
import { useTheme } from "./app-theme.tsx";

import { COMPONENTS_ROUTE, UTILITIES_ROUTE, routeSection } from "./app-chrome.tsx";

export default function App() {
  const state = useTheme();
  const [query, setQuery] = createSignal("");
  const [route, setRoute] = createSignal(location.hash.slice(1) || COMPONENTS_ROUTE);
  const onHash = () => setRoute(location.hash.slice(1) || COMPONENTS_ROUTE);
  addEventListener("hashchange", onHash);
  onCleanup(() => removeEventListener("hashchange", onHash));

  const primitiveId = createMemo(() => {
    const parts = route().split("/");
    return parts[1] === "components" && (parts[2] ?? "") !== "" ? parts[2] : undefined;
  });
  const utilities = createMemo(() => route().startsWith(UTILITIES_ROUTE));
  const sectionId = createMemo(() => routeSection(route()));
  const montage = createMemo(() => route().startsWith(MONTAGE_ROUTE));
  const landing = createMemo(() => primitiveId() === undefined && !utilities() && !montage());

  return (
    <div class={ui({ display: "flex", minHeight: vh(100), backgroundColor: tokens.color.surface })}>
      {/* minWidth:0 on the flex wrapper (not only main) lets the column shrink below content. */}
      <div
        class={ui({
          display: "flex",
          flexDirection: { base: "column", sm: "row" },
          minWidth: 0,
          flex: 1,
          alignItems: { base: "stretch", sm: "start" },
        })}
      >
        <Rail route={route} query={query} setQuery={setQuery} state={state} />
        <main
          class={ui({
            minWidth: 0,
            flex: 1,
            padding: { base: tokens.spacing[4], sm: tokens.spacing[8] },
            paddingBottom: tokens.spacing[16],
          })}
        >
          <Show when={primitiveId()} keyed>
            {(id) => <PrimitivePage id={id} />}
          </Show>
          <Show when={landing()}>
            <LandingPage />
          </Show>
          <Show when={utilities()}>
            <Show when={sectionId() !== ""} fallback={<UtilitiesLanding />}>
              <UtilitiesPage group={sectionId()} />
            </Show>
          </Show>
          <Show when={montage()}>
            <MontagePage />
          </Show>
        </main>
      </div>
    </div>
  );
}
