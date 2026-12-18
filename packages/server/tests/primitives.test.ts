import { afterEach, test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  copyProjectPrimitive,
  initProject,
  listProjectPrimitives,
  listThemes,
} from "@spinjs/server/project";

const roots: string[] = [];

afterEach(async () => {
  for (const dir of roots.splice(0)) {
    await rm(dir, { recursive: true, force: true });
  }
});

async function tempProject(): Promise<string> {
  const dir = await mkdtemp(join(import.meta.dir, ".tmp-prim-"));
  roots.push(dir);
  return dir;
}

const SHIPPED = {
  alert: 'export const alert = definePrimitive("alert", { base: { display: "block" } });\n',
  badge: 'export const badge = definePrimitive("badge", { base: { display: "inline-flex" } });\n',
  button: 'export const button = definePrimitive("button", { base: { display: "inline-flex" } });\n',
};

test("initProject writes spin/styles.css and listThemes ignores the primitives dir", async () => {
  const dir = await tempProject();
  const res = await initProject({ root: dir, name: "acme", language: "minimal" });
  deepStrictEqual(res.error, null);

  const styles = await readFile(join(dir, "spin/styles.css"), "utf8");
  assert(styles.includes("spin/styles.css — your global styles"));

  await copyProjectPrimitive(dir, "button", SHIPPED.button, { themesDir: "spin" });
  const themes = await listThemes(dir);
  deepStrictEqual(themes.map((t) => t.name), ["acme"]);
});

test("copy rewrites shipped specifiers to the project brand namespace", async () => {
  const dir = await tempProject();
  await initProject({ root: dir, name: "acme", language: "minimal" });
  const source =
    'import { tokens } from "@spinjs/theme/tokens";\nimport { badge } from "@spinjs/spin/primitives";\nimport { icon } from "@spinjs/spinnaret/runtime";\nexport const x = badge({});\n';
  const copied = await copyProjectPrimitive(dir, "button", source);
  const written = await readFile(join(dir, copied.file), "utf8");
  deepStrictEqual(
    written,
    'import { tokens } from "acme-ui/tokens";\nimport { badge } from "acme-ui/primitives";\nimport { icon } from "acme-ui/icons";\nexport const x = badge({});\n',
  );
});

test("copy writes plain owned source; list reports shipped, copied, and custom", async () => {
  const dir = await tempProject();
  await initProject({ root: dir, name: "acme", language: "minimal" });

  const copied = await copyProjectPrimitive(dir, "button", SHIPPED.button);
  deepStrictEqual(copied.file, "spin/primitives/button.primitive.ts");
  deepStrictEqual(await readFile(join(dir, copied.file), "utf8"), SHIPPED.button);

  await writeFile(
    join(dir, "spin/primitives/callout.primitive.ts"),
    'export const callout = definePrimitive("callout", { base: { display: "block" } });\n',
    "utf8",
  );

  const statuses = await listProjectPrimitives(dir, SHIPPED);
  const byName = new Map(statuses.map((s) => [s.name, s]));
  deepStrictEqual(byName.get("button")?.origin, "copied");
  deepStrictEqual(byName.get("button")?.file, "spin/primitives/button.primitive.ts");
  deepStrictEqual(byName.get("alert")?.origin, "shipped");
  deepStrictEqual(byName.get("callout")?.origin, "custom");
});

test("copy is create-only and preserves an edited primitive on repeat", async () => {
  const dir = await tempProject();
  await initProject({ root: dir, name: "acme", language: "minimal" });
  const first = await copyProjectPrimitive(dir, "button", SHIPPED.button);
  deepStrictEqual(first.file, "spin/primitives/button.primitive.ts");
  const edited = 'export const button = definePrimitive("button", { base: { display: "grid" } });\n';
  await writeFile(join(dir, first.file), edited, "utf8");
  await assert.rejects(
    () => copyProjectPrimitive(dir, "button", SHIPPED.button),
    (error: unknown) => {
      assert(error instanceof Error);
      assert(error.message.includes("spin/primitives/button.primitive.ts"));
      assert(error.message.includes("already exists"));
      return true;
    },
  );
  deepStrictEqual(await readFile(join(dir, first.file), "utf8"), edited);
});
