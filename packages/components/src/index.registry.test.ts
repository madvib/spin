import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { PRIMITIVES } from "@spinjs/primitives/definitions";
import * as ns from "./index.ts";
import {
  COMPONENT_GROUPS,
  COMPONENT_ICONS,
  CONTROLLERS,
  MACHINES,
  UNIFIED_COMPONENT_GROUPS,
} from "./index.ts";

test("every registry row has a live export under its exportName", () => {
  for (const row of MACHINES) {
    assert.ok(
      (ns as Record<string, unknown>)[row.exportName] !== undefined,
      `${row.id} must export ${row.exportName}`,
    );
  }
});

test("every machine export is registered exactly once", () => {
  const exported = new Set(Object.values(MACHINES).map((m) => m.exportName));
  assert.equal(exported.size, MACHINES.length, "export names are unique");
  const ids = new Set(Object.values(MACHINES).map((m) => m.id));
  assert.equal(ids.size, MACHINES.length, "machine ids are unique");
});

test("categories, unified groups, icons, and controllers all derive from the rows", () => {
  const categoryMembers = COMPONENT_GROUPS.flatMap((g) => g.members);
  assert.deepEqual([...categoryMembers].sort(), MACHINES.map((m) => m.id).sort());
  const unifiedMachines = UNIFIED_COMPONENT_GROUPS.flatMap((g) =>
    g.members.filter((m) => m.startsWith("component-")).map((m) => m.slice("component-".length)),
  );
  assert.deepEqual([...unifiedMachines].sort(), MACHINES.map((m) => m.id).sort());
  assert.deepEqual(Object.keys(COMPONENT_ICONS).sort(), MACHINES.map((m) => m.id).sort());
  assert.deepEqual(
    [...CONTROLLERS].sort(),
    MACHINES.filter((m) => m.controller === true).map((m) => m.id).sort(),
  );
});

test("the primitives barrel re-exports every registered primitive", () => {
  const barrel = readFileSync(new URL("./primitives.ts", import.meta.url), "utf8");
  const exported = [...barrel.matchAll(/export \{ (\w+) \} from "@spinjs\/primitives"/g)].map((m) => m[1]);
  assert.deepEqual([...exported].sort(), PRIMITIVES.map((r) => r.exportName).sort());
});

test("every machine has a package subpath in both export maps", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
    exports: Record<string, unknown>;
    publishConfig: { exports: Record<string, unknown> };
  };
  for (const row of MACHINES) {
    assert.ok(pkg.exports[`./${row.id}`] !== undefined, `exports has ./${row.id}`);
    assert.ok(
      pkg.publishConfig.exports[`./${row.id}`] !== undefined,
      `publishConfig has ./${row.id}`,
    );
  }
});

test("the directory is the machine authority: registered ids have directories, and unregistered directories are native primitives", () => {
  const dirs = readdirSync(new URL("./", import.meta.url), { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .filter((name) => {
      const files = readdirSync(new URL(`./${name}/`, import.meta.url));
      return files.some(
        (f) =>
          f.endsWith(".controller-def.ts") ||
          f.endsWith(".presentation.ts") ||
          f.endsWith(".machine.ts"),
      );
    })
    .sort();
  const registered = MACHINES.map((m) => m.id).sort();
  for (const id of registered) {
    assert.ok(dirs.includes(id), `${id} is registered and must have a directory`);
  }
  const primitiveNames = new Set(PRIMITIVES.map((r) => r.name));
  const unregistered = dirs.filter((d) => !registered.includes(d));
  assert.deepEqual(
    unregistered.filter((d) => !primitiveNames.has(d)),
    [],
    "every machine directory is registered, unless its bare id is a native primitive that owns the gallery filing (its controller stays a public subpath export)",
  );
});
