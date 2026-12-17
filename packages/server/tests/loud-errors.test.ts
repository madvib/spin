import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import assert, { ok, rejects } from "node:assert/strict";
import { lintFiles } from "@spinjs/diagnostics";
import {
  clearIntegrationCache,
  listThemes,
  loadSpinIntegration,
} from "../src/project/index.ts";

const APP = `export const App = () => <div className="p-4" />;\n`;

async function project(prefix: string): Promise<{ root: string; file: string }> {
  const root = await mkdtemp(join(tmpdir(), prefix));
  await mkdir(join(root, "src"), { recursive: true });
  const file = join(root, "src/App.tsx");
  await writeFile(file, APP);
  return { root, file };
}

/** The same broken config must surface at every surface that loads it. */
async function rejectsLoudly(
  root: string,
  file: string,
  pattern: RegExp,
): Promise<void> {
  const expected = (error: unknown): boolean => {
    assert(error instanceof Error);
    ok(pattern.test(error.message), `actionable message, got: ${error.message}`);
    return true;
  };
  await rejects(() => loadSpinIntegration(root), expected);
  await rejects(() => listThemes(root), expected);
  await rejects(() => lintFiles([file]), expected);
}

test("a project with no spin.ts loads cleanly through every surface", async () => {
  const { root, file } = await project("spin-loud-clean-");
  await mkdir(join(root, "spin"), { recursive: true });
  try {
    const loaded = await loadSpinIntegration(root);
    assert(loaded.source === "embedded");
    assert(loaded.file === null);

    const themes = await listThemes(root);
    ok(Array.isArray(themes));

    const report = await lintFiles([file]);
    ok(Array.isArray(report.findings));
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("an unknown brand in spin.ts rejects loudly through every surface", async () => {
  const { root, file } = await project("spin-loud-brand-");
  await writeFile(
    join(root, "spin.ts"),
    `export default { themes: { acme: {} }, brand: "nope" };\n`,
  );
  try {
    await rejectsLoudly(root, file, /brand "nope" is not in themes/);
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("a syntax error in spin.ts rejects loudly through every surface", async () => {
  const { root, file } = await project("spin-loud-syntax-");
  await writeFile(join(root, "spin.ts"), `export default { themes: {} \n`);
  try {
    await rejectsLoudly(root, file, /Expected|spin\.ts/);
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

test("a broken recognized local design-system entry rejects loudly with its source", async () => {
  const { root, file } = await project("spin-loud-entry-");
  await mkdir(join(root, "spin/acme"), { recursive: true });
  await writeFile(
    join(root, "spin/acme/tokens.json"),
    JSON.stringify({ $extends: "minimal", modes: ["light", "dark"] }),
  );
  await writeFile(
    join(root, "spin/manifest.gen.ts"),
    `export default { root: import.meta.dirname, brands: {} } as const;\n`,
  );
  await writeFile(
    join(root, "spin/index.ts"),
    `import { createDesignSystem } from "@spinjs/dev/design-system";\nimport manifest from "./manifest.gen.ts";\nexport default {\n`,
  );
  try {
    await rejectsLoudly(root, file, /spin[\\/]index\.ts/);
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});
