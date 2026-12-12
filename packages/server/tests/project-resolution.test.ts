import { afterEach, test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  clearIntegrationCache,
  listProjectPrimitives,
  resolveProjectComponents,
  resolveProjectPrimitiveDirs,
  seedPrimitiveReexports,
} from "../src/project/index.ts";

const roots: string[] = [];

afterEach(async () => {
  for (const dir of roots.splice(0)) {
    clearIntegrationCache(dir);
    await rm(dir, { recursive: true, force: true });
  }
});

/** A project extending an upstream design system, with dirs on disk. */
async function layeredProject(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "spin-resolution-"));
  roots.push(root);
  await writeFile(
    join(root, "package.json"),
    JSON.stringify({ name: "@acme/shopfront" }),
  );
  // Upstream design system: its own components and primitives dirs.
  await mkdir(join(root, "upstream/components"), { recursive: true });
  await mkdir(join(root, "upstream/primitives"), { recursive: true });
  await writeFile(join(root, "upstream/components/upstream-chip.spin"), "<div>up</div>\n");
  await writeFile(
    join(root, "upstream/primitives/button.primitive.ts"),
    'export const button = definePrimitive("button", { base: { display: "block" } });\n',
  );
  await writeFile(
    join(root, "upstream/primitives/upstream-chip.primitive.ts"),
    'export const upstreamChip = definePrimitive("upstream-chip", { base: { display: "block" } });\n',
  );
  // The project's own dirs: vendored alert, vendored button, explicit subset.
  await mkdir(join(root, "spin/components"), { recursive: true });
  await mkdir(join(root, "spin/primitives"), { recursive: true });
  await writeFile(join(root, "spin/components/widget.spin"), "<div>widget</div>\n");
  await writeFile(
    join(root, "spin/primitives/index.ts"),
    'export { button } from "@spinjs/components/primitives";\n',
  );
  await writeFile(
    join(root, "spin/primitives/alert.primitive.ts"),
    'export const alert = definePrimitive("alert", { base: { display: "block" } });\n',
  );
  await writeFile(
    join(root, "spin/primitives/button.primitive.ts"),
    'export const button = definePrimitive("button", { base: { display: "flex" } });\n',
  );
  // App-local convention dirs the build scans after the DS dirs.
  await mkdir(join(root, "lib/components"), { recursive: true });
  await mkdir(join(root, "lib/primitives"), { recursive: true });
  await writeFile(join(root, "lib/components/local-note.spin"), "<div>local</div>\n");
  await writeFile(
    join(root, "lib/primitives/local-note.primitive.ts"),
    'export const localNote = definePrimitive("local-note", { base: { display: "block" } });\n',
  );
  await writeFile(
    join(root, "spin.ts"),
    [
      'import { join } from "node:path";',
      "export default {",
      "  themes: {},",
      '  prefix: "shopfront",',
      "  componentsDirs: [join(import.meta.dirname, \"upstream/components\"), join(import.meta.dirname, \"spin/components\")],",
      "  primitivesDirs: [join(import.meta.dirname, \"upstream/primitives\"), join(import.meta.dirname, \"spin/primitives\")],",
      "};",
      "",
    ].join("\n"),
  );
  return root;
}

const SHIPPED = {
  alert: 'export const alert = definePrimitive("alert", { base: { display: "block" } });\n',
  badge: 'export const badge = definePrimitive("badge", { base: { display: "inline-flex" } });\n',
  button: 'export const button = definePrimitive("button", { base: { display: "inline-flex" } });\n',
};

test("resolved components span inherited dirs and the app-local convention", async () => {
  const root = await layeredProject();
  const entries = await resolveProjectComponents(root);
  deepStrictEqual(
    entries.map((e) => e.file).sort(),
    [
      "lib/components/local-note.spin",
      "spin/components/widget.spin",
      "upstream/components/upstream-chip.spin",
    ],
  );
  const widget = entries.find((e) => e.file === "spin/components/widget.spin");
  deepStrictEqual(widget?.tag, "shopfront-widget");
  const upstream = entries.find((e) => e.file === "upstream/components/upstream-chip.spin");
  deepStrictEqual(upstream?.tag, "shopfront-upstream-chip");
});

test("explicit primitive subset is adopted; the rest stays available, not active", async () => {
  const root = await layeredProject();
  const statuses = await listProjectPrimitives(root, SHIPPED);

  const badge = statuses.find((s) => s.name === "badge");
  deepStrictEqual([badge?.origin, badge?.active], ["shipped", false]);

  const alerts = statuses.filter((s) => s.name === "alert");
  deepStrictEqual(alerts.length, 1);
  deepStrictEqual([alerts[0]?.origin, alerts[0]?.active], ["copied", true]);
  assert(alerts[0]?.file?.endsWith("spin/primitives/alert.primitive.ts"));

  const customs = statuses.filter((s) => s.origin === "custom").map((s) => s.name);
  deepStrictEqual([...customs].sort(), ["local-note", "upstream-chip"]);
  for (const name of customs) {
    deepStrictEqual(statuses.find((s) => s.name === name)?.active, true);
  }
});

test("duplicate bare primitive names stay distinct rows; the later dir wins", async () => {
  const root = await layeredProject();
  const statuses = await listProjectPrimitives(root, SHIPPED);
  const buttons = statuses.filter((s) => s.name === "button");
  deepStrictEqual(buttons.length, 2);
  const winner = buttons.find((s) => s.file?.startsWith("spin/"));
  const shadowed = buttons.find((s) => s.file?.startsWith("upstream/"));
  assert(winner !== undefined && shadowed !== undefined);
  deepStrictEqual([winner.active, winner.origin], [true, "copied"]);
  deepStrictEqual([shadowed.active, shadowed.origin], [false, "copied"]);
  deepStrictEqual(shadowed.shadowedBy, winner.file);
});

test("without an explicit selection every shipped primitive is active, as the build seeds them", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-resolution-default-"));
  roots.push(root);
  await mkdir(join(root, "spin/primitives"), { recursive: true });
  const statuses = await listProjectPrimitives(root, SHIPPED);
  deepStrictEqual(
    statuses.map((s) => [s.name, s.active]),
    [
      ["alert", true],
      ["badge", true],
      ["button", true],
    ],
  );
});

test("an explicitly empty adoption leaves shipped primitives available but not installed", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-resolution-empty-"));
  roots.push(root);
  assert.equal((await seedPrimitiveReexports(root, [])).error, null);
  const statuses = await listProjectPrimitives(root, SHIPPED);
  deepStrictEqual(statuses.map(({ name, active }) => [name, active]), [
    ["alert", false],
    ["badge", false],
    ["button", false],
  ]);
});

test("an uncreated absolute components directory is an empty project tree", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-resolution-components-"));
  roots.push(root);
  await mkdir(join(root, "node_modules"));
  const components = join(root, "spin/components");
  await writeFile(join(root, "spin.ts"), `export default {
    themes: {},
    prefix: "delivery",
    componentsDirs: [${JSON.stringify(components)}],
  };`);
  assert.deepEqual(await resolveProjectComponents(root), []);
  await mkdir(components, { recursive: true });
  await writeFile(join(components, "status.spin"), "<span>Delivered</span>");
  assert.deepEqual((await resolveProjectComponents(root)).map((entry) => entry.tag), ["delivery-status"]);
});

test("primitive dirs resolve through the integration, not one hardcoded dir", async () => {
  const root = await layeredProject();
  const dirs = await resolveProjectPrimitiveDirs(root);
  deepStrictEqual(
    dirs.map((d) => d.replace(root, ".")),
    ["./upstream/primitives", "./spin/primitives", "./lib/primitives"],
  );
});
