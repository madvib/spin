import assert, { deepStrictEqual } from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import { designLanguages } from "@spinjs/theme";
import { createServer } from "vite";
import { spin } from "./plugin.ts";

test("apiBase configures both the launcher and the mounted Studio app", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-api-base-"));
  await writeFile(
    join(root, "index.html"),
    '<!doctype html><html><body><div id="app"></div></body></html>',
  );
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "silent",
    plugins: [
      spin.vite({
        apiBase: "/custom",
        themes: { minimal: designLanguages.minimal },
      }),
    ],
    server: { host: "127.0.0.1", port: 0 },
  });
  try {
    await server.listen();
    const address = server.httpServer?.address();
    if (address === null || address === undefined || typeof address === "string") {
      throw new Error("Vite did not bind a TCP port");
    }
    const origin = `http://127.0.0.1:${address.port}`;
    const html = await (await fetch(origin)).text();
    deepStrictEqual(html.includes("/custom/overlay.js"), true);
    deepStrictEqual(html.includes('spinOverlay("/custom/rpc"'), true);
    const overlay = await fetch(`${origin}/custom/overlay.js`);
    deepStrictEqual(overlay.status, 200);
    deepStrictEqual(overlay.headers.get("content-type"), "text/javascript");
  } finally {
    await server.close();
    await rm(root, { recursive: true, force: true });
  }
});

test("selected custom primitives emit even when their root is runtime-authored", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-primitive-runtime-root-"));
  await mkdir(join(root, "spin", "primitives"), { recursive: true });
  await mkdir(join(root, "src"), { recursive: true });
  await writeFile(
    join(root, "index.html"),
    '<!doctype html><html><head><script type="module" src="/src/main.ts"></script></head><body></body></html>',
  );
  await writeFile(join(root, "src", "main.ts"), 'import "spin/styles.css";\n');
  await writeFile(join(root, "spin", "styles.css"), '@import "./primitives/tiptap.css";\n');
  await writeFile(
    join(root, "spin", "primitives", "tiptap.css"),
    ".tiptap { color: var(--color-text); }\n",
  );
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "silent",
    plugins: [spin.vite({ themes: { minimal: designLanguages.minimal } })],
    server: { host: "127.0.0.1", port: 0 },
  });
  try {
    await server.listen();
    const address = server.httpServer?.address();
    if (address === null || address === undefined || typeof address === "string") {
      throw new Error("Vite did not bind a TCP port");
    }
    const css = await (await fetch(`http://127.0.0.1:${address.port}/__uno.css?direct`)).text();
    assert(css.includes(".tiptap"), `the selected primitive is missing:\n${css}`);
  } finally {
    await server.close();
    await rm(root, { recursive: true, force: true });
  }
});

test("local primitive sheets must own a primitive root", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-primitive-root-"));
  await mkdir(join(root, "spin", "primitives"), { recursive: true });
  await mkdir(join(root, "src"), { recursive: true });
  await writeFile(
    join(root, "index.html"),
    '<!doctype html><html><head><script type="module" src="/src/main.ts"></script></head><body></body></html>',
  );
  await writeFile(join(root, "src", "main.ts"), 'import "spin/styles.css";\n');
  await writeFile(join(root, "spin", "styles.css"), '@import "./primitives/app.css";\n');
  await writeFile(
    join(root, "spin", "primitives", "app.css"),
    "::selection { color: var(--color-on-primary); }\n",
  );
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "silent",
    plugins: [spin.vite({ themes: { minimal: designLanguages.minimal } })],
    server: { host: "127.0.0.1", port: 0 },
  });
  try {
    await assert.rejects(
      () => server.ssrLoadModule("/src/main.ts"),
      /does not claim primitive root "app"/,
    );
  } finally {
    await server.close();
    await rm(root, { recursive: true, force: true });
  }
});

test("the default Vite scan refreshes utilities after a source edit", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-source-edit-"));
  const entry = join(root, "src/main.ts");
  await mkdir(join(root, "src"));
  await writeFile(
    join(root, "index.html"),
    '<!doctype html><script type="module" src="/src/main.ts"></script>',
  );
  await writeFile(entry, 'import "spin/styles.css";\ndocument.body.innerHTML = \'<main class="w-[137px]">Hello</main>\';');
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "silent",
    plugins: [spin.vite({ studio: false, safelist: false })],
    server: { host: "127.0.0.1", port: 0 },
  });
  try {
    await server.listen();
    const address = server.httpServer?.address();
    assert(address && typeof address !== "string");
    const origin = `http://127.0.0.1:${address.port}`;
    await fetch(`${origin}/src/main.ts`);
    const readCss = async () => (await fetch(`${origin}/__uno.css?direct`)).text();
    assert.match(await readCss(), /width:\s*137px/);
    await writeFile(entry, 'import "spin/styles.css";\ndocument.body.innerHTML = \'<main class="w-[173px]">Hello</main>\';');
    let css = "";
    for (let attempt = 0; attempt < 25; attempt++) {
      css = await readCss();
      if (/width:\s*173px/.test(css)) break;
      await Bun.sleep(100);
    }
    assert(/width:\s*173px/.test(css), "the stylesheet still lacks the edited 173px width");
  } finally {
    await server.close();
    await rm(root, { recursive: true, force: true });
  }
}, 15_000);
