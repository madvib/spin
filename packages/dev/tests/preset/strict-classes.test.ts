import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "bun:test";
import assert from "node:assert/strict";
import { spin } from "../../src/plugin/plugin.ts";
import * as runtime from "@spinjs/spinnaret/markup";
import { designLanguages } from "@spinjs/theme";
import {
  candidatesInFile,
  checkStrictClasses,
  deadClasses,
  formatStrictClassesError,
  nearestSuggestion,
  suggestFor,
} from "@spinjs/build";

type ViteOptions = {
  configResolved?: (config: { root: string; command: string }) => void;
  resolveId?: (id: string) => string | null | Promise<string | null>;
  load?: (id: string) => Promise<string | null> | string | null;
};

async function stylesheetStage(
  stages: readonly ViteOptions[],
): Promise<ViteOptions> {
  for (const stage of stages) {
    if ((await stage.resolveId?.("spin/styles.css")) != null) return stage;
  }
  return stages[0]!;
}

async function fixture(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(join(import.meta.dir, ".tmp-strict-"));
  await writeFile(
    join(root, "package.json"),
    JSON.stringify({ name: "probe" }),
  );
  for (const [name, text] of Object.entries(files)) {
    const path = join(root, name);
    await mkdir(join(path, ".."), { recursive: true });
    await writeFile(path, text, "utf8");
  }
  return root;
}

function vocabulary(): Set<string> {
  return new Set();
}

test("the default Vite configuration rejects invalid classes in starter JSX", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "src/App.tsx": 'export default () => <main className="p-4 bg-primry">Hello</main>;\n',
  });
  try {
    const plugin = await stylesheetStage(spin.vite() as unknown as ViteOptions[]);
    plugin.configResolved?.({ root, command: "build" });
    await assert.rejects(
      () => Promise.resolve(plugin.load!("/__spin.css")),
      /bg-primry.*src\/App\.tsx.*generates no CSS/s,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a production build reports inline styles after HTML optional end tags", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "src/index.html": '<ul>\n<li>One\n<li>Two\n</ul>\n<p style="color: red">Bad</p>\n',
  });
  try {
    const plugin = await stylesheetStage(spin.vite() as unknown as ViteOptions[]);
    plugin.configResolved?.({ root, command: "build" });
    let message = "";
    try {
      await plugin.load!("/__spin.css");
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    assert.match(message, /\[spin\] `style=` in src\/index\.html bypasses the theme/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("the production gate reports icon strings without generating calls", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "src/index.html": '<i class="i-lucide-home i-lucide-spin-nonexistent-glyph"></i>',
  });
  try {
    const plugin = await stylesheetStage(spin.vite() as unknown as ViteOptions[]);
    plugin.configResolved?.({ root, command: "build" });
    // Glyphs come from icon() calls now: neither string has a generating
    // call, so the gate reports the first it meets.
    await assert.rejects(
      () => Promise.resolve(plugin.load!("/__spin.css")),
      /i-lucide-home.*generates no CSS/s,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test("text-text fails the production build as a dead class", async () => {
  // The stuttered spellings are dead: the catalog names `text-muted` and
  // `border-strong`, never `text-text`, `text-text-muted`, `border-border`,
  // or `border-border-strong`.
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "src/index.html": '<div class="bg-surface text-text">hi</div>\n',
  });
  try {
    const stages = spin.vite({
      content: { filesystem: [`${root}/src/**/*.html`] },
    }) as unknown as ViteOptions[];
    const plugin = await stylesheetStage(stages);
    plugin.configResolved?.({ root, command: "build" });
    const id = await plugin.resolveId!("spin/styles.css");
    assert(id);
    let message = "";
    try {
      await plugin.load!(id);
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    assert.match(message, /text-text/);
    assert.match(message, /src\/index\.html/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
test("an arbitrary type size fails the production build as a dead class", async () => {
  // T2 (remove the type hatch): no rule emits `text-[14px]`, so the build
  // error treats it like any dead class — while `text-lg` stays producible
  // and clean.
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "src/index.html": '<p class="text-lg text-[14px]">hi</p>\n',
  });
  try {
    const stages = spin.vite({
      content: { filesystem: [`${root}/src/**/*.html`] },
    }) as unknown as ViteOptions[];
    const plugin = await stylesheetStage(stages);
    plugin.configResolved?.({ root, command: "build" });
    const id = await plugin.resolveId!("spin/styles.css");
    assert(id);
    let message = "";
    try {
      await plugin.load!(id);
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    assert.match(message, /text-\[14px\]/);
    assert.match(message, /src\/index\.html/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
test("a dead class fails the production build with file, class, and suggestion", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "src/index.html": '<div class="p-4 bg-primry">hi</div>\n',
  });
  try {
    const stages = spin.vite({
      content: { filesystem: [`${root}/src/**/*.html`] },
    }) as unknown as ViteOptions[];
    const plugin = await stylesheetStage(stages);
    plugin.configResolved?.({ root, command: "build" });
    const id = await plugin.resolveId!("spin/styles.css");
    assert(id);
    let message = "";
    try {
      await plugin.load!(id);
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    assert.match(message, /bg-primry/);
    assert.match(message, /src\/index\.html/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("the same project warns in dev and still serves the sheet", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "src/index.html": '<div class="p-4 bg-primry">hi</div>\n',
  });
  try {
    const warnings: string[] = [];
    const original = console.warn;
    console.warn = (message?: unknown) => {
      warnings.push(String(message));
    };
    try {
      const stages = spin.vite({
        content: { filesystem: [`${root}/src/**/*.html`] },
      }) as unknown as ViteOptions[];
      const plugin = await stylesheetStage(stages);
      plugin.configResolved?.({ root, command: "serve" });
      const id = await plugin.resolveId!("spin/styles.css");
      assert(id);
      const css = await plugin.load!(id);
      assert(typeof css === "string" && css.length > 0);
    } finally {
      console.warn = original;
    }
    assert(warnings.some((warning) => warning.includes("bg-primry")));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("strictClasses: false restores silence in a production build", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "src/index.html": '<div class="p-4 bg-primry">hi</div>\n',
  });
  try {
    const stages = spin.vite({
      content: { filesystem: [`${root}/src/**/*.html`] },
      strictClasses: false,
    }) as unknown as ViteOptions[];
    const plugin = await stylesheetStage(stages);
    plugin.configResolved?.({ root, command: "build" });
    const id = await plugin.resolveId!("spin/styles.css");
    assert(id);
    const css = await plugin.load!(id);
    assert(typeof css === "string" && css.length > 0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a clean project builds with the flag at its default", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "src/index.html": '<div class="animate-spin">hi</div>\n',
  });
  try {
    const stages = spin.vite({
      content: { filesystem: [`${root}/src/**/*.html`] },
    }) as unknown as ViteOptions[];
    const plugin = await stylesheetStage(stages);
    plugin.configResolved?.({ root, command: "build" });
    const id = await plugin.resolveId!("spin/styles.css");
    assert(id);
    const css = await plugin.load!(id);
    assert(typeof css === "string" && css.length > 0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("unresolved strings flag: glyphs, bare cores, and undeclared names", async () => {
  const vocab = vocabulary();
  const prefixes = new Set(["hover:", "focus:", "md:"]);
  // A glyph class generates nothing without the icon compiler reading an
  // icon() call: the string is dead, with no utility to suggest.
  assert.deepEqual(
    (await deadClasses({
      files: new Map([["/r/a.tsx", '<i class="i-lucide-folder"></i>']]),
      themes: { ...designLanguages },
      root: "/r",
    })).map((entry) => entry.cls),
    ["i-lucide-folder"],
  );
  // A bare variant core is not a class: only the prefixed selections the
  // definitions emit resolve. The suggestion names the utility that does.
  const bare = await deadClasses({
    files: new Map([["/r/a.tsx", '<div class="hover:p-4 primary"></div>']]),
    themes: { ...designLanguages },
    root: "/r",
  });
  assert.deepEqual(
    bare.map((entry) => entry.cls),
    ["hover:p-4", "primary"],
  );
  assert.equal(bare[0]?.suggestion, undefined);
  assert.equal(suggestFor("hover:p-4", prefixes, vocab), undefined);
  assert.equal(vocab.has("i-lucide-folder"), false);
});

test("computed class names stay silent and unexpanded groups expand", () => {
  assert.deepEqual(
    candidatesInFile("a.tsx", "<div class={`p-4 ${tone}`}>x</div>", runtime),
    ["p-4"],
  );
  assert.deepEqual(
    candidatesInFile("a.tsx", "<div class={tone}>x</div>", runtime),
    [],
  );
  assert(
    candidatesInFile(
      "a.tsx",
      '<div class="hover:(p-4 m-2)">x</div>',
      runtime,
    ).includes("hover:p-4"),
  );
  assert.deepEqual(
    candidatesInFile("a.tsx", "<div class={`p-4 ${tone}`}>x</div>"),
    ["p-4"],
  );
});

test("class-object keys are classes and condition literals stay silent", () => {
  const markup =
    '<div class={["flex", { "text-primary": row.name.endsWith(".tsx"), "text-muted": !row.name.endsWith(".tsx") }]}></div>';
  assert.deepEqual(candidatesInFile("tree.html", markup, runtime), [
    "flex",
    "text-primary",
    "text-muted",
  ]);
  assert.deepEqual(candidatesInFile("tree.tsx", markup, runtime), [
    "flex",
    "text-primary",
    "text-muted",
  ]);
});

test("class-array logical arms are checked as worn classes", () => {
  const markup =
    '<button class={["flex", active && "bg-primary", disabled ? "opacity-50" : "opacity-25"]}>Go</button>';
  assert.deepEqual(candidatesInFile("button.spin", markup, runtime), [
    "flex",
    "bg-primary",
    "opacity-50",
    "opacity-25",
  ]);
});

test("with no string vocabulary there is nothing to suggest", () => {
  const vocab = vocabulary();
  const prefixes = new Set(["hover:", "focus:", "md:"]);
  assert.equal(suggestFor("hover:bg-primry", prefixes, vocab), undefined);
  assert.equal(nearestSuggestion("xyzzy-qqq-zzz", vocab), undefined);
});

test("an interpolated fragment teaches static literals instead of guessing", () => {
  const message = formatStrictClassesError([
    {
      file: "src/orders.ts",
      cls: "msg-dot${c.online",
      suggestion: undefined,
    },
  ]);
  assert.match(message, /msg-dot\$\{c\.online/);
  assert.match(message, /static literal/);
});

test("checkStrictClasses throws in builds and warns in dev", async () => {
  const base = {
    files: new Map([["/r/a.tsx", '<div class="bogus-xyz">x</div>']]),
    matched: new Set<string>(),
    themes: { ...designLanguages },
    root: "/r",
  };
  await assert.rejects(
    checkStrictClasses({ ...base, envMode: "build", report: () => {} }),
    /bogus-xyz/,
  );
  await assert.rejects(
    checkStrictClasses({
      ...base,
      strict: true,
      envMode: "dev",
      report: () => {},
    }),
    /bogus-xyz/,
  );
  const warnings: string[] = [];
  await checkStrictClasses({
    ...base,
    envMode: "dev",
    report: (message) => warnings.push(message),
  });
  assert(warnings.some((warning) => warning.includes("bogus-xyz")));
  await checkStrictClasses({
    ...base,
    strict: false,
    envMode: "build",
    report: () => {
      throw new Error("must stay silent");
    },
  });
});
