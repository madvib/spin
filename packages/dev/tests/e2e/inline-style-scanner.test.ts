import { test } from "bun:test";
import { strict as assert } from "node:assert";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { designLanguages } from "@spinjs/theme";
import { build, createServer } from "vite";
import { spin } from "../../src/plugin/plugin.ts";

const repo = resolve(import.meta.dir, "../../../..");

async function fixture(withInlineStyle: boolean): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "spin-inline-style-"));
  await writeFile(
    join(root, "package.json"),
    JSON.stringify({ name: "inline-style-check", type: "module" }),
  );
  await mkdir(join(root, "src"));
  await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
  await writeFile(
    join(root, "index.html"),
    '<!doctype html><script type="module" src="/src/main.ts"></script>',
  );
  await writeFile(
    join(root, "src/main.ts"),
    [
      'import "minimal-ui/styles.css";',
      'import { ui } from "@spinjs/spinnaret/runtime";',
      `export const quoted = '<span style="color: gray">Fees included</span>';`,
      'export const template = `<span style="color: gray">Fees included</span>`;',
      `// <span style="color: gray">Fees included</span>`,
      `/* <span style="color: gray">Fees included</span> */`,
      `export const styled = ui({ display: "flex" });`,
    ].join("\n"),
  );
  if (withInlineStyle) {
    await writeFile(
      join(root, "src/real.tsx"),
      `export const inline = <><span style="color: red">Bad</span><span style={{ fontWeight: 600 }}>Also bad</span></>;\n`,
    );
  }
  return root;
}

test("a build keeps example markup inert and emits typed styles", async () => {
  const root = await fixture(false);
  try {
    await build({
      root,
      configFile: false,
      logLevel: "silent",
      build: {
        modulePreload: false,
        cssCodeSplit: false,
        lib: {
          entry: join(root, "src/main.ts"),
          formats: ["es"],
          fileName: "main",
        },
      },
      plugins: [spin.vite({ studio: false, themes: { minimal: designLanguages.minimal } })],
    });
    const module = await import(pathToFileURL(join(root, "dist/main.js")).href);
    assert.equal(module.quoted, '<span style="color: gray">Fees included</span>');
    assert.equal(module.template, '<span style="color: gray">Fees included</span>');
    assert.equal(module.styled, "u-display_flex");
    const styles = await readFile(join(root, "dist/main.css"), "utf8");
    assert.match(styles, /u-display_flex\{display:flex\}/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);

test("a real inline style reports its file in dev and refuses production", async () => {
  const root = await fixture(true);
  const warnings: string[] = [];
  const originalWarn = console.warn;
  console.warn = (...parts: unknown[]) => {
    warnings.push(parts.map(String).join(" "));
  };
  try {
    const server = await createServer({
      root,
      configFile: false,
      logLevel: "silent",
      plugins: [spin.vite({ studio: false, themes: { minimal: designLanguages.minimal } })],
      server: { host: "127.0.0.1", port: 0 },
    });
    try {
      await server.listen();
      const address = server.httpServer?.address();
      assert.ok(address && typeof address !== "string");
      const origin = `http://127.0.0.1:${address.port}`;
      await fetch(`${origin}/src/main.ts`);
      await fetch(`${origin}/__spin.css?direct`);
    } finally {
      await server.close();
    }
    const styleWarnings = new Set(warnings.filter((message) => message.includes("style=")));
    assert.deepEqual(
      [...styleWarnings],
      [
        "[spin] `style=` in src/real.tsx bypasses the theme — spend the values through ui() or a primitive instead.",
      ],
    );

    let refusal: unknown;
    try {
      await build({
        root,
        configFile: false,
        logLevel: "silent",
        plugins: [spin.vite({ studio: false, themes: { minimal: designLanguages.minimal } })],
      });
    } catch (error) {
      refusal = error;
    }
    assert.ok(refusal instanceof Error, "production build refuses the inline style");
    assert.match(refusal.message, /\[spin\] `style=` in src\/real\.tsx bypasses the theme/);
  } finally {
    console.warn = originalWarn;
    await rm(root, { recursive: true, force: true });
  }
}, 120_000);
