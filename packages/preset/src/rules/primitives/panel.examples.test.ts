import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import { parseTokens } from "@spinjs/theme";
import { describeCatalog } from "../../index.ts";
import { primitiveVariants } from "./manifest.ts";
import { PANEL_EXAMPLES } from "./panel.examples.ts";

/**
 * Examples are dogfood: every class in every panel example resolves against
 * the preset's own vocabulary — the primitive variants and the utility names
 * the catalog publishes. An example demonstrating what the package cannot do
 * fails here, not in a user's browser.
 *
 * Icon classes (`i-*`) come from the consumer's icon preset, not ours.
 */
const THEME = JSON.parse(
  await readFile(
    new URL("../../../../theme/src/languages/minimal.json", import.meta.url),
    "utf8",
  ),
) as Record<string, unknown>;

const parsed = parseTokens(THEME);
if (!parsed.ok) throw new Error(parsed.error);
const UTILITIES = new Set(
  describeCatalog(parsed.tree).flatMap((section) => section.utilities),
);

describe("panel examples resolve", () => {
  for (const example of PANEL_EXAMPLES) {
    it(example.name, () => {
      const classes = [...example.html.matchAll(/class="([^"]*)"/g)]
        .flatMap((m) => (m[1] as string).split(/\s+/).filter(Boolean));
      const known = new Set([...primitiveVariants(), ...UTILITIES]);
      for (const cls of classes) {
        assert(
          known.has(cls) || cls.startsWith("i-"),
          `panel example "${example.name}" uses unknown class "${cls}"`,
        );
      }
    });
  }
});
