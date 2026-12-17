/** The workbench Setup panel cancels a live setup session without writing files. */

import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "bun:test";
import { withPage } from "./harness.ts";
import { startDaemon } from "../../../packages/server/src/daemon.ts";
import { endSetupSession, startSetupSession } from "../../../packages/server/src/project/index.ts";
import { createSpinApp } from "../../../packages/dev/src/api/index.ts";

const studioDir = resolve(import.meta.dir, "../dist");

async function fixture(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "spin-workbench-setup-"));
  await mkdir(join(dir, "packages/app/src"), { recursive: true });
  await writeFile(
    join(dir, "package.json"),
    JSON.stringify({ name: "studio-workspace", private: true, workspaces: ["packages/*"] }, null, 2),
  );
  await writeFile(
    join(dir, "packages/app/package.json"),
    JSON.stringify(
      {
        name: "studio-app",
        private: true,
        type: "module",
        scripts: { build: "vite build" },
        dependencies: { vite: "^8.0.0" },
      },
      null,
      2,
    ),
  );
  await writeFile(
    join(dir, "packages/app/index.html"),
    '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>',
  );
  await writeFile(join(dir, "packages/app/src/main.ts"), "console.log('app');\n");
  return dir;
}

async function there(path: string): Promise<boolean> {
  return await stat(path).then(() => true).catch(() => false);
}

test("the workbench setup panel inspects a workspace and cancels without writing", async () => {
  const root = await fixture();
  const session = await startSetupSession(root);
  const daemon = await startDaemon({
    root,
    app: createSpinApp({ root, base: "/rpc", studioDir }),
    port: 0,
  });
  const url = new URL(
    `/studio/?library&cap=${encodeURIComponent(session.capability)}`,
    daemon.url,
  ).toString();
  try {
    await withPage(async (studioPage) => {
      const p = studioPage.page;
      await p.goto(url, { waitUntil: "networkidle", timeout: 30_000 });
      await p.getByRole("button", { name: "Create a design system package" }).waitFor({
        state: "visible",
        timeout: 15_000,
      });
      assert.equal(await p.getByLabel("Location").inputValue(), ".");
      assert.equal(await there(join(root, "packages/app/spin")), false);

      // The design step proves the preview procedures answer through spinRpc.
      await p.getByRole("button", { name: "Continue" }).click();
      await p.getByLabel("Design system name").waitFor({ timeout: 15_000 });
      await p.getByText("Live preview").waitFor({ timeout: 15_000 });

      await p.getByRole("button", { name: "Cancel" }).first().click();
      await p
        .getByRole("heading", { name: "Set up your design system" })
        .waitFor({ state: "detached", timeout: 10_000 });
      await p.waitForTimeout(300);

      assert.equal(await there(join(root, "packages/app/spin")), false);
      assert.equal(await there(join(root, "spin")), false);
    });
  } finally {
    daemon.close();
    endSetupSession();
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);
