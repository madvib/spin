import { test } from "bun:test";
import { deepStrictEqual, ok } from "node:assert/strict";
import type { ThemeDocument } from "@spinjs/theme";
import {
  designLanguages,
  parseTokens,
} from "@spinjs/theme";
import {
  checkClosedVocabulary,
  type ClassFacts,
  type Facts,
} from "../src/core.ts";
import { factsFor, projectFacts } from "../src/project-vocabulary.ts";
import { deriveVocabulary } from "../src/vocabulary.ts";

/** The classes of an element, as the core reads them. */
function element(classes: string): ClassFacts {
  return {
    tag: "div",
    classes: classes.split(/\s+/).filter(Boolean),
    position: { line: 1, column: 1 },
  };
}

/** The classes the rule reports for one element. */
function reported(facts: Facts, classes: string): string[] {
  return checkClosedVocabulary(facts, element(classes)).map((finding) =>
    finding.data["cls"] ?? ""
  );
}

/** A theme that carries a scale step the languages do not. */
function projectTheme(): ThemeDocument {
  const minimal = designLanguages.minimal as Record<string, unknown>;
  return {
    ...minimal,
    spacing: {
      ...(minimal["spacing"] as Record<string, unknown>),
      "72": { $value: "18rem" },
    },
  };
}

test("literal utilities are unknown even when the theme declares the step", () => {
  const facts = factsFor(Object.values(designLanguages));
  deepStrictEqual(
    reported(facts, "type-body type-caption gap-2 rounded-md p-3"),
    ["type-body", "type-caption", "gap-2", "rounded-md", "p-3"],
  );
});

test("a class the animation layer defines is part of the vocabulary", () => {
  const facts = factsFor(Object.values(designLanguages));
  deepStrictEqual(reported(facts, "animate-spin animate-fade-in"), []);
});

test("state markers stay legal and project primitive classes are vocabulary", () => {
  const facts = factsFor(
    Object.values(designLanguages),
    new Set(["callout", "callout--tone-quiet"]),
  );
  deepStrictEqual(reported(facts, "group peer callout callout--tone-quiet"), []);
  deepStrictEqual(reported(facts, "callout--tone-loud"), ["callout--tone-loud"]);
});

test("when nothing can be read, the rule abstains", () => {
  const facts = factsFor([]);
  deepStrictEqual(reported(facts, "bg-primary p-72 stack-sm"), []);
});

test("generic unknown classes carry no deletion edit", () => {
  const facts = factsFor(Object.values(designLanguages));
  const node: ClassFacts = {
    tag: "div",
    classes: ["text-text"],
    tokens: [{
      name: "text-text",
      range: [0, 9],
      spaceBefore: false,
      spaceAfter: false,
    }],
    position: { line: 1, column: 1 },
  };
  const [finding] = checkClosedVocabulary(facts, node);
  deepStrictEqual(finding?.messageId, "unknown");
  deepStrictEqual(finding?.fix, undefined);
});

test("project facts carry resolved theme values and token paths", () => {
  const facts = projectFacts({ acme: projectTheme() });
  ok(facts.readable, "project facts read");
  ok(facts.values.has("--color-primary"), "resolved value exists");
  ok(facts.paths.get("--color-primary") === "color.primary", "token path exists");
  deepStrictEqual(reported(facts, "p-72 type-body"), ["p-72", "type-body"]);
});

test("the oracle derives only generated classes, animation variants, theme values, and breakpoint prefixes", () => {
  const documents = Object.values(designLanguages);
  const trees = documents.flatMap((document) => {
    const parsed = parseTokens(document);
    return parsed.ok ? [parsed.tree] : [];
  });
  const generated = new Set(["callout"]);
  const oracle = deriveVocabulary({ trees, generated });

  deepStrictEqual([...oracle.utilities].sort(), ["callout"]);
  ok(oracle.variants.has("animate-spin"), "animation variant derived");
  ok(!oracle.utilities.has("bg-primary"), "themes do not create literal utility names");
  ok(oracle.prefixes.has("md:"), "breakpoint prefixes derive from the theme");
  ok(oracle.values.has("--color-primary"), "resolved theme values derive");
});
