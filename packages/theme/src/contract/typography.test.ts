import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import {
  expandExtends,
  ownedStyleFields,
  ownedStyleNames,
  indexTree,
  parseTokens,
  requiredPaths,
  resolveAliases,
  resolveTheme,
  validateTokens,
} from "../index.ts";
import { designLanguages } from "../languages/index.ts";
import type { ThemeDocument, TokenLeaf } from "../pipeline/types.ts";

/**
 * A theme whose styles carry literals and that states no type scales.
 *
 * Each style leaf's alias is replaced by the value it points at, and the
 * scale groups the aliases pointed into are dropped. The document keeps its
 * shape — the same styles, the same leaves — so the check answers whether
 * the styles alone carry the theme, never whether a reshaped document does.
 */
function inlineStyleLiterals(doc: ThemeDocument): void {
  const parsed = parseTokens(doc);
  if (!parsed.ok) throw new Error(parsed.error);
  const resolved = indexTree(resolveAliases(parsed.tree).tree).leaves;
  const font = doc["font"] as Record<string, Record<string, Record<string, Record<string, unknown>>>>;
  const style = font["style"] as Record<string, Record<string, Record<string, unknown>>>;
  for (const leaf of Object.values(resolved) as TokenLeaf[]) {
    const [root, group, name, field] = leaf.path;
    if (root !== "font" || group !== "style") continue;
    const entry = style[name as string];
    if (entry === undefined) continue;
    // Composite form nests fields inside one `$value`; group form nests a
    // leaf per field. Either way the literal lands where the parser reads.
    const tuple = (entry as Record<string, unknown>)["$value"];
    if (typeof tuple === "object" && tuple !== null) {
      (tuple as Record<string, unknown>)[field as string] = leaf.value;
      continue;
    }
    const child = (entry as Record<string, Record<string, unknown>>)[field as string];
    if (child === undefined) continue;
    child["$value"] = leaf.value;
  }
  delete (font as Record<string, unknown>)["size"];
  delete (font as Record<string, unknown>)["weight"];
  delete (font as Record<string, unknown>)["tracking"];
  delete (font as Record<string, unknown>)["leading"];
}


test("every language implements the owned names", () => {
  // The owned set is the styles a theme must declare: every language implements
  // every name, and the names are the contract's own list rather than a
  // roster written down here.
  for (const [theme, doc] of Object.entries(designLanguages)) {
    const font = doc["font"] as Record<string, unknown>;
    const style = font["style"] as Record<string, unknown>;
    for (const name of ownedStyleNames()) {
      assert(
        style[name] !== undefined,
        `${theme}: the language must implement the ${name} style`,
      );
    }
  }
});

test("trimming below the owned set fails completeness", () => {
  // The names are stable API: a theme that drops one breaks every consumer
  // of that name, so the gate reports the missing tuple at its own leaves.
  const doc = structuredClone(designLanguages.minimal) as Record<string, unknown>;
  const style = (doc["font"] as Record<string, unknown>)[
    "style"
  ] as Record<string, unknown>;
  const name = ownedStyleNames()[0] as string;
  delete style[name];
  const parsed = parseTokens(doc);
  if (!parsed.ok) throw new Error(parsed.error);
  const report = validateTokens(parsed.tree, { required: requiredPaths() });
  assert(
    report.issues.some((issue) =>
      issue.path === `font.style.${name}.family` &&
      issue.message.startsWith("missing")
    ),
    `trimming ${name} must fail completeness: ${
      JSON.stringify(report.issues)
    }`,
  );
});

test("literal-valued styles with no type scales are complete", () => {
  // Scales are the style author's library, not a spend path: the type
  // scales stay out of the required paths, so a theme whose styles carry
  // literals and that states no type scale groups is complete.
  const doc = structuredClone(designLanguages.minimal) as Record<string, unknown>;
  inlineStyleLiterals(doc);
  const parsed = parseTokens(doc);
  if (!parsed.ok) throw new Error(parsed.error);
  const report = validateTokens(parsed.tree, { required: requiredPaths() });
  deepStrictEqual(report.issues, []);
});

test("the type scales are not required paths", () => {
  // The flip, stated directly: no type scale step is something a theme
  // owes, so a gate built from the required paths never asks for one.
  const required = new Set(requiredPaths());
  for (
    const step of [
      "font.size.md",
      "font.weight.regular",
      "font.tracking.normal",
      "font.leading.relaxed",
    ]
  ) {
    assert(
      !required.has(step),
      `${step} must not be a required path: styles carry the tuple`,
    );
  }
});

/**
 * The style audit: no two declared styles may carry the same tuple.
 *
 * Two names over one tuple are one style with two names, and a theme that
 * keeps both invites the second guess every re-point has to rule out. The
 * check reads the resolved tuple — the alias targets, not the alias text —
 * so two styles built from the same steps fail even when they spell the
 * steps the same way.
 */
function resolvedStyleTuples(doc: ThemeDocument): Map<string, string> {
  const parsed = parseTokens(structuredClone(doc));
  if (!parsed.ok) throw new Error(parsed.error);
  const resolved = indexTree(resolveAliases(parsed.tree).tree).leaves;
  const leaves = new Map<string, string>();
  for (const leaf of Object.values(resolved) as TokenLeaf[]) {
    const [root, group, name, field] = leaf.path;
    if (root !== "font" || group !== "style") continue;
    leaves.set(`${name as string}.${field as string}`, String(leaf.value));
  }
  const tuples = new Map<string, string>();
  for (const name of ownedStyleNames()) {
    tuples.set(
      name,
      ownedStyleFields().map((field) => leaves.get(`${name}.${field}`)).join("|"),
    );
  }
  return tuples;
}

test("no two styles share a tuple", () => {
  for (const [theme, doc] of Object.entries(designLanguages)) {
    const seen = new Map<string, string>();
    for (const [name, tuple] of resolvedStyleTuples(doc)) {
      const other = seen.get(tuple);
      assert(
        other === undefined,
        `${theme}: ${name} carries the ${other} tuple — one tuple, one name`,
      );
      seen.set(tuple, name);
    }
  }
});

test("languages disagree: at least two themes differ per style", () => {
  // The languages are six directions, not six copies: a style that reads
  // the same everywhere is a style no language owns. Two differing tuples
  // per style keeps the set honest without pinning which theme differs.
  for (const name of ownedStyleNames()) {
    const tuples = new Set(
      Object.values(designLanguages).map((doc) => resolvedStyleTuples(doc).get(name)),
    );
    assert(
      tuples.size >= 2,
      `${name} reads the same in every language — a style no language owns`,
    );
  }
});


/**
 * The family roles are the override surface: a sparse layer that restates
 * `font.family.heading` / `font.family.body` (the faces a brand chooses)
 * must reach the styles that spend those roles — headings and reading text
 * — while labels, controls, and code keep their own faces. The shipped
 * faces differ per language, so the expectation is the layer's own values,
 * never a language's font list.
 */
test("a brand face override reaches material's heading and reading styles", () => {
  const layer = {
    $extends: "material",
    font: {
      family: {
        heading: { $value: "Brand Display" },
        body: { $value: "Brand Reading" },
      },
    },
  } as ThemeDocument;
  const { values } = resolveTheme(expandExtends(layer));
  for (const style of ["display", "title", "heading"]) {
    deepStrictEqual(
      values[`font.style.${style}.family`],
      "Brand Display",
      `material ${style} must spend the heading face`,
    );
  }
  for (const style of ["body", "lead", "body-sm"]) {
    deepStrictEqual(
      values[`font.style.${style}.family`],
      "Brand Reading",
      `material ${style} must spend the body face`,
    );
  }
  deepStrictEqual(values["font.style.label.family"], values["font.family.sans"]);
  deepStrictEqual(values["font.style.subtitle.family"], values["font.family.sans"]);
  deepStrictEqual(values["font.style.code.family"], values["font.family.mono"]);
});

test("font style descriptions carry em dashes, not escaped sequences", () => {
  const styles = ["subtitle-emphasized", "body-sm", "label-regular"];
  for (const [theme, doc] of Object.entries(designLanguages)) {
    const font = doc["font"] as Record<string, unknown>;
    const style = font["style"] as Record<string, Record<string, unknown>>;
    for (const name of styles) {
      const description = style[name]?.["$description"];
      if (typeof description !== "string") {
        throw new Error(`${theme}: ${name} description exists`);
      }
      assert.ok(description.includes("—"), `${theme}: ${name} renders an em dash`);
      assert.equal(
        description.includes("\\u2014"),
        false,
        `${theme}: ${name} has no literal escape`,
      );
    }
  }
});

test("a brand body face reaches minimal's reading styles", () => {
  const layer = {
    $extends: "minimal",
    font: { family: { body: { $value: "Brand Reading" } } },
  } as ThemeDocument;
  const { values } = resolveTheme(expandExtends(layer));
  for (const style of ["body", "lead", "body-sm"]) {
    deepStrictEqual(
      values[`font.style.${style}.family`],
      "Brand Reading",
      `minimal ${style} must spend the body face`,
    );
  }
  deepStrictEqual(values["font.style.label.family"], values["font.family.sans"]);
});

