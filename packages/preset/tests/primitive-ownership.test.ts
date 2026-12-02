import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { PRIMITIVE_SHEETS, validatePrimitiveOwnership } from "../src/index.ts";

test("a shipped primitive override keeps its claimed root", () => {
  deepStrictEqual(
    validatePrimitiveOwnership("button", "button { color: var(--color-text); }", PRIMITIVE_SHEETS),
    [],
  );
  deepStrictEqual(
    validatePrimitiveOwnership(
      "checkbox",
      "input[type='checkbox'] { accent-color: var(--color-primary); }",
      PRIMITIVE_SHEETS,
    ),
    [],
  );
});

test("a custom primitive owns a tag or class root and its descendants", () => {
  deepStrictEqual(
    validatePrimitiveOwnership(
      "tiptap",
      ".tiptap { color: var(--color-text); }\n.tiptap p { margin: 0; }",
    ),
    [],
  );
});

test("global browser and document rules are not primitive roots", () => {
  deepStrictEqual(
    validatePrimitiveOwnership(
      "app",
      "::selection { color: var(--color-on-primary); }\n* { scrollbar-width: thin; }",
    ),
    [
      {
        selector: "::selection",
        message:
          'selector "::selection" does not claim primitive root "app" — document and browser rules belong in reset/theme layers or utilities',
      },
      {
        selector: "*",
        message:
          'selector "*" does not claim primitive root "app" — document and browser rules belong in reset/theme layers or utilities',
      },
    ],
  );
});

test("every branch of a primitive selector must stay within its root", () => {
  const result = validatePrimitiveOwnership(
    "callout",
    [
      ".callout, section { color: var(--color-text); }",
      ":is(.callout, section) > p { color: var(--color-text); }",
      ":where(:is(.callout, section)) { color: var(--color-text); }",
      ".callout + section { color: var(--color-text); }",
      ".callout:is(.featured, .quiet) > p + p { color: var(--color-text); }",
      ":is(.callout, callout) > p { color: var(--color-text); }",
    ].join("\n"),
  );
  deepStrictEqual(result.map((finding) => finding.selector), [
    ".callout, section",
    ":is(.callout, section) > p",
    ":where(:is(.callout, section))",
    ".callout + section",
  ]);
});

test("an owned class cannot turn the document body into a primitive", () => {
  const result = validatePrimitiveOwnership(
    "shell",
    "body.shell, .shell body { color: var(--color-text); }",
  );
  deepStrictEqual(result.map((finding) => finding.selector), ["body.shell, .shell body"]);
});

test("a test-id-scoped editor rule does not become the prose primitive", () => {
  deepStrictEqual(
    validatePrimitiveOwnership(
      "prose",
      '[data-testid="notes-editor-host"] .tiptap { color: var(--color-text); }',
    ),
    [
      {
        selector: '[data-testid="notes-editor-host"] .tiptap',
        message:
          'selector "[data-testid=\\"notes-editor-host\\"] .tiptap" does not claim primitive root "prose" — document and browser rules belong in reset/theme layers or utilities',
      },
    ],
  );
});
