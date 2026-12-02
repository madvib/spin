import { test } from "bun:test";
import { strict as assert } from "node:assert";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium, type Browser } from "playwright-core";
import { transformMarkup } from "../../src/compiler/transform.ts";
import { step } from "../harness.ts";

const SOURCE = `<script lang="ts">
import { tooltip } from "@spinjs/components/tooltip";

const ctl = tooltip();
</script>
<button id="quoted" {...ctl.Trigger({ base: "secondary s-sm" })}>Hover me</button>
<button id="escaped" {...ctl.Trigger({ base: "say \\"hi\\" s-sm" })}>Escaped</button>
<button id="interp" {...ctl.Trigger({ base: \`pre s-sm \${ctl.open ? "on" : "off"} post\` })}>Interp</button>
<tooltip {...ctl.Content({ base: "fixed m-0 max-w-[16rem]" })}>
  A plain hint on a short clock.
</tooltip>`;

test("emitted scope reads keep quoted words verbatim in a real browser", async () => {
  const dir = await mkdtemp(join(import.meta.dirname, "tmp-literals-"));
  let browser: Browser | undefined;
  let server: Bun.Server<unknown> | undefined;
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const failedRequests: string[] = [];
  try {
    await step("compile", async () => {
      const compiled = transformMarkup(SOURCE, {
        id: "/virtual/literal-tokens.spin?spin-component",
        tag: "literal-tokens",
        actions: { imports: "", entries: [] },
      });
      await writeFile(join(dir, "fixture.js"), compiled);
    });

    await step("bundle", async () => {
      const result = await Bun.build({
        entrypoints: [join(dir, "fixture.js")],
        target: "browser",
        format: "esm",
      });
      assert.equal(result.success, true, `bundle failed: ${result.logs.join("\n")}`);
      const emitted = result.outputs.find((o) => o.path.endsWith(".js"));
      assert.ok(
        emitted,
        `no js bundle emitted (got ${result.outputs.map((o) => o.path).join(", ")})`,
      );
      const inline = (await emitted.text()).replace(/<\/script/gi, "<\\/script");

      await writeFile(
        join(dir, "index.html"),
        `<!doctype html><html><head><meta charset="utf-8"></head><body><literal-tokens></literal-tokens><script type="module">${inline}</script></body></html>\n`,
      );
    });

    const url = await step("serve", async () => {
      server = Bun.serve({
        port: 0,
        hostname: "127.0.0.1",
        fetch() {
          return new Response(Bun.file(join(dir, "index.html")), {
            headers: { "content-type": "text/html" },
          });
        },
      });
      return `http://127.0.0.1:${server.port}/`;
    });

    await step("assert rendered classes", async () => {
      browser = await chromium.launch({
        args: ["--no-sandbox", "--disable-dev-shm-usage"],
      });
      const page = await browser.newPage();
      page.on("pageerror", (err) => pageErrors.push(String(err)));
      page.on("console", (msg) => {
        if (msg.type() === "error" || msg.type() === "warning") {
          consoleErrors.push(`${msg.type()}: ${msg.text()}`);
        }
      });
      page.on("requestfailed", (req) => {
        failedRequests.push(`${req.url()} ${req.failure()?.errorText ?? ""}`);
      });
      await page.goto(url, { waitUntil: "load" });
      try {
        await page.waitForFunction(
          () => window.customElements.get("literal-tokens") !== undefined,
          undefined,
          { timeout: 10000 },
        );
      } catch {
        assert.fail(
          `literal-tokens never upgraded; pageerrors=${JSON.stringify(pageErrors)} console=${JSON.stringify(consoleErrors)} failedRequests=${JSON.stringify(failedRequests)}`,
        );
      }

      const quoted = page.locator("literal-tokens button", { hasText: "Hover me" });
      assert.equal(await quoted.textContent(), "Hover me");
      const quotedTokens = ((await quoted.getAttribute("class")) ?? "").split(/\s+/);
      assert.ok(quotedTokens.includes("secondary"));
      assert.ok(quotedTokens.includes("s-sm"));

      const escaped = page.locator("literal-tokens button", { hasText: "Escaped" });
      assert.equal(await escaped.textContent(), "Escaped");
      assert.equal(await escaped.getAttribute("class"), 'say "hi" s-sm');

      const interp = page.locator("literal-tokens button", { hasText: "Interp" });
      assert.equal(await interp.textContent(), "Interp");
      assert.equal(await interp.getAttribute("class"), "pre s-sm off post");
    });
  } finally {
    await browser?.close();
    server?.stop();
    await rm(dir, { recursive: true, force: true });
  }
});
