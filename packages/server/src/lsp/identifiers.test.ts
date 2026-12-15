import { describe, expect, test } from "bun:test";
import { findIdentifiers } from "./identifiers.ts";

const namesOf = (text: string, filename = "file.ts"): string[] =>
  findIdentifiers(text, filename).map((span) => text.slice(span.start, span.end));

describe("findIdentifiers", () => {
  test("references and member segments are found; imports, bindings, and object keys are not", () => {
    const text = [
      'import { button } from "@spinjs/runtime/primitives";',
      "function render(count: number) {",
      "  const label = button({ tone: \"primary\" });",
      "  return tokens.color[count];",
      "}",
    ].join("\n");
    expect(namesOf(text)).toEqual(["button", "tokens", "color", "count"]);
  });

  test("spans slice back to the identifier text", () => {
    const text = "const a = ui({ display: \"flex\" });";
    for (const span of findIdentifiers(text, "file.ts")) {
      expect(text.slice(span.start, span.end)).toMatch(/^[A-Za-z_$][\w$]*$/);
    }
    expect(namesOf(text)).toEqual(["ui"]);
  });

  test("unparseable markup yields nothing", () => {
    expect(findIdentifiers("<div class={ui({})}>hi</div>", "file.html")).toEqual([]);
  });
});
