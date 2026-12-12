/**
 * The reference's visual check: the harness config, and nothing else.
 *
  * The reference lends the harness the app facts — its routes from the
  * primitive registry, the shipped languages, the nav chrome to hover, the
 * geometry claims, the page conventions it boots with. Everything mechanical
 * lives in `internal/check`:
 *
 *   bun run visual                                     # the whole matrix
 *   bun run visual -- --route components/button        # one route
 *   bun run visual -- --write-baseline                 # refresh the baseline
 */

import { readdir, readFile } from "node:fs/promises";
import { readdirSync, type Dirent } from "node:fs";
import { join } from "node:path";
import {
  type CheckConfig,
  type Route,
  runCheck,
} from "@spin/check";
import { RECIPE_SECTIONS } from "@spinjs/spinnaret/organization";
import {
  designLanguages,
  themeModes,
} from "@spinjs/theme";
import { MACHINES, UNIFIED_COMPONENT_GROUPS } from "@spinjs/components";
import { primitiveContracts } from "@spinjs/primitives/contracts";
import { componentExamples } from "@spinjs/primitives/fixtures";
// The builder file directly: the kit index pulls in .tsx controls (and
// their `spin/icons` virtual) that a bun runner cannot resolve, while
// the catalog module itself is data-only and runs anywhere.
import { buildShippedCatalog } from "../../../internal/kit/src/catalog.ts";
import { APP_ROUTES } from "../src/routes.ts";
import { geometryAudit, geometryClaimsFor } from "./geometry.ts";
import { pageState, renderReady, seedTheme } from "./pages.ts";
const BASE = new URL(".", import.meta.url).pathname;

/**
 * Routes come from the shipped catalog rather than from a list kept beside
 * the check: a primitive fixture or a machine example added to its
 * registry is a route the next run checks, and one removed stops being
 * checked. The catalog is built here from filesystem stems — the same
 * `examples/` listing the gallery's glob walks — because importing the
 * gallery (and its vite-only `?raw` glob) is not something a bun runner
 * can do. Metadata (stems) is split from browser source (the `.spin`
 * text) at exactly this seam; the builder joins both the same way.
 *
 * The join refuses loudly: a machine directory with no registry row, a
 * registry row with no examples, or a fixture no group files throws at
 * config build instead of silently leaving the inventory — so the check
 * can never report coverage over a page it cannot route to.
 */
function shippedStems(): Map<string, readonly { stem: string }[]> {
  const dir = new URL(
    "../../../packages/components/src/",
    import.meta.url,
  ).pathname;
  const out = new Map<string, { stem: string }[]>();
  let entries: Dirent[] = [];
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.includes(".")) continue;
    let files: string[] = [];
    try {
      files = readdirSync(join(dir, entry.name, "examples"));
    } catch {
      continue;
    }
    const stems = files
      .filter((file) => file.endsWith(".spin"))
      .map((file) => file.slice(0, -".spin".length))
      .sort();
    if (stems.length > 0) out.set(entry.name, stems.map((stem) => ({ stem })));
  }
  return out;
}

const CATALOG = buildShippedCatalog({
  fixtures: componentExamples,
  contracts: primitiveContracts,
  machines: MACHINES,
  machineExamples: shippedStems(),
  unifiedGroups: UNIFIED_COMPONENT_GROUPS,
});

function routes(): readonly Route[] {
  return [
    // The app's own routes — the section indexes and the montage — so a page
    // the app publishes is a page the check measures.
    ...APP_ROUTES.map((route) => ({
      hash: route.hash,
      expectHeading: route.expectHeading,
    })),
    ...CATALOG.entries.map((entry) => ({
      hash: entry.referenceHash,
      expectHeading: entry.title,
    })),
    ...RECIPE_SECTIONS.map((section) => ({
      hash: `/utilities/${section.id}`,
      expectHeading: section.title,
    })),
  ];
}

const THEMES: Record<string, Parameters<typeof themeModes>[0]> = designLanguages;

/**
 * The project's own themes: the files in `spin/`, read from disk.
 *
 * The build serves the same set — the plugin layers `extends` under
 * `spin/*.json` from the same directory — so the matrix has to carry
 * the same themes the app renders, or a theme the app can show is a
 * theme nobody checked. A file that does not parse is skipped rather
 * than thrown on: a half-written theme in an editor must not cost the
 * run the rest of the matrix.
 */
async function projectThemes(): Promise<
  Record<string, Parameters<typeof themeModes>[0]>
> {
  const out: Record<string, Parameters<typeof themeModes>[0]> = {};
  // The project's themes directory is beside this one, not inside it: the
  // harness lives in `visual/`, the project lives in the app's root.
  const directory = `${BASE}../spin`;
  try {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
      try {
        const parsed = JSON.parse(
          await readFile(`${directory}/${entry.name}`, "utf8"),
        ) as Record<string, unknown>;
        if (!("color" in parsed || "$type" in parsed || "name" in parsed)) continue;
        out[entry.name.replace(/\.json$/, "")] =
          parsed as Parameters<typeof themeModes>[0];
      } catch {
        // Skipped: see above.
      }
    }
  } catch {
    // No project directory: the app serves the languages alone.
  }
  return out;
}

  /** Every theme the app renders: the languages, and the project's own. */
  const SERVED: Record<string, Parameters<typeof themeModes>[0]> = {
  ...THEMES,
  ...(await projectThemes()),
};

/**
 * The reference's check configuration.
 *
 * It is exported so the diagnostics' CLI can check this app: the checks
 * need the app's own facts, and the app is the only one that has them.
 */
export const config: CheckConfig = {
  baseDir: BASE,
  defaultUrl: "http://localhost:5173",
  routes,
  themes: Object.keys(SERVED),
  modesFor: (theme) => {
    // The modes the theme serves are the renderings it has: a light face and
    // a dark one, or the one it has. A theme that declares none is measured
    // in its base, which is the only rendering it has.
    const served = themeModes(SERVED[theme]!).filter((mode) =>
      mode === "light" || mode === "dark"
    );
    return served.length > 0 ? served : ["base"];
  },
  hoverSelector: "nav button, nav a",
  // The specimen, not the chrome: the rail is the app's navigation, and its
  // rows are the app's business. The state-contrast pass drives the controls
  // the specimens are made of.
  stateScope: "main",
  outDir: `${BASE}out`,
  baseline: `${BASE}baseline.json`,
  errorText: ["No such section", "Not found"],
  page: {
    renderReady,
    pageState,
    seedTheme,
    geometryClaimsFor,
    geometryAudit,
  },
};

if (import.meta.main) {
  runCheck(config, process.argv.slice(2))
    .then((code) => process.exit(code))
    .catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exit(2);
    });
}
