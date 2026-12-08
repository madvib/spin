import { test } from "bun:test";
import assert from "node:assert/strict";
import { compilePrimitive } from "../src/compiler.ts";
import { compileSlotPrimitive } from "../src/slots.ts";
import { alert } from "../src/primitives/alert.primitive.ts";
import { badge } from "../src/primitives/badge.primitive.ts";
import { breadcrumbs } from "../src/primitives/breadcrumbs.primitive.ts";
import { button } from "../src/primitives/button.primitive.ts";
import { card } from "../src/primitives/card.primitive.ts";
import { checkbox } from "../src/primitives/checkbox.primitive.ts";
import { details } from "../src/primitives/details.primitive.ts";
import { dialog } from "../src/primitives/dialog.primitive.ts";
import { field } from "../src/primitives/field.primitive.ts";
import { fieldset } from "../src/primitives/fieldset.primitive.ts";
import { hide } from "../src/primitives/hide.primitive.ts";
import { hr } from "../src/primitives/hr.primitive.ts";
import { join } from "../src/primitives/join.primitive.ts";
import { kbd } from "../src/primitives/kbd.primitive.ts";
import { label } from "../src/primitives/label.primitive.ts";
import { meter } from "../src/primitives/meter.primitive.ts";
import { panel } from "../src/primitives/panel.primitive.ts";
import { progress } from "../src/primitives/progress.primitive.ts";
import { prose } from "../src/primitives/prose.primitive.ts";
import { radio } from "../src/primitives/radio.primitive.ts";
import { range } from "../src/primitives/range.primitive.ts";
import { skeleton } from "../src/primitives/skeleton.primitive.ts";
import { stat } from "../src/primitives/stat.primitive.ts";
import { swatch } from "../src/primitives/swatch.primitive.ts";
import { table } from "../src/primitives/table.primitive.ts";
import { minimalLanguage } from "@spinjs/theme";
import { loadTheme } from "../src/theme.ts";
import { parseTokens } from "@spinjs/theme";
import { indexTree } from "@spinjs/theme";

const parsed = parseTokens(minimalLanguage as unknown);
if (!parsed.ok) throw new Error("theme parse failed");
const known = new Set(Object.values(indexTree(parsed.tree).leaves).map((l) => l.path.join(".")));
const tokenExists = (p: string): boolean => known.has(p);

const theme = loadTheme(minimalLanguage as unknown);
const composites = theme.composites();

test("migrated primitives compile without diagnostics", () => {
  for (const [name, primitive] of [
    ["alert", alert.definition],
    ["badge", badge.definition],
    ["button", button.definition],
    ["checkbox", checkbox.definition],
    ["details", details.definition],
    ["dialog", dialog.definition],
    ["field", field.definition],
    ["fieldset", fieldset.definition],
    ["hide", hide.definition],
    ["hr", hr.definition],
    ["kbd", kbd.definition],
    ["label", label.definition],
    ["meter", meter.definition],
    ["progress", progress.definition],
    ["prose", prose.definition],
    ["radio", radio.definition],
    ["range", range.definition],
    ["skeleton", skeleton.definition],
    ["swatch", swatch.definition],
    ["table", table.definition],
  ] as const) {
    const out = compilePrimitive(name, primitive, [{}], tokenExists, { composites });
    assert.deepStrictEqual(
      out.diagnostics.filter((d) => d.severity === "error"),
      [],
      `${name} compiles clean`,
    );
    assert.ok(out.css.length > 0, `${name} emits`);
  }
  for (const [name, primitive] of [
    ["breadcrumbs", breadcrumbs.definition],
    ["card", card.definition],
    ["join", join.definition],
    ["panel", panel.definition],
    ["stat", stat.definition],
  ] as const) {
    const out = compileSlotPrimitive(name, primitive, [{}], tokenExists, { composites });
    assert.deepStrictEqual(
      out.diagnostics.filter((d) => d.severity === "error"),
      [],
      `${name} compiles clean`,
    );
    assert.ok(out.css.length > 0, `${name} emits`);
  }
});
