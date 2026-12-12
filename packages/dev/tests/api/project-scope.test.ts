import assert, { deepStrictEqual } from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Daemon, startDaemon } from "@spinjs/server/daemon";
import { createSpinClient, type SpinClient, createSpinApp } from "../../src/api/index.ts";

/**
 * The project scope: what this project actually adopted and authored —
 * not the shipped library. One written project: an upstream DS dir it
 * extends by value, an explicit primitive subset, a vendored alert
 * override with a declaration no shipped alert carries, and a real
 * `.spin` in each components dir.
 */
describe("project-scoped components", () => {
  let dir: string;
  let daemon: Daemon;
  let client: SpinClient;

  before(async () => {
    dir = mkdtempSync(join(tmpdir(), "spin-project-scope-"));
    const write = (rel: string, text: string) => {
      const file = join(dir, rel);
      mkdirSync(join(file, ".."), { recursive: true });
      writeFileSync(file, text);
    };
    write("package.json", JSON.stringify({ name: "@acme/shopfront" }));
    write("upstream/components/upstream-chip.spin", "<div>up</div>\n");
    write(
      "upstream/primitives/button.primitive.ts",
      'import { definePrimitive } from "@spinjs/spinnaret/runtime";\n' +
        'export const button = definePrimitive("button", { base: { display: "block" } });\n',
    );
    write("spin/components/widget.spin", "<div>widget</div>\n");
    write(
      "spin/primitives/index.ts",
      'export { button } from "@spinjs/components/primitives";\n',
    );
    write(
      "spin/primitives/alert.primitive.ts",
      'import { definePrimitive } from "@spinjs/spinnaret/runtime";\n' +
        'import { tokens } from "@spinjs/theme/tokens";\n' +
        'export const alert = definePrimitive("alert", {\n' +
        '  base: { display: "block" },\n' +
        '  variants: { tone: { danger: { backgroundColor: tokens.color.accent } } },\n' +
        "});\n",
    );
    write(
      "spin/primitives/button.primitive.ts",
      'import { definePrimitive } from "@spinjs/spinnaret/runtime";\n' +
        'export const button = definePrimitive("button", { base: { display: "flex" } });\n',
    );
    write(
      "spin.ts",
      [
        'import { join } from "node:path";',
        "export default {",
        '  themes: { brand: { color: { accent: { $type: "color", $value: "#010203" } } } },',
        '  prefix: "shopfront",',
        '  componentsDirs: [join(import.meta.dirname, "upstream/components"), join(import.meta.dirname, "spin/components")],',
        '  primitivesDirs: [join(import.meta.dirname, "upstream/primitives"), join(import.meta.dirname, "spin/primitives")],',
        "};",
        "",
      ].join("\n"),
    );
    daemon = await startDaemon({ root: dir, app: createSpinApp({ root: dir, base: "/rpc" }), port: 0 });
    client = createSpinClient(daemon.url);
  });

  after(async () => {
    daemon.close();
    rmSync(dir, { recursive: true, force: true });
  });

  it("lists only the adopted subset and the project's own .spin tags", async () => {
    const listed = await client.components.list({ scope: "project" });
    const css = listed.filter((c) => c.kind === "css");
    deepStrictEqual(css.map((c) => c.name).sort(), ["alert", "button", "button"]);
    for (const row of css) {
      if (row.kind !== "css") continue;
      deepStrictEqual(row.source, "project");
    }
    const winner = css.find((c) => c.kind === "css" && c.file === "spin/primitives/button.primitive.ts");
    const shadowed = css.find((c) => c.kind === "css" && c.file === "upstream/primitives/button.primitive.ts");
    assert(winner !== undefined && winner.kind === "css");
    assert(shadowed !== undefined && shadowed.kind === "css");
    deepStrictEqual([winner.active, winner.origin], [true, "copied"]);
    deepStrictEqual([shadowed.active, shadowed.shadowedBy], [false, "spin/primitives/button.primitive.ts"]);
    const alert = css.find((c) => c.kind === "css" && c.name === "alert");
    assert(alert !== undefined && alert.kind === "css");
    deepStrictEqual([alert.active, alert.origin], [true, "copied"]);
    const spin = listed.filter((c) => c.kind === "spin");
    deepStrictEqual(
      spin.map((c) => c.tags[0]).sort(),
      ["shopfront-upstream-chip", "shopfront-widget"],
    );
  });

  it("keeps the default library list intact, badge available but not adopted", async () => {
    const listed = await client.components.list({});
    const badge = listed.find((c) => c.kind === "css" && c.name === "badge");
    assert(badge !== undefined && badge.kind === "css", "badge is in the library list");
    deepStrictEqual(badge.active, false);
    const tree = listed.find((c) => c.kind === "spin" && c.name === "tree-view");
    assert(tree !== undefined, "stock machines remain in the library list");
  });

  it("answers the alert contract from the vendored source, not the shipped one", async () => {
    const result = await client.components.contract({ name: "alert", scope: "project" });
    assert(!("error" in result), JSON.stringify(result));
    if ("error" in result || result.kind !== "css") return;
    deepStrictEqual(result.file, "spin/primitives/alert.primitive.ts");
    deepStrictEqual(result.origin, "copied");
    deepStrictEqual(result.variants, ["tone: danger"]);
    deepStrictEqual(result.reads, ["--color-accent"]);
  });

  it("refuses a bare duplicate name and answers when the file is named", async () => {
    const refused = await client.components.contract({ name: "button", scope: "project" });
    assert("error" in refused, "button is defined in two dirs; a bare name is ambiguous");
    if (!("error" in refused)) return;
    assert.match(refused.error, /spin\/primitives\/button\.primitive\.ts/);
    assert.match(refused.error, /upstream\/primitives\/button\.primitive\.ts/);

    const answered = await client.components.contract({
      name: "button",
      scope: "project",
      file: "spin/primitives/button.primitive.ts",
    });
    assert(!("error" in answered), JSON.stringify(answered));
    if ("error" in answered || answered.kind !== "css") return;
    deepStrictEqual(answered.file, "spin/primitives/button.primitive.ts");
  });

  it("compiles the specimen from the project's definitions", async () => {
    const out = await client.components.specimen({
      name: "alert",
      source: '<div class={alert({ tone: "danger" })}></div>',
    });
    deepStrictEqual(out.mode, "project");
    assert(
      out.css.includes(".alert--tone-danger{background-color:var(--color-accent)}"),
      `override declaration missing:\n${out.css}`,
    );
    assert(
      out.files.some((f) => f.endsWith("spin/primitives/alert.primitive.ts")),
      "the vendored file is in the compile set",
    );
  });
});
