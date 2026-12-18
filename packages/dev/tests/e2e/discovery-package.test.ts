import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { test } from "bun:test";
import { chromium } from "playwright-core";
import { build } from "vite";
import {
  applySetup,
  clearIntegrationCache,
  copyTheme,
  planSetup,
  writeTheme,
} from "@spinjs/server/project";
import { spin } from "../../src/plugin/plugin.ts";

async function run(cwd: string, argv: string[]): Promise<string> {
  const child = Bun.spawn(argv, { cwd, stdout: "pipe", stderr: "pipe" });
  const [exit, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ]);
  const output = stdout + stderr;
  assert.equal(exit, 0, `${argv.join(" ")}\n${output}`);
  return output;
}

const COMPONENT = `<script lang="ts">
import { ui } from "@spinjs/spin";
import { tabs } from "@spinjs/spin/machines";
import { tokens } from "@acme/orbit/tokens";

const s = tabs({
  items: [
    { value: "one", label: "One", content: "First panel" },
    { value: "two", label: "Two", content: "Second panel" },
  ],
  defaultValue: "one",
});
</script>

<div {...s.Root({ base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] }) })}>
  <div {...s.List({ base: ui({ display: "flex", gap: tokens.spacing[1] }) })}>
    <template for={s.items} as={row} key={row.value}>
      <button {...s.Trigger(row, { base: ui({ padding: tokens.spacing[2] }), selected: ui({ backgroundColor: tokens.color.primary }), notSelected: ui({}) })}>{row.label}</button>
    </template>
  </div>
  <template for={s.items} as={row} key={row.value}>
    <p {...s.Content(row, { base: ui({}) })}>{row.content}</p>
  </template>
  <button class={ui({ padding: tokens.spacing[2] })} on:click={() => s.select("two")}>Jump to two</button>
</div>
`;

async function packageFixture(workspace: string): Promise<string> {
  const pkg = join(workspace, "packages/orbit");
  await mkdir(pkg, { recursive: true });
  await mkdir(join(workspace, "node_modules/@acme"), { recursive: true });
  await symlink(pkg, join(workspace, "node_modules/@acme/orbit"), "dir");
  await symlink(
    resolve(import.meta.dir, "../../../../node_modules/@spinjs"),
    join(workspace, "node_modules/@spinjs"),
    "dir",
  );
  await writeFile(
    join(workspace, "package.json"),
    JSON.stringify({ name: "workspace", private: true, workspaces: ["packages/*", "apps/*"] }),
  );
  const plan = await planSetup({
    root: workspace,
    path: "packages/orbit",
    choices: {
      mode: "package",
      system: "@acme/orbit",
      brand: "amber",
      preset: null,
      color: { primary: "#0f766e" },
      primitives: { names: ["button"], explicit: true },
      components: [],
      linter: "none",
      mcp: false,
      install: "manual",
    },
  });
  assert.deepEqual(plan.conflicts, []);
  const applied = await applySetup({ reviewId: plan.reviewId });
  assert.equal(applied.error, null);
  await mkdir(join(pkg, "spin/components/notice"), { recursive: true });
  await writeFile(join(pkg, "spin/components/notice/note.spin"), COMPONENT);
  const copied = await copyTheme(pkg, "amber", "zebra");
  assert.equal(copied.error, null);
  const zebraPath = join(pkg, "spin/zebra/tokens.json");
  const zebra = JSON.parse(await readFile(zebraPath, "utf8")) as Record<string, unknown>;
  zebra["color"] = {
    ...(zebra["color"] as Record<string, unknown>),
    primary: { $value: "#7c3aed" },
  };
  const edited = await writeTheme(pkg, "zebra", JSON.stringify(zebra, null, 2) + "\n");
  assert.equal(edited.error, null);

  for (const entry of ["spin/index.ts", "index.js"]) {
    const path = join(pkg, entry);
    const text = await readFile(path, "utf8");
    await writeFile(path, text.replace('prefix: "orbit"', 'prefix: "nebula"'));
  }
  return pkg;
}

async function writeConsumer(root: string, brand: string): Promise<void> {
  await mkdir(join(root, "src"), { recursive: true });
  await writeFile(
    join(root, "package.json"),
    JSON.stringify({ name: "@acme/site", private: true, type: "module" }),
  );
  await writeFile(
    join(root, "spin.ts"),
    `import designSystem from "@acme/orbit";

export default designSystem({
  brand: ${JSON.stringify(brand)},
  utilities: ["layout", "spacing"],
  include: ["src/**"],
});
`,
  );
  await writeFile(
    join(root, "src/main.ts"),
    `import "@acme/orbit/styles.css";
import "@acme/orbit/components";
import { ui } from "@spinjs/spin";
import { tokens } from "@acme/orbit/tokens";
import { button } from "@acme/orbit/primitives";

const main = document.querySelector("main")!;
main.className = ui({ padding: tokens.spacing[4] });
const action = document.querySelector("#action")!;
action.className = button({ tone: "primary" });
`,
  );
  await writeFile(
    join(root, "index.html"),
    `<!doctype html>
<html lang="en"><body>
<main><nebula-notice-note></nebula-notice-note><button id="action">Action</button></main>
<script type="module" src="/src/main.ts"></script>
</body></html>`,
  );
}

async function renderAndCheck(
  root: string,
  expectedPrimary: string,
): Promise<void> {
  await build({
    root,
    configFile: false,
    logLevel: "silent",
    plugins: [spin.vite({ studio: false })],
  });
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const pathname = new URL(request.url).pathname;
      const file = Bun.file(join(root, "dist", pathname === "/" ? "index.html" : pathname));
      if (!(await file.exists())) return new Response("Not found", { status: 404 });
      const type = pathname.endsWith(".js")
        ? "text/javascript"
        : pathname.endsWith(".css")
          ? "text/css"
          : "text/html";
      return new Response(file, { headers: { "content-type": type } });
    },
  });
  const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.goto(`http://127.0.0.1:${server.port}/`);
    const background = await page
      .locator("#action")
      .evaluate((element) => getComputedStyle(element).backgroundColor);
    const colorChannels = (value: string): number[] =>
      (value.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
    assert.deepEqual(colorChannels(background), colorChannels(expectedPrimary));
    const padding = await page
      .getByRole("main")
      .evaluate((element) => getComputedStyle(element).padding);
    assert.equal(padding, "16px");
    const tag = page.locator("nebula-notice-note");
    await tag.getByRole("button", { name: "Jump to two" }).waitFor();
    await tag.getByRole("button", { name: "Jump to two" }).click();
    await tag.getByText("Second panel").waitFor();
  } finally {
    await browser.close();
    await server.stop(true);
  }
}

async function packedConsumer(
  workspace: string,
  pkg: string,
  expectedPrimary: string,
): Promise<string> {
  const packed = await mkdtemp(join(workspace, "packed-"));
  await run(pkg, ["npm", "pack", "--pack-destination", packed, "--silent"]);
  const tarball = (await readdir(packed)).find((entry) => entry.endsWith(".tgz"));
  assert.ok(tarball !== undefined, "npm pack produced a tarball");
  await writeConsumer(packed, "zebra");
  await run(packed, [
    "npm",
    "install",
    "--no-audit",
    "--no-fund",
    "--ignore-scripts",
    "--legacy-peer-deps",
    "--no-save",
    join(packed, tarball),
  ]);
  await mkdir(join(packed, "node_modules/@spinjs"), { recursive: true });
  await symlink(
    resolve(import.meta.dir, "../../../../node_modules/@spinjs/dev"),
    join(packed, "node_modules/@spinjs/dev"),
    "dir",
  );
  await symlink(
    resolve(import.meta.dir, "../../../../node_modules/@spinjs/spin"),
    join(packed, "node_modules/@spinjs/spin"),
    "dir",
  );
  const probe = `
const root = await import("@acme/orbit");
const tokens = await import("@acme/orbit/tokens");
const icons = await import("@acme/orbit/icons");
const primitives = await import("@acme/orbit/primitives");
console.log(JSON.stringify({
  prefix: root.default.prefix,
  specifierPrefix: root.default.specifierPrefix,
  tokens: typeof tokens.tokens,
  icon: typeof icons.icon,
  button: typeof primitives.button,
  styles: Bun.resolveSync("@acme/orbit/styles.css", process.cwd()),
}));
`;
  const probeOut = await run(packed, [process.execPath, "-e", probe]);
  const resolved = JSON.parse(probeOut.trim().split("\n").at(-1) ?? "{}") as {
    prefix?: string;
    specifierPrefix?: string;
    tokens?: string;
    icon?: string;
    button?: string;
    styles?: string;
  };
  assert.equal(resolved.prefix, "nebula");
  assert.equal(resolved.specifierPrefix, "@acme/orbit");
  assert.equal(resolved.tokens, "object");
  assert.equal(resolved.icon, "function");
  assert.equal(resolved.button, "function");
  assert.ok(resolved.styles?.endsWith("/spin/styles.css"));
  await renderAndCheck(packed, expectedPrimary);
  return packed;
}

test("a packed or workspace package design system renders the same selected brand and local component", async () => {
  const workspace = await mkdtemp(join(import.meta.dir, ".tmp-discovery-e2e-"));
  try {
    const pkg = await packageFixture(workspace);
    const consumer = join(workspace, "apps/site");
    await writeConsumer(consumer, "zebra");
    await renderAndCheck(consumer, "rgb(124, 58, 237)");

    const packed = await packedConsumer(workspace, pkg, "rgb(124, 58, 237)");

    await writeConsumer(consumer, "amber");
    await renderAndCheck(consumer, "rgb(15, 118, 110)");

    await writeConsumer(consumer, "zebra");
    const zebraPath = join(pkg, "spin/zebra/tokens.json");
    const zebra = JSON.parse(await readFile(zebraPath, "utf8")) as Record<string, unknown>;
    zebra["color"] = {
      ...(zebra["color"] as Record<string, unknown>),
      primary: { $value: "#b91c1c" },
    };
    const edited = await writeTheme(pkg, "zebra", JSON.stringify(zebra, null, 2) + "\n");
    assert.equal(edited.error, null);
    await renderAndCheck(consumer, "rgb(185, 28, 28)");

    await packedConsumer(workspace, pkg, "rgb(185, 28, 28)");

    clearIntegrationCache(pkg);
    await rm(packed, { recursive: true, force: true });
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
}, 240_000);
