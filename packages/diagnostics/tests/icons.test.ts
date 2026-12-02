import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test } from "bun:test";
import { deepStrictEqual, equal, match } from "node:assert/strict";
import { Linter } from "eslint";
import eslintPlugin from "../src/eslint.ts";
import { checkClosedVocabulary, type ClassFacts, type Facts } from "../src/core.ts";
import { fallbackAnswers } from "../src/engine-types.ts";
import { factsForFile, forgetFacts, judgedRoot } from "../src/provider.ts";
import { candidatesIn, warmVocabulary } from "../src/generated.ts";

/**
 * A brand that declares its icon set holds icon classes to it.
 *
 * Glyphs come from the icon preset, not the token vocabulary — so a
 * project that names no collection spends whatever resolves. A brand that
 * declares one in its `brand.json` holds every `i-*` class to the union
 * of the declared sets: a glyph from another collection is outside the
 * icon set, and the rule says so.
 * A glyph the project saved to `spin/icons/` passes by its exact name,
 * whatever set it came from.
 */

/** A project with a brand declaring the lucide set. */
async function project(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "spin-"));
  await mkdir(join(root, "spin", "acme"), { recursive: true });
  await writeFile(
    join(root, "spin", "acme", "tokens.json"),
    JSON.stringify({ $extends: "minimal", modes: ["light", "dark"] }),
  );
  await writeFile(
    join(root, "spin", "acme", "brand.json"),
    JSON.stringify({ name: "acme", icons: { collection: "lucide" } }),
  );
  await mkdir(join(root, "src"));
  await writeFile(join(root, "src", "page.tsx"), `export const x = 1;\n`);
  return root;
}

/** The findings the rule reports for one element. */
function reported(facts: Facts, classes: string): string[] {
  const node: ClassFacts = {
    tag: "i",
    classes: classes.split(/\s+/).filter(Boolean),
    position: { line: 1, column: 1 },
  };
  return checkClosedVocabulary(facts, node).map((finding) =>
    finding.data["cls"] ?? ""
  );
}

/** The facts for a project's page, warmed the way the service warms. */
async function factsOf(root: string): Promise<Facts> {
  const file = join(root, "src", "page.tsx");
  await warmVocabulary(judgedRoot(file), await candidatesIn([file]));
  forgetFacts(judgedRoot(file));
  return factsForFile(file, fallbackAnswers());
}

test("a glyph outside the declared set is reported, a glyph inside passes", async () => {
  const root = await project();
  try {
    const facts = await factsOf(root);
    deepStrictEqual(reported(facts, "i-tabler-home i-lucide-home"), ["i-tabler-home"]);
  } finally {
    await rm(root, { recursive: true });
  }
});

test("linter fixes preserve a rendered icon outside the declared collection", async () => {
  const root = await project();
  const source = 'export const App = () => <><i className="i-tabler-home text-sm zzz-bogus" /><i className="appicon" /></>;\n';
  const expected = 'export const App = () => <><i className="i-tabler-home type-label zzz-bogus" /><i className="appicon" /></>;\n';
  const file = join(root, "src", "page.jsx");
  try {
    await writeFile(file, source);
    await writeFile(join(root, "spin", "shortcuts.json"), JSON.stringify({ appicon: "i-tabler-home" }));
    const plugin = new URL("../../dev/src/diagnostics.ts", import.meta.url).pathname;
    const config = join(root, ".oxlintrc.json");
    await writeFile(config, JSON.stringify({ jsPlugins: [plugin], rules: { "spin/closed-vocabulary": "error" } }));
    const cwd = new URL("../", import.meta.url).pathname;
    async function oxlint(...args: string[]) {
      const proc = Bun.spawn(["bunx", "oxlint@1.85.0", "--config", config, ...args, file], { cwd, stdout: "pipe", stderr: "pipe" });
      const [stdout, stderr, exit] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
      equal(exit, 1, stderr);
      return stdout;
    }
    const raw = await oxlint("--format=json");
    const parsed = JSON.parse(raw.slice(raw.indexOf("{"))) as { diagnostics: { message: string }[] };
    const messages = parsed.diagnostics.map((diagnostic) => diagnostic.message).join("\n");
    match(messages, /i-tabler-home.*outside.*lucide/i);
    match(messages, /appicon.*i-tabler-home.*outside.*lucide/i);
    match(messages, /zzz-bogus.*generates no CSS/i);
    await oxlint("--fix");
    equal(await readFile(file, "utf8"), expected);

    const linter = new Linter({ configType: "flat", cwd: root });
    const result = linter.verifyAndFix(source, {
      files: ["**/*.jsx"],
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      plugins: { spin: eslintPlugin as never },
      rules: { "spin/closed-vocabulary": "error" },
    }, file);
    equal(result.output, expected);
    const eslintMessages = result.messages.map((message) => message.message).join("\n");
    match(eslintMessages, /i-tabler-home.*outside.*lucide/i);
    match(eslintMessages, /appicon.*i-tabler-home.*outside.*lucide/i);
  } finally {
    await rm(root, { recursive: true });
  }
}, 30_000);

test("a saved glyph passes by its exact name, whatever set it came from", async () => {
  const root = await project();
  try {
    await mkdir(join(root, "spin", "icons"));
    await writeFile(
      join(root, "spin", "icons", "star.json"),
      JSON.stringify({
        markup: "<svg></svg>",
        attribution: { collection: "tabler", author: null, license: null },
      }),
    );
    const facts = await factsOf(root);
    deepStrictEqual(reported(facts, "i-tabler-star i-tabler-home"), ["i-tabler-home"]);
  } finally {
    await rm(root, { recursive: true });
  }
});

test("a project that declares no set spends whatever resolves", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-"));
  try {
    await mkdir(join(root, "spin", "acme"), { recursive: true });
    await writeFile(
      join(root, "spin", "acme", "tokens.json"),
      JSON.stringify({ $extends: "minimal", modes: ["light", "dark"] }),
    );
    await writeFile(
      join(root, "spin", "acme", "brand.json"),
      JSON.stringify({ name: "acme" }),
    );
    await mkdir(join(root, "src"));
    await writeFile(join(root, "src", "page.tsx"), `export const x = 1;\n`);
    const facts = await factsOf(root);
    deepStrictEqual(reported(facts, "i-tabler-home i-lucide-home not-a-glyph"), ["not-a-glyph"]);
  } finally {
    await rm(root, { recursive: true });
  }
});

test("every brand's declared set is held to", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-"));
  try {
    for (const [name, collection] of [["acme", "lucide"], ["beta", "tabler"]] as const) {
      await mkdir(join(root, "spin", name), { recursive: true });
      await writeFile(
        join(root, "spin", name, "tokens.json"),
        JSON.stringify({ $extends: "minimal", modes: ["light", "dark"] }),
      );
      await writeFile(
        join(root, "spin", name, "brand.json"),
        JSON.stringify({ name, icons: { collection } }),
      );
    }
    await mkdir(join(root, "src"));
    await writeFile(join(root, "src", "page.tsx"), `export const x = 1;\n`);
    const facts = await factsOf(root);
    deepStrictEqual(reported(facts, "i-tabler-home i-lucide-home i-heroicons-home"), ["i-heroicons-home"]);
  } finally {
    await rm(root, { recursive: true });
  }
});
