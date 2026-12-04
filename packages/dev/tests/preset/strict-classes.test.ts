import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "bun:test";
import assert from "node:assert/strict";
import { spin } from "../../src/plugin/plugin.ts";
import { designLanguages } from "@spinjs/theme";
import {
  candidatesInFile,
  checkStrictClasses,
  deadClasses,
  formatStrictClassesError,
  nearestSuggestion,
  suggestFor,
} from "@spinjs/build";
import { describeCatalog } from "@spinjs/preset";
import { primitiveVariants } from "@spinjs/preset";
import { animationVariants } from "@spinjs/preset";
import { parseTokens } from "@spinjs/theme";

type ViteOptions = {
  configResolved?: (config: { root: string; command: string }) => void;
  resolveId?: (id: string) => string | null | Promise<string | null>;
  load?: (id: string) => Promise<string | null> | string | null;
};

async function stylesheetStage(
  stages: readonly ViteOptions[],
): Promise<ViteOptions> {
  for (const stage of stages) {
    if ((await stage.resolveId?.("uno.css")) != null) return stage;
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
  const trees = Object.values(designLanguages).flatMap((document) => {
    const parsed = parseTokens(document as Parameters<typeof parseTokens>[0]);
    return parsed.ok ? [parsed.tree] : [];
  });
  return new Set([
    ...trees.flatMap((tree) =>
      describeCatalog(tree).flatMap((section) => section.utilities),
    ),
    ...primitiveVariants(),
    ...animationVariants(),
  ]);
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
      () => Promise.resolve(plugin.load!("/__uno.css")),
      /bg-primry.*src\/App\.tsx.*bg-primary/s,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("the production gate accepts a shipped icon and reports a missing glyph", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "src/index.html": '<i class="i-lucide-home i-lucide-spin-nonexistent-glyph"></i>',
  });
  try {
    const plugin = await stylesheetStage(spin.vite() as unknown as ViteOptions[]);
    plugin.configResolved?.({ root, command: "build" });
    await assert.rejects(
      () => Promise.resolve(plugin.load!("/__uno.css")),
      /i-lucide-spin-nonexistent-glyph.*generates no CSS/s,
    );
    await writeFile(join(root, "src/index.html"), '<i class="i-lucide-home"></i>');
    const next = await stylesheetStage(spin.vite() as unknown as ViteOptions[]);
    next.configResolved?.({ root, command: "build" });
    const css = await next.load!("/__uno.css");
    assert.match(String(css), /i-lucide-home/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 30_000);

test("a shortcut can use a shipped icon and reports a missing glyph", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "spin/shortcuts.json": JSON.stringify({ appicon: "i-lucide-home" }),
    "src/index.html": '<i class="appicon"></i>',
  });
  try {
    const plugin = await stylesheetStage(spin.vite() as unknown as ViteOptions[]);
    plugin.configResolved?.({ root, command: "build" });
    const css = await plugin.load!("/__uno.css");
    assert.match(String(css), /appicon/);
    await writeFile(join(root, "spin/shortcuts.json"), JSON.stringify({ appicon: "i-lucide-spin-nonexistent-glyph" }));
    const invalid = await stylesheetStage(spin.vite() as unknown as ViteOptions[]);
    invalid.configResolved?.({ root, command: "build" });
    await assert.rejects(
      () => Promise.resolve(invalid.load!("/__uno.css")),
      /appicon.*i-lucide-spin-nonexistent-glyph.*style nothing/s,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 30_000);

test("the default scan also checks a project with a nonstandard source directory", async () => {
  const root = await fixture({
    "spin/local/tokens.json": JSON.stringify(designLanguages.minimal),
    "ui/screens/settings.tsx": 'export default () => <main className="bg-primry">Settings</main>;\n',
  });
  try {
    const plugin = await stylesheetStage(spin.vite() as unknown as ViteOptions[]);
    plugin.configResolved?.({ root, command: "build" });
    await assert.rejects(
      () => Promise.resolve(plugin.load!("/__uno.css")),
      /bg-primry.*ui\/screens\/settings\.tsx.*bg-primary/s,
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
    const id = await plugin.resolveId!("uno.css");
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
    const id = await plugin.resolveId!("uno.css");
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
    const id = await plugin.resolveId!("uno.css");
    assert(id);
    let message = "";
    try {
      await plugin.load!(id);
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    assert.match(message, /bg-primry/);
    assert.match(message, /src\/index\.html/);
    assert.match(message, /bg-primary/);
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
      const id = await plugin.resolveId!("uno.css");
      assert(id);
      const css = await plugin.load!(id);
      assert(typeof css === "string" && css.length > 0);
    } finally {
      console.warn = original;
    }
    assert(
      warnings.some(
        (warning) =>
          warning.includes("bg-primry") && warning.includes("bg-primary"),
      ),
    );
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
    const id = await plugin.resolveId!("uno.css");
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
    "src/index.html": '<div class="p-4 text-primary">hi</div>\n',
  });
  try {
    const stages = spin.vite({
      content: { filesystem: [`${root}/src/**/*.html`] },
    }) as unknown as ViteOptions[];
    const plugin = await stylesheetStage(stages);
    plugin.configResolved?.({ root, command: "build" });
    const id = await plugin.resolveId!("uno.css");
    assert(id);
    const css = await plugin.load!(id);
    assert(typeof css === "string" && css.length > 0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("icon glyphs, variant cores, and shortcuts never flag", async () => {
  const vocab = vocabulary();
  const prefixes = new Set(["hover:", "focus:", "md:"]);
  assert.deepEqual(
    await deadClasses({
      files: new Map([["/r/a.tsx", '<i class="i-lucide-folder"></i>']]),
      matched: new Set(["i-lucide-folder"]),
      themes: { ...designLanguages },
      root: "/r",
    }),
    [],
  );
  assert.deepEqual(
    await deadClasses({
      files: new Map([["/r/a.tsx", '<div class="hover:p-4 primary"></div>']]),
      matched: new Set(["hover:p-4", "primary"]),
      themes: { ...designLanguages },
      root: "/r",
    }),
    [],
  );
  assert.deepEqual(
    await deadClasses({
      files: new Map([["/r/a.tsx", '<div class="mine">x</div>']]),
      matched: new Set(["mine"]),
      themes: { ...designLanguages },
      shortcuts: { mine: "p-4 text-primary" },
      root: "/r",
    }),
    [],
  );
  assert(suggestFor("hover:p-4", prefixes, vocab) !== undefined);
  assert.equal(vocab.has("i-lucide-folder"), false);
});

test("a shortcut that spends a dead class is reported against the shortcut", async () => {
  const dead = await deadClasses({
    files: new Map(),
    matched: new Set(["mine"]),
    themes: { ...designLanguages },
    shortcuts: { mine: "p-4 bogus-xyz" },
    root: "/r",
  });
  assert(
    dead.some(
      (entry) => entry.shortcut === "mine" && entry.cls === "bogus-xyz",
    ),
  );
  assert.match(
    formatStrictClassesError(dead),
    /`mine` in the project configuration expands to `bogus-xyz`/,
  );
});

test("computed class names stay silent and unexpanded groups expand", async () => {
  const runtime = await import("@spinjs/components/runtime");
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

test("class-object keys are classes and condition literals stay silent", async () => {
  const runtime = await import("@spinjs/components/runtime");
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

test("class-array logical arms are checked as worn classes", async () => {
  const runtime = await import("@spinjs/components/runtime");
  const markup =
    '<button class={["flex", active && "bg-primary", disabled ? "opacity-50" : "opacity-25"]}>Go</button>';
  assert.deepEqual(candidatesInFile("button.spin", markup, runtime), [
    "flex",
    "bg-primary",
    "opacity-50",
    "opacity-25",
  ]);
});

test("the suggestion keeps the variant and stays silent on noise", () => {
  const vocab = vocabulary();
  const prefixes = new Set(["hover:", "focus:", "md:"]);
  assert.equal(
    suggestFor("hover:bg-primry", prefixes, vocab),
    "hover:bg-primary",
  );
  assert.equal(nearestSuggestion("xyzzy-qqq-zzz", vocab), undefined);
});

test("an interpolated fragment teaches static literals instead of guessing", () => {
  const message = formatStrictClassesError([
    {
      file: "src/orders.ts",
      cls: "msg-dot${c.online",
      suggestion: undefined,
      shortcut: undefined,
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
