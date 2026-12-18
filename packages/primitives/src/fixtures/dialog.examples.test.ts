import { test } from "bun:test";
import assert from "node:assert/strict";
import { dialog } from "@spinjs/primitives";
import { compileSlotPrimitive } from "@spinjs/spinnaret/runtime";
import { loadTheme } from "@spinjs/spinnaret";
import { minimalLanguage, parseTokens, indexTree } from "@spinjs/theme";
import { DIALOG_EXAMPLES } from "./dialog.examples.ts";
import { assertFixtureEmits } from "./fixture-check.ts";

const parsed = parseTokens(minimalLanguage as unknown);
if (!parsed.ok) throw new Error("theme parse failed");
const known = new Set(Object.values(indexTree(parsed.tree).leaves).map((l) => l.path.join(".")));
const tokenExists = (p: string): boolean => known.has(p);
const theme = loadTheme(minimalLanguage as unknown);

test("dialog examples emit", () => {
  assertFixtureEmits(DIALOG_EXAMPLES, "dialog.examples.ts");
});

test("dialog slots carry the card-style class hooks", () => {
  const classes = dialog({});
  assert.equal(classes.root, "dialog");
  assert.equal(classes.header, "dialog-header");
  assert.equal(classes.title, "dialog-title");
  assert.equal(classes.description, "dialog-description");
  assert.equal(classes.action, "dialog-action");
  assert.equal(classes.content, "dialog-content");
  assert.equal(classes.footer, "dialog-footer");
});

test("slot markup emits slot rules alongside the native semantic rules", () => {
  const out = compileSlotPrimitive("dialog", dialog.definition, [{}], tokenExists, {
    composites: theme.composites(),
  });
  assert.deepStrictEqual(out.diagnostics.filter((d) => d.severity === "error"), []);
  // Slot-class markup (divs that deviate from <header>/<footer> structure).
  for (const selector of [
    ".dialog-header{",
    ".dialog-title{",
    ".dialog-description{",
    ".dialog-action{",
    ".dialog-content{",
    ".dialog-footer{",
  ]) {
    assert.ok(out.css.includes(selector), `emits ${selector}`);
  }
  assert.ok(out.css.includes(".dialog-header{display:flex"), "slot header is the title row");
  assert.ok(out.css.includes(".dialog-title{"), "slot title emits");
  assert.ok(out.css.includes("min-width:0"), "title/description carry blowout containment");
  assert.ok(
    out.css.includes(".dialog-action{flex-shrink:0"),
    "slot action is a flex item the title pushes to the end",
  );
  // Native-markup regression: the semantic nest selectors are unchanged.
  for (const selector of [
    ".dialog > header:first-of-type{",
    ".dialog > header:first-of-type > :is(h1, h2, h3){",
    ".dialog > footer:last-of-type{",
  ]) {
    assert.ok(out.css.includes(selector), `native rule kept: ${selector}`);
  }
});
