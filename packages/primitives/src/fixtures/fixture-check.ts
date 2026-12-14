import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { compileProject } from "@spinjs/spinnaret";
import { installNativeOxcParser } from "@spinjs/spinnaret/node-parser";

installNativeOxcParser();
import { minimalLanguage } from "@spinjs/theme";
import type { FixtureExample } from "./example.ts";

const here = dirname(fileURLToPath(import.meta.url));

const ICON_NAMES = new Set([
  "activity",
  "arrow-right",
  "bell",
  "check",
  "chevron-down",
  "close",
  "download",
  "edit",
  "compass",
  "info",
  "list",
  "loader-circle",
  "lock",
  "plus",
  "rocket",
  "search",
  "settings",
  "code",
  "warning",
]);

const ICON_SIZES = new Set(["sm", "md", "lg"]);

/**
 * Fixtures are dogfood: every call in the source scans and emits, and every
 * class in the evaluated rows lands in the compiled stylesheet. A fixture
 * demonstrating what the package cannot do fails here, not in a docs page.
 */
/** Escape a runtime class name into its emitted selector form. */
function escapeSelector(cls: string): string {
  return cls.replace(/([!"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, "\\$1");
}

export function assertFixtureEmits(rows: readonly FixtureExample[], filename: string): void {
  const source = readFileSync(join(here, filename), "utf8");
  const out = compileProject(
    { [filename]: source },
    { minimal: minimalLanguage as never },
    "migration",
    {
      icons: {
        names: ICON_NAMES,
        defaultStyle: "outline",
        closestName: () => null,
        stylesFor: (name) => (ICON_NAMES.has(name) ? ["outline"] : null),
        glyphFor: () => ({ svg: "<path/>", viewBox: "0 0 24 24" }),
        sizeExists: (size) => ICON_SIZES.has(size),
        sizes: [...ICON_SIZES],
      },
    },
  );
  assert.deepStrictEqual(out.diagnostics, []);
  assert.equal(out.fail, false);
  for (const row of rows) {
    assert.ok(!row.html.includes("${"), `${filename} row "${row.name}" has an unevaluated template`);
    const classes = [...row.html.matchAll(/class="([^"]*)"/g)]
      .flatMap((m) => (m[1] as string).split(/\s+/).filter(Boolean))
      .filter((cls) => cls !== "group");
    assert.ok(classes.length > 0, `${filename} row "${row.name}" styles nothing`);
    for (const cls of classes) {
      // A `name--variant` class proves its call scanned when the base emits:
      // the runtime also returns default-variant classes the stylesheet
      // inlines into the base and never emits separately.
      const base = cls.match(/^([a-z0-9]+)--/)?.[1];
      const sel = `.${escapeSelector(base ?? cls)}`;
      assert.ok(
        out.css.includes(`${sel}{`) ||
        out.css.includes(`${sel}:`) ||
        out.css.includes(`${sel} `) ||
        out.css.includes(`${sel},`) ||
        out.css.includes(`${sel}.`),
        `${filename} row "${row.name}" uses unemitted class "${cls}"`,
      );
    }
  }
}
