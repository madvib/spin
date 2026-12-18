import { test } from "bun:test";
import assert from "node:assert/strict";
import { createServer, type Plugin } from "vite";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { docsConfig } from "../../docs/vite.config.ts";
import { launchBrowser } from "./studio.ts";
import { exerciseFeedback } from "./exercise-feedback.ts";
import { createInProcessSpinClient, mountSpinApp } from "@spinjs/dev/api";

test("send an annotation, then list and resolve it in the Inbox panel", async () => {
  const inbox = await mkdtemp(resolve(tmpdir(), "spin-inbox-"));
  const config = await docsConfig({ command: "serve", mode: "workbench" }, inbox);
  // The docs workbench harness mounts the workbench middleware but not the RPC
  // beside it; the Inbox speaks to the same issues store over oRPC, so mount it.
  const rpc: Plugin = {
    name: "inbox-rpc",
    configureServer(server) {
      mountSpinApp(inbox, { base: "/__spin/rpc" })({ server, root: inbox });
    },
  };
  const server = await createServer({
    ...config,
    configFile: false,
    root: resolve(import.meta.dir, "../../docs"),
    mode: "workbench",
    server: { host: "127.0.0.1", port: 0 },
    plugins: [...(config.plugins ?? []), rpc],
    logLevel: "error",
  });
  const browser = await launchBrowser();
  try {
    await server.listen();
    const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
    page.setDefaultTimeout(10_000);
    page.on("pageerror", (error) => console.error(error));
    await page.goto(server.resolvedUrls!.local[0]!, { waitUntil: "domcontentloaded" });
    await exerciseFeedback(page, inbox);

    const { issues } = await createInProcessSpinClient().issues.list({ root: inbox });
    assert.equal(issues.length, 1);
    const issue = issues[0]!;

    const dock = page.getByRole("group", { name: "Spin Studio" });
    const inboxButton = dock.getByRole("button", { name: /^Inbox/ });
    assert.equal(await inboxButton.getAttribute("aria-label"), "Inbox, 1 open");
    await inboxButton.click();

    const panel = page.getByRole("region", { name: "Inbox" });
    await panel.getByText(issue.title, { exact: true }).waitFor();
    await panel.getByRole("listitem").first().getByRole("button").click();

    const detail = panel.getByRole("region", { name: "Issue details" });
    await detail.getByText("open", { exact: true }).waitFor();
    const screenshot = detail.getByRole("img", { name: "Annotation screenshot" });
    const src = await screenshot.getAttribute("src");
    assert.ok(src);
    const evidence = new URL(src, page.url());
    // The docs harness's workbench middleware shadows this sibling route, so
    // the API test proves the bytes; here the panel's wiring is what is checked.
    assert.equal(evidence.pathname, "/__spin/workbench/issue-image");
    assert.equal(evidence.searchParams.get("id"), issue.id);

    await detail.getByRole("button", { name: "Resolve" }).click();
    await detail.getByText("resolved", { exact: true }).waitFor();
    await dock.getByRole("button", { name: "Inbox, 0 open" }).waitFor();

    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
    assert.equal(
      await inboxButton.evaluate((node) => node === node.getRootNode().activeElement),
      true,
    );
  } finally {
    await browser.close();
    await server.close();
    await rm(inbox, { recursive: true, force: true });
  }
}, 90_000);
