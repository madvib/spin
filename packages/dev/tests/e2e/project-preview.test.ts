import { test } from "bun:test";
import { strict as assert } from "node:assert";
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium, type Browser } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { designLanguages } from "@spinjs/theme";
import { spin } from "../../src/plugin/plugin.ts";

const repo = resolve(import.meta.dir, "../../../..");

/** The rgb() computed value for a #rrggbb theme leaf. */
function rgbOf(hex: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  assert(m !== null, `expected a hex color, got ${hex}`);
  const n = parseInt(m[1]!, 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

function leafAt(doc: unknown, path: readonly string[]): string {
  let node: unknown = doc;
  for (const part of path) {
    assert(node !== null && typeof node === "object" && part in (node as object), `theme leaf ${path.join(".")} missing`);
    node = (node as Record<string, unknown>)[part];
  }
  const value = (node as { $value?: unknown }).$value;
  assert(typeof value === "string", `theme leaf ${path.join(".")} is not a string value`);
  return value;
}

/**
 * The one proof, through a real dev host: an explicit adopted subset, a
 * shipped primitive overridden in project source, and a real project
 * `.spin` tag — inventoried by the project scope, styled by the
 * override's own declaration, and driven live in the isolated preview
 * stage the host pipeline serves (`/__spin/preview/`).
 */
test("the host preview stage mounts the project's tag, override, and subset", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-project-preview-"));
  let server: ViteDevServer | undefined;
  let browser: Browser | undefined;
  try {
    const editorial = designLanguages["editorial"]!;
    const write = async (rel: string, text: string) => {
      const file = join(root, rel);
      await mkdir(join(file, ".."), { recursive: true });
      await writeFile(file, text);
    };
    await write(
      "package.json",
      JSON.stringify({ name: "project-preview-check", type: "module" }),
    );
    await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
    await mkdir(join(root, "upstream/components"), { recursive: true });
    await write("spin/brand/tokens.json", JSON.stringify(editorial));
    await write(
      "spin.ts",
      [
        'import { join } from "node:path";',
        'import brand from "./spin/brand/tokens.json" with { type: "json" };',
        "export default {",
        "  themes: { brand },",
        '  brand: "brand",',
        '  prefix: "project-preview-check",',
        '  componentsDirs: [join(import.meta.dirname, "upstream/components"), join(import.meta.dirname, "spin/components")],',
        '  primitivesDirs: [join(import.meta.dirname, "upstream/primitives"), join(import.meta.dirname, "spin/primitives")],',
        "};",
        "",
      ].join("\n"),
    );
    // Explicit subset: alert adopted and overridden; badge not adopted.
    await write(
      "spin/primitives/index.ts",
      'export { alert, field, hide, label, panel } from "@spinjs/runtime/primitives";\n',
    );
    await write(
      "spin/primitives/alert.primitive.ts",
      [
        'import { definePrimitive } from "@spinjs/spinnaret/runtime";',
        'import { tokens } from "@spinjs/theme/tokens";',
        'export const alert = definePrimitive("alert", {',
        '  base: { display: "block" },',
        '  variants: { tone: { danger: { backgroundColor: tokens.color.accent } } },',
        "});",
        "",
      ].join("\n"),
    );
    await write(
      "upstream/primitives/alert.primitive.ts",
      [
        'import { definePrimitive } from "@spinjs/spinnaret/runtime";',
        'import { tokens } from "@spinjs/theme/tokens";',
        'export const alert = definePrimitive("alert", {',
        '  base: { display: "block" },',
        '  variants: { tone: { danger: { backgroundColor: tokens.color.surface } } },',
        "});",
        "",
      ].join("\n"),
    );
    await write(
      "upstream/primitives/button.primitive.ts",
      [
        'import { definePrimitive } from "@spinjs/spinnaret/runtime";',
        'export const button = definePrimitive("button", {',
        '  base: { display: "block" },',
        '  variants: { tone: { ghost: {}, primary: {} }, size: { sm: {}, md: {} } },',
        "});",
        "",
      ].join("\n"),
    );
    const selectSource = await readFile(
      join(repo, "packages/runtime/src/select/examples/basic.spin"),
      "utf8",
    );
    await write("spin/components/select/basic.spin", selectSource);
    await write("upstream/components/notice.spin", `<script>
import { alert } from "brand-ui/primitives";
const appearance = alert({ tone: "danger" });
</script>
<p class={appearance}>Review the release</p>`);
    await write(
      "src/main.ts",
      [
        'import { alert } from "brand-ui/primitives";',
        // The spent call the host sheet carries; the stage specimen spends
        // the same selection through the project's definitions.
        'export const specimenClass = alert({ tone: "danger" });',
        'import "brand-ui/styles.css";',
        'import "brand-ui/components";',
        "",
      ].join("\n"),
    );
    await write(
      "index.html",
      '<!doctype html>\n<html lang="en" data-theme="brand" data-mode="light"><body><script type="module" src="/src/main.ts"></script></body></html>\n',
    );

    server = await createServer({
      root,
      configFile: false,
      logLevel: "silent",
      plugins: [spin.vite()],
      server: { host: "127.0.0.1", port: 0 },
    });
    await server.listen();
    const address = server.httpServer?.address();
    assert(address !== null && typeof address === "object");
    const origin = `http://127.0.0.1:${address.port}`;

    browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    const page = await browser.newPage();
    page.setDefaultTimeout(15_000);
    const pageLog: string[] = [];
    page.on("console", (msg) => pageLog.push(`console:${msg.type()}:${msg.text()}`));
    page.on("pageerror", (err) => pageLog.push(`pageerror:${err.message}`));
    page.on("requestfailed", (req) =>
      pageLog.push(`requestfailed:${req.url()}:${req.failure()?.errorText ?? ""}`),
    );
    page.on("response", (res) => {
      if (res.status() >= 400) pageLog.push(`response:${res.status()}:${res.url()}`);
    });
    const preview = (tag: string) => `${origin}/__spin/preview/?theme=brand&mode=light&tag=${tag}`;
    await page.goto(preview("project-preview-check-notice"));
    const notice = page.getByText("Review the release", { exact: true });
    try {
      await notice.waitFor();
    } catch {
      assert.fail(`upstream notice did not mount\n${pageLog.join("\n")}\n${await page.content()}`);
    }
    assert.equal(
      await notice.evaluate((el) => getComputedStyle(el).backgroundColor),
      rgbOf(leafAt(editorial, ["color", "accent"])),
    );

    await page.goto(preview("project-preview-check-select-basic"));
    const trigger = page.getByRole("combobox", { name: /Fruit/ });
    await trigger.click();
    await page.getByRole("option", { name: "Apple" }).click();
    assert.equal(await trigger.innerText(), "Apple");
  } finally {
    await browser?.close();
    await server?.close();
    await rm(root, { recursive: true, force: true });
  }
}, 180_000);
