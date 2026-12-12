import { describe, expect, test } from "bun:test";
import { rewriteExampleImports, tokenizeCode } from "./code.ts";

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
});

describe("spin sources", () => {
  test("spin: script highlights as ts, lossless", () => {
    const source = '<script lang="ts">import { slider } from "../slider.presentation.ts";</script><button class={button({})}>Go</button>';
    const tokens = tokenizeCode(source, "spin");
    expect(tokens).toContainEqual({ type: "keyword", value: "import" });
    expect(tokens).toContainEqual({ type: "code-string", value: '"../slider.presentation.ts"' });
    expect(tokens).toContainEqual({ type: "function", value: "button" });
    expect(tokens).toContainEqual({ type: "punct", value: "{" });
    expect(tokens.map((t) => t.value).join("")).toBe(source);
  });

  test("spin: spread, attribute and text expressions tokenize inside the braces, lossless", () => {
    const source = '<div {...s.Root({ base: "x" })} show = {s.ready && !s.empty}>{s.label /* sr */}</div>';
    const tokens = tokenizeCode(source, "spin");
    expect(tokens).toContainEqual({ type: "punct", value: "..." });
    expect(tokens).toContainEqual({ type: "function", value: "Root" });
    expect(tokens).toContainEqual({ type: "property", value: "base" });
    expect(tokens).toContainEqual({ type: "code-string", value: '"x"' });
    expect(tokens).toContainEqual({ type: "attr", value: "show" });
    expect(tokens).toContainEqual({ type: "operator", value: "&&" });
    expect(tokens).toContainEqual({ type: "property", value: "ready" });
    expect(tokens).toContainEqual({ type: "comment", value: "/* sr */" });
    expect(tokens.map((t) => t.value).join("")).toBe(source);
  });

  test("spin: braces inside JavaScript comments do not end an expression", () => {
    const source = '<div class={ui({/* } */ display: "grid" // }\n })}>{`a ${ /* } */ s.label } b`}</div>';
    const tokens = tokenizeCode(source, "spin");
    expect(tokens).toContainEqual({ type: "comment", value: "/* } */" });
    expect(tokens).toContainEqual({ type: "comment", value: "// }" });
    expect(tokens).toContainEqual({ type: "property", value: "display" });
    expect(tokens).toContainEqual({ type: "property", value: "label" });
    expect(tokens.map((token) => token.value).join("")).toBe(source);
  });

  test("ts: a template interpolation tokenizes as code, lossless", () => {
    const source = "const x = `${ui({ width: 1 })} done`;";
    const tokens = tokenizeCode(source, "ts");
    expect(tokens).toContainEqual({ type: "code-string", value: "`" });
    expect(tokens).toContainEqual({ type: "punct", value: "${" });
    expect(tokens).toContainEqual({ type: "function", value: "ui" });
    expect(tokens).toContainEqual({ type: "property", value: "width" });
    expect(tokens).toContainEqual({ type: "number", value: "1" });
    expect(tokens).toContainEqual({ type: "code-string", value: " done`" });
    expect(tokens.map((t) => t.value).join("")).toBe(source);
  });

  test("rewriteExampleImports maps repo-relative machine imports to subpaths", () => {
    const source = 'import { slider } from "../slider.presentation.ts";\nimport { popover } from "../popover.controller-def.ts";\nimport { tokens } from "spin/tokens";';
    expect(rewriteExampleImports(source)).toBe('import { slider } from "@spinjs/components/slider";\nimport { popover } from "@spinjs/components/popover";\nimport { tokens } from "spin/tokens";');
  });

  test("copied Cascade Select and Tags Input resolve by component ID", () => {
    const source = `import { cascade } from "../cascade.presentation.ts";
import { tags } from '../tags.presentation.ts';`;
    expect(rewriteExampleImports(source)).toBe(`import { cascade } from "@spinjs/components/cascade-select";
import { tags } from '@spinjs/components/tags-input';`);
  });
});
