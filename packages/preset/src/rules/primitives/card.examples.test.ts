import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import { parseTokens } from "@spinjs/theme";
import { describeCatalog } from "../../index.ts";
import { primitiveVariants } from "./manifest.ts";
import { CARD_EXAMPLES } from "./card.examples.ts";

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

describe("card examples resolve", () => {
  for (const example of CARD_EXAMPLES) {
    it(example.name, () => {
      const classes = [...example.html.matchAll(/class="([^"]*)"/g)]
        .flatMap((m) => (m[1] as string).split(/\s+/).filter(Boolean));
      const known = new Set([...primitiveVariants(), ...UTILITIES]);
      for (const cls of classes) {
        assert(
          known.has(cls) || cls.startsWith("i-"),
          `card example "${example.name}" uses unknown class "${cls}"`,
        );
      }
    });
  }
});
