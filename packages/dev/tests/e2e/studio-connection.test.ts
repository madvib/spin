import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, test } from "bun:test";
import { chromium, type Browser } from "playwright-core";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { createServer } from "vite";
import { designLanguages } from "@spinjs/theme";
import { createSpinClient } from "../../src/api/index.ts";
import { spin } from "../../src/plugin/plugin.ts";
import {
  canonicalProjectRoot,
  listStudioSessionRecords,
  probeStudioSession,
} from "@spinjs/server";

const repo = resolve(import.meta.dir, "../../../..");
const cli = join(repo, "packages/dev/src/cli/main.ts");
const roots: string[] = [];
const browsers: Browser[] = [];
const viteServers: Array<Awaited<ReturnType<typeof createServer>>> = [];
const children: Array<ReturnType<typeof Bun.spawn>> = [];

async function freePort(): Promise<number> {
  const server = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: () => new Response("") });
  const port = server.port;
  server.stop(true);
  if (port === undefined) throw new Error("Bun did not bind a port");
  return port;
}

function envWith(xdg: string): Record<string, string> {
  const env: Record<string, string> = { XDG_RUNTIME_DIR: xdg };
  for (const [key, value] of Object.entries(process.env)) {
    if (typeof value === "string") env[key] = value;
  }
  return env;
}

async function waitFor<T>(
  label: string,
  check: () => Promise<T | undefined | false>,
  timeoutMs = 15_000,
): Promise<T> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const value = await check();
    if (value !== undefined && value !== false) return value;
    await new Promise((done) => setTimeout(done, 100));
  }
  throw new Error("timed out waiting for " + label);
}

async function fixture(): Promise<{ root: string; disk: string; doc: Record<string, unknown> }> {
  const root = await mkdtemp(join(tmpdir(), "spin-studio-connect-"));
  roots.push(root);
  await mkdir(join(root, "spin/sample"), { recursive: true });
  const doc = structuredClone(designLanguages.minimal) as unknown as Record<string, unknown>;
  const color = doc["color"] as Record<string, Record<string, unknown>>;
  color["primary"]!["$value"] = "#123456";
  const disk = JSON.stringify(doc, null, 2);
  await writeFile(join(root, "spin/sample/tokens.json"), disk);
  await writeFile(
    join(root, "package.json"),
    JSON.stringify({ name: "connect-app", private: true, type: "module" }),
  );
  await writeFile(join(root, "index.html"), "<!doctype html><html><body></body></html>");
  return { root, disk, doc };
}

function textOf(result: unknown): string {
  const content = (result as { content?: Array<{ type?: string; text?: string }> }).content;
  return content?.[0]?.text ?? "";
}

function jsonOf(result: unknown): Record<string, any> {
  return JSON.parse(textOf(result)) as Record<string, any>;
}

async function connectMcp(
  root: string,
  xdg: string,
): Promise<{ client: Client; close: () => Promise<void> }> {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [cli, "mcp", "--root", root],
    cwd: repo,
    env: envWith(xdg),
    stderr: "pipe",
  });
  const client = new Client({ name: "studio-connection-e2e", version: "0.0.0" });
  await client.connect(transport);
  return { client, close: () => client.close() };
}

async function startStudioCli(
  root: string,
  xdg: string,
  port: number,
): Promise<{ origin: string; stop: () => Promise<void> }> {
  const child = Bun.spawn(
    [process.execPath, cli, "studio", "--root", root, "--port", String(port)],
    { cwd: repo, env: envWith(xdg), stdout: "ignore", stderr: "ignore" },
  );
  children.push(child);
  const origin = "http://127.0.0.1:" + String(port);
  await waitFor("Studio CLI", async () => {
    try {
      const response = await fetch(origin + "/studio/");
      return response.ok ? true : false;
    } catch {
      return false;
    }
  });
  return {
    origin,
    stop: async () => {
      child.kill("SIGINT");
      await child.exited.catch(() => {});
    },
  };
}

async function openStudio(browser: Browser, url: string) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(url, { waitUntil: "networkidle", timeout: 30_000 });
  await page.waitForTimeout(500);
  return page;
}

let previousXdg: string | undefined;
let isolated = false;

async function isolateXdg(): Promise<string> {
  if (!isolated) {
    previousXdg = process.env["XDG_RUNTIME_DIR"];
    isolated = true;
  }
  const xdg = await mkdtemp(join(tmpdir(), "spin-connect-xdg-"));
  roots.push(xdg);
  process.env["XDG_RUNTIME_DIR"] = xdg;
  return xdg;
}

afterEach(async () => {
  for (const child of children.splice(0)) {
    try {
      child.kill("SIGKILL");
      await child.exited;
    } catch {
      // already gone
    }
  }
  for (const browser of browsers.splice(0)) await browser.close().catch(() => {});
  for (const server of viteServers.splice(0)) await server.close().catch(() => {});
  for (const root of roots.splice(0)) await import("node:fs/promises").then((fs) => fs.rm(root, { recursive: true, force: true }));
  if (isolated) {
    if (previousXdg === undefined) delete process.env["XDG_RUNTIME_DIR"];
    else process.env["XDG_RUNTIME_DIR"] = previousXdg;
    isolated = false;
    previousXdg = undefined;
  }
});

function modifiedDoc(
  doc: Record<string, unknown>,
  primary: string,
): string {
  const next = structuredClone(doc) as Record<string, unknown>;
  const color = next["color"] as Record<string, Record<string, unknown>>;
  color["primary"]!["$value"] = primary;
  return JSON.stringify(next, null, 2);
}

async function waitForActive(rpcUrl: string, expected: boolean): Promise<void> {
  const client = createSpinClient(rpcUrl);
  await waitFor("studioActive " + String(expected), async () => {
    try {
      const status = await client.overlay.status({});
      return status.studioActive === expected ? true : false;
    } catch {
      return false;
    }
  });
}

async function waitForDraftReview(page: Awaited<ReturnType<typeof openStudio>>): Promise<void> {
  await page.locator('[data-testid="draft-review"]').waitFor({ state: "visible", timeout: 15_000 });
  await page.locator('[data-testid="draft-review"]').click();
  await page.getByRole("button", { name: /Approve & Save/ }).waitFor({ state: "visible", timeout: 5_000 });
}

export {};

test("standalone Studio: late MCP attachment, draft approve/reject, close and port restart", async () => {
  const xdg = await isolateXdg();
  const { root, disk, doc } = await fixture();
  const tokenPath = join(root, "spin/sample/tokens.json");
  const mcp = await connectMcp(root, xdg);
  const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  browsers.push(browser);
  let studio: Awaited<ReturnType<typeof startStudioCli>> | undefined;
  let studio2: Awaited<ReturnType<typeof startStudioCli>> | undefined;
  try {
    const initialUtility = jsonOf(
      await mcp.client.callTool({ name: "utility", arguments: { theme: "sample" } }),
    );
    assert(Array.isArray(initialUtility.sections) && initialUtility.sections.length > 0);

    const refusedBefore = jsonOf(
      await mcp.client.callTool({
        name: "brand_draft",
        arguments: { brand: "sample", tokensJson: modifiedDoc(doc, "#0f766e") },
      }),
    );
    assert.match(String(refusedBefore.error), /Studio is not active for project/);
    assert(String(refusedBefore.error).includes("spin studio"));

    const port = await freePort();
    studio = await startStudioCli(root, xdg, port);
    const rpc = studio.origin + "/rpc";
    const page = await openStudio(browser, studio.origin + "/studio/");
    await waitForActive(rpc, true);
    const lifecycle = await page.context().newCDPSession(page);
    await lifecycle.send("Page.setWebLifecycleState", { state: "frozen" });
    await new Promise((done) => setTimeout(done, 750));
    assert.deepEqual((await createSpinClient(rpc).overlay.status({})).studioActive, true);
    await lifecycle.send("Page.setWebLifecycleState", { state: "active" });
    await lifecycle.detach();
    assert.deepEqual(
      await readFile(tokenPath, "utf8"),
      disk,
      "disk unchanged before draft",
    );

    const staged = jsonOf(
      await mcp.client.callTool({
        name: "brand_draft",
        arguments: { brand: "sample", tokensJson: modifiedDoc(doc, "#0f766e") },
      }),
    );
    assert.equal(staged.drafted, true);
    assert.equal(await readFile(tokenPath, "utf8"), disk);
    await waitForDraftReview(page);
    const reviewText = await page.locator("body").innerText();
    assert(reviewText.includes("#0f766e"), "draft preview shows the proposed primary");

    await page.getByRole("button", { name: /Approve & Save/ }).click();
    const approved = await waitFor("approved disk write", async () => {
      const text = await readFile(tokenPath, "utf8");
      return text.includes("#0f766e") ? text : undefined;
    });
    assert(approved !== disk);

    const rejected = jsonOf(
      await mcp.client.callTool({
        name: "brand_draft",
        arguments: { brand: "sample", tokensJson: modifiedDoc(doc, "#b91c1c") },
      }),
    );
    assert.equal(rejected.drafted, true);
    await waitForDraftReview(page);
    assert((await page.locator("body").innerText()).includes("#b91c1c"));
    await page.getByRole("button", { name: "Reject" }).click();
    await page.waitForTimeout(500);
    assert.equal(await readFile(tokenPath, "utf8"), approved);

    await page.close();
    await waitForActive(rpc, false);
    const refusedAfterClose = jsonOf(
      await mcp.client.callTool({
        name: "brand_draft",
        arguments: { brand: "sample", tokensJson: modifiedDoc(doc, "#7c3aed") },
      }),
    );
    assert.match(String(refusedAfterClose.error), /Studio is not active for project/);
    assert(String(refusedAfterClose.error).includes(root));
    assert.equal(await readFile(tokenPath, "utf8"), approved);

    await studio.stop();
    studio = undefined;
    await waitFor("old Studio record removed", async () => {
      const records = await listStudioSessionRecords();
      return records.length === 0 ? true : false;
    });

    const port2 = await freePort();
    studio2 = await startStudioCli(root, xdg, port2);
    const rpc2 = studio2.origin + "/rpc";
    const page2 = await openStudio(browser, studio2.origin + "/studio/");
    await waitForActive(rpc2, true);
    const reattached = jsonOf(
      await mcp.client.callTool({
        name: "brand_draft",
        arguments: { brand: "sample", tokensJson: modifiedDoc(doc, "#7c3aed") },
      }),
    );
    assert.equal(reattached.drafted, true);
    await waitForDraftReview(page2);
    await page2.getByRole("button", { name: /Approve & Save/ }).click();
    await waitFor("approved disk write after restart", async () => {
      const text = await readFile(tokenPath, "utf8");
      return text.includes("#7c3aed") ? text : undefined;
    });
    await page2.close();
    await studio2.stop();
    studio2 = undefined;
    await waitFor("restarted record removed", async () => {
      const records = await listStudioSessionRecords();
      return records.length === 0 ? true : false;
    });
  } finally {
    await mcp.close();
    if (studio !== undefined) await studio.stop();
    if (studio2 !== undefined) await studio2.stop();
  }
}, 180_000);

test("Vite plugin Studio with custom apiBase discovers, stages, approves and cleans up", async () => {
  const xdg = await isolateXdg();
  const { root, disk, doc } = await fixture();
  const tokenPath = join(root, "spin/sample/tokens.json");
  const mcp = await connectMcp(root, xdg);
  const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  browsers.push(browser);
  try {
    const server = await createServer({
      root,
      configFile: false,
      logLevel: "silent",
      plugins: [
        spin.vite({
          apiBase: "/custom",
          themes: { minimal: designLanguages.minimal },
        }),
      ],
      server: { host: "127.0.0.1", port: 0 },
    });
    viteServers.push(server);
    await server.listen();
    const address = server.httpServer?.address();
    assert(address !== null && address !== undefined && typeof address !== "string");
    const origin = "http://127.0.0.1:" + String(address.port);
    const rpc = origin + "/custom/rpc";
    const record = await waitFor("Vite session registration", async () => {
      const records = await listStudioSessionRecords();
      return records.find((entry) => entry.projectRoot === canonicalProjectRoot(root));
    });
    assert.equal(record.rpcUrl, rpc);
    const probed = await probeStudioSession(record);
    assert.equal(probed.ok, true);
    if (probed.ok) {
      assert.equal(probed.identity.projectRoot, canonicalProjectRoot(root));
    }

    const page = await openStudio(browser, origin + "/custom/studio/");
    await waitForActive(rpc, true);
    const utility = jsonOf(
      await mcp.client.callTool({ name: "utility", arguments: { theme: "sample" } }),
    );
    assert(Array.isArray(utility.sections) && utility.sections.length > 0);
    const staged = jsonOf(
      await mcp.client.callTool({
        name: "brand_draft",
        arguments: { brand: "sample", tokensJson: modifiedDoc(doc, "#0f766e") },
      }),
    );
    assert.equal(staged.drafted, true);
    assert.equal(await readFile(tokenPath, "utf8"), disk);
    await waitForDraftReview(page);
    assert((await page.locator("body").innerText()).includes("#0f766e"));
    await page.getByRole("button", { name: /Approve & Save/ }).click();
    const approved = await waitFor("plugin draft approval", async () => {
      const text = await readFile(tokenPath, "utf8");
      return text.includes("#0f766e") ? text : undefined;
    });
    assert(approved !== disk);

    await page.close();
    await waitForActive(rpc, false);
    const refused = jsonOf(
      await mcp.client.callTool({
        name: "brand_draft",
        arguments: { brand: "sample", tokensJson: modifiedDoc(doc, "#b91c1c") },
      }),
    );
    assert.match(String(refused.error), /Studio is not active for project/);
    assert(String(refused.error).includes(root));
    assert.equal(await readFile(tokenPath, "utf8"), approved);

    await server.close();
    viteServers.splice(viteServers.indexOf(server), 1);
    await waitFor("plugin record removal", async () => {
      const records = await listStudioSessionRecords();
      return records.length === 0 ? true : false;
    });

    const restarted = await createServer({
      root,
      configFile: false,
      logLevel: "silent",
      plugins: [
        spin.vite({
          apiBase: "/custom",
          themes: { minimal: designLanguages.minimal },
        }),
      ],
      server: { host: "127.0.0.1", port: 0 },
    });
    viteServers.push(restarted);
    await restarted.listen();
    const restartedAddress = restarted.httpServer?.address();
    assert(restartedAddress !== null && restartedAddress !== undefined && typeof restartedAddress !== "string");
    const restartedRecord = await waitFor("Vite restart registration", async () => {
      const records = await listStudioSessionRecords();
      return records.find((entry) => entry.projectRoot === canonicalProjectRoot(root));
    });
    assert.equal(
      restartedRecord.rpcUrl,
      "http://127.0.0.1:" + String(restartedAddress.port) + "/custom/rpc",
    );
    const restartedPage = await openStudio(
      browser,
      "http://127.0.0.1:" + String(restartedAddress.port) + "/custom/studio/",
    );
    await waitForActive(restartedRecord.rpcUrl, true);
    const restartedDraft = jsonOf(
      await mcp.client.callTool({
        name: "brand_draft",
        arguments: { brand: "sample", tokensJson: modifiedDoc(doc, "#7c3aed") },
      }),
    );
    assert.equal(restartedDraft.drafted, true);
    await waitForDraftReview(restartedPage);
    await restartedPage.getByRole("button", { name: "Reject" }).click();
    await restartedPage.waitForTimeout(300);
    await restartedPage.close();
    await restarted.close();
    viteServers.splice(viteServers.indexOf(restarted), 1);
    await waitFor("Vite restarted record removal", async () => {
      const records = await listStudioSessionRecords();
      return records.length === 0 ? true : false;
    });
  } finally {
    await mcp.close();
  }
}, 180_000);

