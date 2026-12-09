import { describe, expect, test } from "bun:test";
import { CODE_INK, rewriteExampleImports, tokenizeCode } from "./code";

describe("tokenizeCode", () => {
  test("ts: keyword, type, number, comment", () => {
    const tokens = tokenizeCode("const answer: number = 42; // note", "ts");
    expect(tokens).toContainEqual({ type: "keyword", value: "const" });
    expect(tokens).toContainEqual({ type: "type", value: "number" });
    expect(tokens).toContainEqual({ type: "number", value: "42" });
    expect(tokens).toContainEqual({ type: "comment", value: "// note" });
  });

  test("ts: import keyword and code-string", () => {
    const tokens = tokenizeCode('import { spin } from "@spinjs/dev/vite";', "ts");
    expect(tokens).toContainEqual({ type: "keyword", value: "import" });
    expect(tokens).toContainEqual({ type: "code-string", value: '"@spinjs/dev/vite"' });
  });

  test("html: tag-name, attr, string, lossless roundtrip", () => {
    const source = '<button class="button">Save</button>';
    const tokens = tokenizeCode(source, "html");
    expect(tokens).toContainEqual({ type: "attr", value: "class" });
    expect(tokens).toContainEqual({ type: "string", value: '"button"' });
    expect(tokens.map((t) => t.value).join("")).toBe(source);
  });

  test("CODE_INK: three distinct inks", () => {
    expect(new Set([CODE_INK.keyword, CODE_INK.string, CODE_INK.function]).size).toBe(3);
  });

  test("css: at-rule keyword, attr selector, property, lossless roundtrip", () => {
    const source = '[data-part="item"] {\n  @apply w-4;\n  opacity: 1;\n}';
    const tokens = tokenizeCode(source, "css");
    expect(tokens).toContainEqual({ type: "keyword", value: "@apply" });
    expect(tokens).toContainEqual({ type: "attr", value: "data-part" });
    expect(tokens).toContainEqual({ type: "property", value: "opacity" });
    expect(tokens.map((t) => t.value).join("")).toBe(source);
  });

  test("html: script and style bodies highlight as ts and css, lossless", () => {
    const source = '<script lang="ts">import x from "y";</script><style>[data-part="item"] { opacity: 1; }</style>';
    const tokens = tokenizeCode(source, "html");
    expect(tokens).toContainEqual({ type: "keyword", value: "import" });
    expect(tokens).toContainEqual({ type: "code-string", value: '"y"' });
    expect(tokens).toContainEqual({ type: "attr", value: "data-part" });
    expect(tokens).toContainEqual({ type: "property", value: "opacity" });
    expect(tokens.map((t) => t.value).join("")).toBe(source);
});

describe("spin sources", () => {
  test("spin: script highlights as ts, lossless", () => {
    const source = '<script lang="ts">import { slider } from "../slider.presentation.ts";</script><button class={button({})}>Go</button>';
    const tokens = tokenizeCode(source, "spin");
    expect(tokens).toContainEqual({ type: "keyword", value: "import" });
    expect(tokens).toContainEqual({ type: "expr", value: "{button({})}" });
    expect(tokens.map((t) => t.value).join("")).toBe(source);
  });

  test("rewriteExampleImports maps repo-relative machine imports to subpaths", () => {
    const source = 'import { slider } from "../slider.presentation.ts";\nimport { popover } from "../popover.controller-def.ts";\nimport { tokens } from "spin/tokens";';
    expect(rewriteExampleImports(source)).toBe('import { slider } from "@spinjs/components/slider";\nimport { popover } from "@spinjs/components/popover";\nimport { tokens } from "spin/tokens";');
  });
});});
