import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compileProject } from "@spinjs/spinnaret";
import { generateCss, neobrutalistLanguage, parseTokens } from "@spinjs/theme";
import { RANGE_EXAMPLES } from "./range.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

const here = dirname(fileURLToPath(import.meta.url));

test("range examples emit", () => {
  assertFixtureEmits(RANGE_EXAMPLES, "range.examples.ts");
});

test("range thumb is token-driven under neobrutalist", () => {
  const source = readFileSync(join(here, "range.examples.ts"), "utf8");
  const out = compileProject(
    { "range.examples.ts": source },
    { neobrutalist: neobrutalistLanguage as never },
    "migration",
  );
  assert.deepStrictEqual(out.diagnostics, []);
  assert.equal(out.fail, false);
  for (const thumb of [".range::-webkit-slider-thumb{", ".range::-moz-range-thumb{"]) {
    const start = out.css.indexOf(thumb);
    assert.ok(start >= 0, `${thumb} emitted`);
    const rule = out.css.slice(start, out.css.indexOf("}", start));
    assert.ok(rule.includes("border:var(--border-width) solid var(--color-primary)"), rule);
    assert.ok(rule.includes("border-radius:var(--radius-full)"), rule);
    assert.ok(rule.includes("box-shadow:var(--shadow-control)"), rule);
  }
  assert.ok(
    out.css.includes(
      "background-image:linear-gradient(to right, var(--color-primary) 0 var(--range-progress, 0%), transparent var(--range-progress, 0%) 100%)",
    ),
    "filled track paints from --range-progress",
  );
  const parsed = parseTokens(neobrutalistLanguage);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const themeCss = generateCss(parsed.tree);
  assert.ok(themeCss.includes("--radius-control: var(--radius-sm);"), "control radius is the small radius");
  assert.ok(themeCss.includes("--radius-sm: 0.125rem;"), "neobrutalist small radius is near-square");
  assert.ok(themeCss.includes("--shadow-control: var(--shadow-md);"), "control shadow is the medium shadow");
  assert.ok(themeCss.includes("--shadow-md: 4px 4px 0 0 #11110f;"), "neobrutalist medium shadow is a hard offset");
  assert.ok(themeCss.includes("--border-width: 2px;"), "neobrutalist structural border is 2px");
});
