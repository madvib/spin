import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "bun:test";
import { chromium } from "playwright-core";
import manifest from "../../package.json";

const repo = resolve(import.meta.dir, "../../../..");
const tarballs = resolve(repo, process.env.SPIN_TARBALL_DIR ?? "dist-tarballs");

async function run(cwd: string, command: string[], expectedExit = 0): Promise<string> {
  const child = Bun.spawn(command, { cwd, stdout: "pipe", stderr: "pipe" });
  const timer = setTimeout(() => child.kill(), 120_000);
  const [exit, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ]).finally(() => clearTimeout(timer));
  const output = stdout + stderr;
  assert.equal(exit, expectedExit, `${command.join(" ")}\n${output}`);
  return output;
}

function starter(paddingExpr: string): string {
  return `import React from "react";
import { createRoot } from "react-dom/client";
import "default-ui/styles.css";
import "default-ui/components";
import { ui } from "@spinjs/spin";
import { button, panel } from "default-ui/primitives";
import { tokens } from "default-ui/tokens";
import { icon } from "default-ui/icons";

const rootClass: string = panel().root;
const checkClass: string = icon("check");

createRoot(document.getElementById("root")!).render(
  <main className={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4], padding: ${paddingExpr} })}>
    <h1>Create a release</h1>
    <release-check-select-basic />
    <button type="button" className={button({ tone: "primary" })}>Create release</button>
  </main>,
);
`;
}

test("installed tarballs build a styled and interactive starter and reject invalid styling", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-tarball-starter-"));
  try {
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({
        name: "release-check",
        private: true,
        type: "module",
        scripts: { build: "tsc --noEmit && vite build" },
      }),
    );
    await writeFile(
      join(root, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: {
          target: "ES2022",
          module: "ESNext",
          moduleResolution: "bundler",
          jsx: "react-jsx",
          strict: true,
          noEmit: true,
          noUncheckedSideEffectImports: true,
          skipLibCheck: true,
        },
        include: ["src"],
      }),
    );
    await mkdir(join(root, "src"));
    await writeFile(
      join(root, "index.html"),
      '<!doctype html><html lang="en"><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>',
    );
    const entry = join(root, "src/main.tsx");
    await writeFile(entry, starter("16"));
    await run(root, [
      "npm",
      "install",
      "--no-audit",
      "--no-fund",
      "vite@8",
      "react@19",
      "react-dom@19",
      "typescript@7.0.2",
      "@types/react@19",
      "@types/react-dom@19",
      join(tarballs, `spinjs-spin-${manifest.version}.tgz`),
      join(tarballs, `spinjs-dev-${manifest.version}.tgz`),
    ]);
    const spin = join(root, "node_modules", ".bin", "spin");
    await run(root, [spin, "init", "--yes", "--bundler", "vite", "--linter", "none"]);
    const contract = join(root, "src/contract.ts");
    await writeFile(contract, `import { button, panel } from "default-ui/primitives";
import { tokens } from "default-ui/tokens";
import { icon } from "default-ui/icons";
// @ts-expect-error The tone is misspelled.
button({ tone: "primray" });
// @ts-expect-error Only declared axes are accepted.
button({ nonexistentAxis: "primary" });
// @ts-expect-error Only declared slots have classes.
panel().missingSlot;
// @ts-expect-error The brand has no such color.
tokens.color.missingColor;
// @ts-expect-error The brand has no such icon.
icon("typo-icon");
`);
    await run(root, [spin, "component", "copy", "select", "basic"]);
    await run(root, [join(root, "node_modules/.bin/tsc"), "--noEmit"]);
    await rm(contract);
    await run(root, ["npm", "run", "build"]);

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(request) {
        const pathname = new URL(request.url).pathname;
        const file = Bun.file(join(root, "dist", pathname === "/" ? "index.html" : pathname));
        return (await file.exists())
          ? new Response(file)
          : new Response("Not found", { status: 404 });
      },
    });
    try {
      const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
      try {
        const page = await browser.newPage();
        await page.goto(server.url.href);
        const main = page.getByRole("main");
        assert.equal(await main.evaluate((element) => getComputedStyle(element).display), "flex");
        assert.equal(await main.evaluate((element) => getComputedStyle(element).padding), "16px");
        const button = page.getByRole("button", { name: "Create release" });
        assert.equal(
          await button.evaluate((element) => getComputedStyle(element).backgroundColor),
          "rgb(28, 98, 194)",
        );

        const select = page.getByRole("combobox", { name: "Fruit" });
        await select.click();
        await page.getByRole("option", { name: "Banana", exact: true }).click();
        await select.getByText("Banana", { exact: true }).waitFor();
        assert.equal((await select.textContent())?.trim(), "Banana");
      } finally {
        await browser.close();
      }
    } finally {
      await server.stop(true);
    }

    await writeFile(entry, starter("16").replace('tone: "primary"', 'tone: "primray"'));
    const diagnostic = await run(root, [join(root, "node_modules/.bin/vite"), "build"], 1);
    assert.match(diagnostic, /primray/);

    await writeFile(entry, starter('"huge"'));
    const output = await run(root, ["npm", "run", "build"], 1);
    assert.match(output, /"huge"/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 180_000);

test("the installed toolchain builds a preset-only project", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-tarball-preset-"));
  try {
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({
        name: "preset-check",
        private: true,
        type: "module",
        scripts: { build: "vite build" },
      }),
    );
    await mkdir(join(root, "src"));
    await writeFile(
      join(root, "index.html"),
      '<!doctype html><html lang="en"><body><main>Preset only</main><accordion-basic></accordion-basic><script type="module" src="/src/main.ts"></script></body></html>',
    );
    await writeFile(
      join(root, "src/main.ts"),
      'import "default-ui/styles.css";\nimport "../node_modules/@spinjs/spin/dist/accordion/examples/basic.js";\nimport { ui } from "@spinjs/spin";\ndocument.querySelector("main")!.className = ui({ padding: 16 });\n',
    );
    await run(root, [
      "npm",
      "install",
      "--omit=peer",
      "--no-audit",
      "--no-fund",
      "vite@8",
      join(tarballs, `spinjs-dev-${manifest.version}.tgz`),
      join(tarballs, `spinjs-spin-${manifest.version}.tgz`),
    ]);
    await run(root, [
      join(root, "node_modules", ".bin", "spin"),
      "init",
      "--yes",
      "--bundler",
      "vite",
      "--linter",
      "none",
    ]);
    await run(root, ["npm", "run", "build"]);

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(request) {
        const pathname = new URL(request.url).pathname;
        const file = Bun.file(join(root, "dist", pathname === "/" ? "index.html" : pathname));
        return (await file.exists())
          ? new Response(file)
          : new Response("Not found", { status: 404 });
      },
    });
    try {
      const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
      try {
        const page = await browser.newPage();
        await page.goto(server.url.href);
        const main = page.getByRole("main");
        assert.equal(await main.textContent(), "Preset only");
        const shipping = page.getByRole("button", { name: "Shipping details" });
        await shipping.click();
        assert.equal(await shipping.getAttribute("aria-expanded"), "true");
        assert.equal(await main.evaluate((element) => getComputedStyle(element).padding), "16px");
      } finally {
        await browser.close();
      }
    } finally {
      await server.stop(true);
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 180_000);

test("installed tarballs compile a component through webpack", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-tarball-webpack-"));
  try {
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({ name: "release-webpack", private: true, type: "module" }),
    );
    await mkdir(join(root, "src"));
    await run(root, [
      "npm",
      "install",
      "--no-audit",
      "--no-fund",
      "webpack@5.113.0",
      "esbuild@0.28.2",
      "esbuild-loader@4.5.0",
      "style-loader@4.0.0",
      "css-loader@7.1.5",
      join(tarballs, `spinjs-spin-${manifest.version}.tgz`),
      join(tarballs, `spinjs-dev-${manifest.version}.tgz`),
    ]);
    await run(root, [
      join(root, "node_modules", ".bin", "spin"),
      "init",
      "--yes",
      "--bundler",
      "webpack",
      "--linter",
      "none",
      "--prefix",
      "release-check",
    ]);
    await mkdir(join(root, "spin/components"), { recursive: true });
    await writeFile(
      join(root, "spin/components/notice.spin"),
      '<button type="button">Release notice</button>',
    );
    await writeFile(
      join(root, "src/main.ts"),
      'import "default-ui/styles.css";\nimport "default-ui/components";\nimport { ui } from "@spinjs/spin";\ndocument.querySelector("main")!.className = ui({ padding: 16 });\n',
    );
    await writeFile(
      join(root, "src/index.html"),
      '<main><release-check-notice></release-check-notice></main>',
    );
    await writeFile(
      join(root, "build.ts"),
      `import webpack from "webpack";
import config from "./webpack.config.mjs";
const compiler = webpack({ ...config, mode: "production", entry: "./src/main.ts", output: { path: process.cwd() + "/dist", filename: "main.js" }, resolve: { extensions: [".ts", ".js"] }, module: { rules: [{ test: /\\.css$/, use: ["style-loader", { loader: "css-loader", options: { url: false } }] }, { test: /\\.ts$/, use: "esbuild-loader" }] } });
await new Promise((resolve, reject) => compiler.run((err, stats) => { if (err) reject(err); else if (stats.hasErrors()) reject(new Error(stats.toString({ all: false, errors: true }))); else resolve(); }));
await new Promise((resolve, reject) => compiler.close((err) => err ? reject(err) : resolve()));
`,
    );
    await run(root, [process.execPath, "build.ts"]);
    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(request) {
        if (new URL(request.url).pathname === "/main.js")
          return new Response(Bun.file(join(root, "dist/main.js")), {
            headers: { "content-type": "text/javascript" },
          });
        return new Response(
          '<main><release-check-notice></release-check-notice></main><script src="/main.js"></script>',
          { headers: { "content-type": "text/html" } },
        );
      },
    });
    try {
      const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
      try {
        const page = await browser.newPage();
        await page.goto(server.url.href);
        assert.equal(
          await page.getByRole("button", { name: "Release notice" }).textContent(),
          "Release notice",
        );
        assert.equal(
          await page.getByRole("main").evaluate((element) => getComputedStyle(element).padding),
          "16px",
        );
      } finally {
        await browser.close();
      }
    } finally {
      await server.stop(true);
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 180_000);

test("installed oxlint and the build agree on state markers and an unknown class", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-tarball-lint-"));
  try {
    await writeFile(join(root, "package.json"), JSON.stringify({ name: "lint-check", private: true, type: "module" }));
    await mkdir(join(root, "src"));
    await writeFile(join(root, "index.html"), '<div id="app"></div><script type="module" src="/src/main.js"></script>');
    await writeFile(join(root, "src/main.js"), 'import "default-ui/styles.css"; import "./App.jsx";');
    await writeFile(join(root, "src/App.jsx"), 'export default () => <div className="group peer zzz-lint-missing">Hello</div>;');
    await run(root, ["npm", "install", "--no-audit", "--no-fund", "vite@8", "oxlint@1.85.0", join(tarballs, `spinjs-dev-${manifest.version}.tgz`)]);
    await run(root, [join(root, "node_modules", ".bin", "spin"), "init", "--yes", "--bundler", "vite", "--linter", "oxlint"]);
    const lint = await run(root, [join(root, "node_modules", ".bin", "oxlint"), "--format=json", "src/App.jsx"], 1);
    const parsed = JSON.parse(lint) as { diagnostics: { code?: string; message?: string }[] };
    const spinMessages = parsed.diagnostics.filter((item) => item.code === "spin(closed-vocabulary)").map((item) => item.message ?? "");
    assert.equal(spinMessages.length, 1, lint);
    assert.match(spinMessages[0] ?? "", /zzz-lint-missing/);
    const build = await run(root, [join(root, "node_modules", ".bin", "vite"), "build"], 1);
    assert.match(build, /zzz-lint-missing.*generates no CSS/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 180_000);

test("installed eslint reports the unknown class and accepts state markers", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-tarball-eslint-"));
  try {
    await writeFile(join(root, "package.json"), JSON.stringify({ name: "eslint-check", private: true, type: "module" }));
    await mkdir(join(root, "src"));
    await writeFile(join(root, "src/App.jsx"), 'export default () => <div className="group peer zzz-eslint-missing">Hello</div>;');
    await run(root, ["npm", "install", "--no-audit", "--no-fund", "eslint@9", join(tarballs, `spinjs-dev-${manifest.version}.tgz`)]);
    await run(root, [join(root, "node_modules", ".bin", "spin"), "init", "--yes", "--bundler", "vite", "--linter", "eslint"]);
    await writeFile(join(root, "eslint.config.js"), 'import spin from "@spinjs/dev/eslint";\nexport default [...spin.configs.recommended, { languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } } }];\n');
    const lint = await run(root, [join(root, "node_modules", ".bin", "eslint"), "--format=json", "src/App.jsx"], 1);
    const parsed = JSON.parse(lint) as { messages: { ruleId?: string; message: string }[] }[];
    const messages = parsed.flatMap((file) => file.messages).filter((item) => item.ruleId === "spin/closed-vocabulary");
    assert.equal(messages.length, 1, lint);
    assert.match(messages[0]?.message ?? "", /zzz-eslint-missing/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 180_000);

test("the installed CLI supplies agents with the shipped guidance and references", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-tarball-skill-"));
  try {
    await writeFile(join(root, "package.json"), JSON.stringify({ name: "skill-check", private: true, type: "module" }));
    await run(root, ["npm", "install", "--no-audit", "--no-fund", join(tarballs, `spinjs-dev-${manifest.version}.tgz`)]);
    await run(root, [join(root, "node_modules", ".bin", "spin"), "init", "--yes", "--name", "acme", "--skill"]);
    const skill = join(root, ".agents/skills/spin");
    const instructions = await readFile(join(skill, "SKILL.md"), "utf8");
    assert.match(instructions, /spin\/acme\//);
    assert.match(instructions, /references\/components\.md/);
    const components = await readFile(join(skill, "references/components.md"), "utf8");
    assert.match(components, /s\.Trigger\(/);
    const primitives = await readFile(join(skill, "references/primitives.md"), "utf8");
    assert.match(primitives, /button/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 180_000);
