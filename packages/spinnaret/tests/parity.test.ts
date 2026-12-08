import { test } from "bun:test";
import assert from "node:assert/strict";
import { compilePrimitive } from "../src/compiler.ts";
import { compileSlotPrimitive } from "../src/slots.ts";
import {
  alert,
  badge,
  breadcrumbs,
  button,
  card,
  checkbox,
  details,
  dialog,
  field,
  fieldset,
  hide,
  hr,
  join,
  kbd,
  label,
  meter,
  panel,
  progress,
  prose,
  radio,
  range,
  skeleton,
  stat,
  swatch,
  table,
} from "@spinjs/primitives";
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
