/** Brand basics in the workbench: list, create, and seat against a real daemon. */

import assert from "node:assert/strict";
import { mkdtemp, rm, stat, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "bun:test";
import { withPage } from "./harness.ts";
import { startDaemon, type Daemon } from "../../../packages/server/src/daemon.ts";
import { clearIntegrationCache, initProject } from "../../../packages/server/src/project/index.ts";
import { createSpinApp } from "../../../packages/dev/src/api/index.ts";

const repo = resolve(import.meta.dir, "../../..");
const studioDir = resolve(import.meta.dir, "../dist");

test("the Brands panel lists, creates, and seats a brand", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-studio-brands-"));
  let daemon: Daemon | undefined;
  try {
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({ name: "studio-brands", private: true, type: "module" }),
    );
    const made = await initProject({
      root,
      name: "daylight",
      language: "minimal",
      bundler: "vite",
    });
    assert.equal(made.error, null);
    await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");

    daemon = await startDaemon({
      root,
      app: createSpinApp({ root, base: "/rpc", studioDir }),
      port: 0,
    });

    await withPage(async (studio) => {
      const page = studio.page;
      await page.goto(new URL("/studio/?library", daemon!.url).toString(), {
        waitUntil: "networkidle",
        timeout: 30_000,
      });
      await page.getByRole("button", { name: "Brands" }).click();

      const panel = page.getByRole("region", { name: "Brands" });
      await panel.getByText("daylight", { exact: true }).waitFor({ timeout: 15_000 });

      await panel.getByLabel("Brand name").fill("amber");
      await panel.getByRole("button", { name: "Create brand" }).click();

      const amber = panel.getByRole("listitem").filter({ hasText: "amber" });
      await amber.waitFor({ timeout: 15_000 });
      assert.equal((await stat(join(root, "spin/amber"))).isDirectory(), true);

      await amber.getByRole("button", { name: "Seat", exact: true }).click();
      const active = amber.getByTestId("active-brand");
      await active.waitFor();
      assert.equal(await active.getAttribute("data-brand"), "amber");
    });
  } finally {
    daemon?.close();
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);
