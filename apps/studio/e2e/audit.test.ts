import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  AUDIT_GLOBAL,
  auditInstallScript,
  type AuditResult,
  type CheckConfig,
  runCheck,
} from "@spin/check";
import { test, withPage } from "./harness.ts";

test("the visual harness reports a page that never becomes ready", async () => {
  const out = await mkdtemp(join(tmpdir(), "spin-visual-readiness-"));
  const server = Bun.serve({
    port: 0,
    fetch() {
      return new Response(
        '<!doctype html><html><body><main><h1>Ready</h1><p>A complete page whose application never reports visual readiness.</p></main></body></html>',
        { headers: { "content-type": "text/html" } },
      );
    },
  });
  const messages: string[] = [];
  const log = console.log;
  console.log = (...args: unknown[]) => messages.push(args.map(String).join(" "));
  const config: CheckConfig = {
    baseDir: out,
    defaultUrl: `http://127.0.0.1:${server.port}`,
    routes: () => [{ hash: "/", path: "/never-ready", expectHeading: "Ready" }],
    themes: ["minimal"],
    modesFor: () => ["light"],
    hoverSelector: null,
    stateScope: null,
    outDir: out,
    baseline: null,
    errorText: [],
    page: {
      renderReady: () => location.pathname !== "/never-ready",
      pageState: () => ({
        heading: document.querySelector("h1")?.textContent ?? null,
        text: document.body.textContent ?? "",
        theme: document.documentElement.dataset.theme ?? null,
        mode: document.documentElement.dataset.mode ?? null,
      }),
      seedTheme: () => {},
      geometryClaimsFor: () => [],
      geometryAudit: () => [],
    },
  };
  try {
    const code = await runCheck(config, [
      "--no-hover",
      "--no-state-contrast",
      "--no-baseline",
    ]);
    assert.equal(code, 1, "an unready page fails the visual check");
    assert(
      messages.some((message) => message.includes("render readiness")),
      `the report names the readiness failure: ${messages.join("\n")}`,
    );
  } finally {
    console.log = log;
    server.stop(true);
    await rm(out, { recursive: true, force: true });
  }
}, 60_000);

test("contrast ignores direct text inside closed details until they open", async () => {
  await withPage(async (studio) => {
    await studio.page.evaluate((source) => {
      const script = document.createElement("script");
      script.textContent = source;
      document.head.append(script);
      script.remove();
    }, auditInstallScript());
    await studio.page.setContent(`
      <style>details, p { color: white; background: black; }</style>
      <p>visible</p>
      <details>direct text<summary></summary></details>
    `);
    const measure = () => studio.page.evaluate((global) => {
      const audit = (globalThis as unknown as Record<
        string,
        (options: { minContrast: number; strobeMs: number }) => AuditResult
      >)[global]!;
      return audit({ minContrast: 4.5, strobeMs: 250 });
    }, AUDIT_GLOBAL);

    assert.equal(
      (await measure()).measured,
      1,
      "closed details hide their direct text as well as their elements",
    );
    await studio.page.locator("summary").click();
    assert.equal(
      (await measure()).measured,
      2,
      "opening details exposes its direct text",
    );
  });
});

test("contrast measures closed details only after they open", async () => {
  await withPage(async (studio) => {
    await studio.page.evaluate((source) => {
      const script = document.createElement("script");
      script.textContent = source;
      document.head.append(script);
      script.remove();
    }, auditInstallScript());
    await studio.page.setContent(`
      <style>p { color: white; background: black; }</style>
      <p>visible</p>
      <details><summary></summary><p>inside</p></details>
    `);
    const measure = () => studio.page.evaluate((global) => {
      const audit = (globalThis as unknown as Record<
        string,
        (options: { minContrast: number; strobeMs: number }) => AuditResult
      >)[global]!;
      return audit({ minContrast: 4.5, strobeMs: 250 });
    }, AUDIT_GLOBAL);

    assert.equal(
      (await measure()).measured,
      1,
      "closed details contribute no painted text",
    );
    await studio.page.locator("summary").click();
    assert.equal(
      (await measure()).measured,
      2,
      "opening details exposes its text to the contrast audit",
    );
  });
});
