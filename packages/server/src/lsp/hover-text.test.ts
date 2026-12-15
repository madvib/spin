import { describe, expect, test } from "bun:test";
import { normalizeHoverValue } from "./hover-text.ts";

describe("normalizeHoverValue", () => {
  test("markdown fence separates signature from docs", () => {
    const value =
      "```typescript\n(alias) function createAction<P>(fn: ElementAction<P>): ElementAction<P>\n```\nWrap an action so its setup does not track reads.";
    expect(normalizeHoverValue(value)).toBe(
      "createAction<P>(fn: ElementAction<P>): ElementAction<P>\n\nWrap an action so its setup does not track reads.",
    );
  });

  test("plaintext alias signature strips prefix and import tail", () => {
    expect(normalizeHoverValue("(alias) function ui(props: UiProps): string\nimport ui")).toBe(
      "ui(props: UiProps): string",
    );
  });

  test("const-declared callable becomes a call signature", () => {
    expect(normalizeHoverValue("(alias) const button: (sel?: { tone?: \"primary\" }): string")).toBe(
      "button(sel?: { tone?: \"primary\" }): string",
    );
  });

  test("property segment hovers are noise", () => {
    expect(normalizeHoverValue("(property) tone?: \"primary\" | \"secondary\"")).toBeNull();
  });

  test("DOM-typed segments are noise, bare or named", () => {
    expect(normalizeHoverValue("DOMStringMap[string]: string | undefined")).toBeNull();
    expect(normalizeHoverValue("(property) dataset: DOMStringMap")).toBeNull();
    expect(normalizeHoverValue("mode: DOMStringMap[string]: string | undefined")).toBeNull();
  });

  test("bare type names and primitive locals are noise", () => {
    expect(normalizeHoverValue("Tokens")).toBeNull();
    expect(normalizeHoverValue("const answer: number")).toBeNull();
    expect(normalizeHoverValue("TokenRef")).toBeNull();
  });

  test("object type dumps are noise", () => {
    expect(normalizeHoverValue("{ readonly text: TokenRef; readonly surface: TokenRef }")).toBeNull();
    expect(normalizeHoverValue("color: {\n    readonly text: TokenRef;\n}")).toBeNull();
  });

  test("unresolved import aliases are noise", () => {
    expect(normalizeHoverValue("import button")).toBeNull();
  });

  test("docs markdown passes through raw for the tip renderer", () => {
    const value =
      "```typescript\nfunction ui(props: UiProps): string\n```\nStyle an element. See [the docs](https://example.com/ui) and run `check`.";
    expect(normalizeHoverValue(value)).toBe(
      "function ui(props: UiProps): string".replace("function ", "") +
        "\n\nStyle an element. See [the docs](https://example.com/ui) and run `check`.",
    );
  });
});
