import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import {
  formatExampleHtml,
  tokenizeCode,
  tokenizeHtml,
} from "./code.ts";

test("formatting strips the template literal's air and keeps the markup", () => {
  const source = `
        <div class="panel">
          <span>Deploy</span>
        </div>
  `;
  deepStrictEqual(
    formatExampleHtml(source),
    '<div class="panel">\n  <span>Deploy</span>\n</div>',
  );
});

test("formatting normalizes template literals whose first line starts at column 0", () => {
  const source = `<div class="flex flex-wrap items-center gap-2">
          <button class="bare">View logs</button>
          <button>Deploy</button>
        </div>`;
  deepStrictEqual(
    formatExampleHtml(source),
    '<div class="flex flex-wrap items-center gap-2">\n  <button class="bare">View logs</button>\n  <button>Deploy</button>\n</div>',
  );
});

test("formatting collapses runs of blank lines", () => {
  deepStrictEqual(
    formatExampleHtml("<div>\n\n\n\n  <p>One</p>\n\n\n</div>"),
    "<div>\n  <p>One</p>\n</div>",
  );
});

test("the tokenizer preserves every character of the markup", () => {
  const html =
    '<div class="panel">\n  <span>Deploy</span>\n</div>';
  deepStrictEqual(tokenizeHtml(html).map((token) => token.value).join(""), html);
});

test("the HTML tokenizer keeps .spin expressions verbatim", () => {
  const sfc = [
    `<script>`,
    `  const label = "{not markup}";`,
    `</script>`,
    `<style>div { color: red; }</style>`,
    `<div {...ctl.Root()} class={ctl.active() ? "on" : "off"}>`,
    `  <span>{ctl.label()}</span>`,
    `  <p>{items.map((item) => ({ id: item.id }))}</p>`,
    `</div>`,
  ].join("\n");
  const tokens = tokenizeHtml(sfc);
  deepStrictEqual(tokens.map((token) => token.value).join(""), sfc);
  deepStrictEqual(
    tokens.filter((token) => token.type === "expr").map((token) => token.value),
    [
      "{...ctl.Root()}",
      `{ctl.active() ? "on" : "off"}`,
      "{ctl.label()}",
      "{items.map((item) => ({ id: item.id }))}",
    ],
  );
});

test("the code tokenizer preserves every character of TS and JSON", () => {
  const ts =
    `import { spin } from "../../src/plugin/plugin.ts";\n// wire it\nspin.vite({ themes: {} });`;
  deepStrictEqual(
    tokenizeCode(ts, "ts").map((token) => token.value).join(""),
    ts,
  );
  const json = `{\n  "primary": { "$value": "#c8102e" },\n  "n": 4\n}`;
  deepStrictEqual(
    tokenizeCode(json, "json").map((token) => token.value).join(""),
    json,
  );
});

test("the code tokenizer names keywords, strings, and comments", () => {
  const tokens = tokenizeCode(`import x from "y"; // done`, "ts");
  const kinds = Object.fromEntries(
    tokens.map((token) => [token.value, token.type]),
  );
  deepStrictEqual(kinds["import"], "keyword");
  deepStrictEqual(kinds['"y"'], "code-string");
  deepStrictEqual(kinds["// done"], "comment");
  const json = tokenizeCode(`{ "a": 1 }`, "json");
  const jsonKinds = Object.fromEntries(
    json.map((token) => [token.value, token.type]),
  );
  deepStrictEqual(jsonKinds['"a"'], "attr");
  deepStrictEqual(jsonKinds["1"], "number");
});
