import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { CliUsageError, parseArgs, run } from "../../src/cli/main.ts";

/**
 * The CLI, on its own.
 *
 * The CLI reads the command line, asks the service, and prints what came
 * back. The rules themselves live behind the oxlint and ESLint plugins;
 * what matters here is that each remaining command reads its arguments and
 * a script can read the answer.
 */

test("an option the CLI does not know is a usage error", () => {
  let thrown: unknown;
  try {
    parseArgs(["brand", "list", "--nonsense"]);
  } catch (error) {
    thrown = error;
  }
  deepStrictEqual(thrown instanceof CliUsageError, true);
});

test("the retired lint command points at the linters", () => {
  let thrown: unknown;
  try {
    parseArgs(["lint", "src"]);
  } catch (error) {
    thrown = error;
  }
  deepStrictEqual(thrown instanceof CliUsageError, true);
  deepStrictEqual((thrown as Error).message.includes("oxlint or ESLint"), true);
});

test("a command the CLI does not know is a usage error", () => {
  let thrown: unknown;
  try {
    parseArgs(["diagnose", "src"]);
  } catch (error) {
    thrown = error;
  }
  deepStrictEqual(thrown instanceof CliUsageError, true);
});

test("the init command leaves headless defaults out of parsing", () => {
  const command = parseArgs(["init"]);
  deepStrictEqual(command.kind, "init");
  if (command.kind !== "init") return;
  deepStrictEqual(command.name, undefined);
  deepStrictEqual(command.language, undefined);
  deepStrictEqual(command.bundler, undefined);
  deepStrictEqual(command.yes, false);
});

test("the init command carries its flags", () => {
  const command = parseArgs([
    "init",
    "--name",
    "brand",
    "--language",
    "nordic",
    "--bundler",
    "rspack",
    "--root",
    "/tmp/x",
    "--from",
    "existing-brand",
    "--yes",
  ]);
  deepStrictEqual(command.kind, "init");
  if (command.kind !== "init") return;
  deepStrictEqual(command.name, "brand");
  deepStrictEqual(command.language, "nordic");
  deepStrictEqual(command.bundler, "rspack");
  deepStrictEqual(command.root, "/tmp/x");
  deepStrictEqual(command.from, "existing-brand");
  deepStrictEqual(command.yes, true);
});

test("the studio command defaults to the current directory", () => {
  const command = parseArgs(["studio"]);
  deepStrictEqual(command.kind, "studio");
  if (command.kind !== "studio") return;
  deepStrictEqual(command.port, undefined);
  deepStrictEqual(command.host, undefined);
});

test("the studio command carries its port and host", () => {
  const command = parseArgs(["studio", "--root", "/tmp/x", "--port", "8080", "--host", "0.0.0.0"]);
  deepStrictEqual(command.kind, "studio");
  if (command.kind !== "studio") return;
  deepStrictEqual(command.root, "/tmp/x");
  deepStrictEqual(command.port, 8080);
  deepStrictEqual(command.host, "0.0.0.0");
});

test("the studio command refuses a port that is not a port", () => {
  let thrown: unknown;
  try {
    parseArgs(["studio", "--port", "http"]);
  } catch (error) {
    thrown = error;
  }
  deepStrictEqual(thrown instanceof CliUsageError, true);
});

test("the brand command reads its action and name", () => {
  const command = parseArgs(["brand", "analyze", "brand"]);
  deepStrictEqual(command.kind, "brand");
  if (command.kind !== "brand") return;
  deepStrictEqual(command.action, "analyze");
  deepStrictEqual(command.name, "brand");
  deepStrictEqual(command.contract, false);
  deepStrictEqual(command.migrate, false);
});

test("the brand command reads the contract set from positionals or the flag", () => {
  const positional = parseArgs(["brand", "analyze", "--contract", "full", "narrow"]);
  deepStrictEqual(positional.kind, "brand");
  if (positional.kind !== "brand") return;
  deepStrictEqual(positional.contract, true);
  deepStrictEqual(positional.contractThemes, ["full", "narrow"]);
  deepStrictEqual(positional.name, undefined);
  const comma = parseArgs(["brand", "analyze", "--contract", "full,narrow"]);
  deepStrictEqual(comma.kind, "brand");
  if (comma.kind !== "brand") return;
  deepStrictEqual(comma.contractThemes, ["full", "narrow"]);
  const flagged = parseArgs(["brand", "analyze", "--contract=full,narrow", "--migrate"]);
  deepStrictEqual(flagged.kind, "brand");
  if (flagged.kind !== "brand") return;
  deepStrictEqual(flagged.contract, true);
  deepStrictEqual(flagged.contractThemes, ["full", "narrow"]);
  deepStrictEqual(flagged.migrate, true);
});

test("the brand command needs an action it knows", () => {
  let thrown: unknown;
  try {
    parseArgs(["brand", "scaffold", "brand"]);
  } catch (error) {
    thrown = error;
  }
  deepStrictEqual(thrown instanceof CliUsageError, true);
});

test("the component command reads its action, name, and example", () => {
  const command = parseArgs(["component", "copy", "tree-view", "basic"]);
  deepStrictEqual(command.kind, "component");
  if (command.kind !== "component") return;
  deepStrictEqual(command.action, "copy");
  deepStrictEqual(command.name, "tree-view");
  deepStrictEqual(command.example, "basic");
});

test("the component list needs no name", () => {
  const command = parseArgs(["component", "list"]);
  deepStrictEqual(command.kind, "component");
  if (command.kind !== "component") return;
  deepStrictEqual(command.action, "list");
  deepStrictEqual(command.name, undefined);
});

test("init writes a theme and a bundler config into a fresh root", async () => {
  const dir = await mkdtemp(join(tmpdir(), "spin-cli-init-"));
  try {
    const lines: string[] = [];
    const code = await run(
      [
        "init",
        "--root",
        dir,
        "--name",
        "brand",
        "--language",
        "neobrutalist",
        "--bundler",
        "rspack",
        "--yes",
      ],
      (line) => lines.push(line),
      () => {},
    );
    deepStrictEqual(code, 0);
    deepStrictEqual(lines[0], "Initialized spin/brand/tokens.json (neobrutalist, rspack)");
    assert(lines[1]?.includes(".mcp.json"), lines.join("\n"));
    const written = JSON.parse(
      await readFile(join(dir, "spin", "brand", "tokens.json"), "utf8"),
    ) as Record<string, unknown>;
    deepStrictEqual(written["$extends"], "neobrutalist");
    deepStrictEqual(written["color"], undefined);
    const config = await readFile(join(dir, "rspack.config.ts"), "utf8");
    deepStrictEqual(config.includes("spin.rspack()"), true);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("init --from preserves the copied brand document", async () => {
  const dir = await mkdtemp(join(tmpdir(), "spin-cli-from-"));
  try {
    const sourceDir = join(dir, "spin", "source");
    await mkdir(sourceDir, { recursive: true });
    const source =
      JSON.stringify(
        {
          $extends: "minimal",
          modes: ["light", "dark"],
          color: { primary: { $type: "color", $value: "#123456" } },
        },
        null,
        2,
      ) + "\n";
    await writeFile(join(sourceDir, "tokens.json"), source);
    const code = await run(
      ["init", "--root", dir, "--name", "copied", "--from", "source", "--yes"],
      () => {},
      () => {},
    );
    deepStrictEqual(code, 0);
    deepStrictEqual(await readFile(join(dir, "spin", "copied", "tokens.json"), "utf8"), source);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("init refuses an unknown design language", async () => {
  const dir = await mkdtemp(join(tmpdir(), "spin-cli-init-bad-"));
  try {
    const warns: string[] = [];
    const code = await run(
      ["init", "--root", dir, "--name", "brand", "--language", "nordic", "--yes"],
      () => {},
      (line) => warns.push(line),
    );
    deepStrictEqual(code, 2, "the unknown language refuses");
    deepStrictEqual(
      warns.some(
        (line) => line.includes("unknown design language") && line.includes("neobrutalist"),
      ),
      true,
      "the refusal names the language and the valid set",
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("help answers as a command and as a flag", async () => {
  for (const argv of [["help"], ["--help"], ["-h"]]) {
    const lines: string[] = [];
    const code = await run(
      argv,
      (line) => lines.push(line),
      () => {},
    );
    deepStrictEqual(code, 0);
    deepStrictEqual(lines[0]?.startsWith("spin — "), true);
    const text = lines.join("\n");
    deepStrictEqual(text.includes("--prefix <prefix>"), true);
    deepStrictEqual(text.includes("Commands:"), true);
    deepStrictEqual(text.includes("init        scaffold a project"), true);
    deepStrictEqual(text.includes("Options for init:"), true);
    deepStrictEqual(text.includes("Options for primitive:"), true);
    deepStrictEqual(text.includes("--format <text|json>"), true);
  }
});

test("the brand command refuses an unknown action", async () => {
  // No scaffold to print: the brand surface reads, analyzes, and renames,
  // and an action it does not know is a usage error, not a document.
  const lines: string[] = [];
  const warns: string[] = [];
  const code = await run(
    ["brand", "scaffold"],
    (line) => lines.push(line),
    (line) => warns.push(line),
  );
  deepStrictEqual(code, 2);
  deepStrictEqual(
    warns.some((line) => line.includes("list, analyze, or rename")),
    true,
  );
});

test("the brand analyze judges one theme and fails on an invalid one", async () => {
  // A named theme is analyzed alone; an invalid theme exits 1 with the
  // issue on stdout as `<path>: <message>`.
  const dir = await mkdtemp(join(tmpdir(), "spin-cli-theme-"));
  try {
    const { designLanguages } = await import("@spinjs/theme");
    const doc = structuredClone(designLanguages.minimal) as unknown as Record<string, unknown>;
    delete (doc["color"] as Record<string, unknown>)["text"];
    await import("node:fs/promises").then((fs) =>
      fs.mkdir(join(dir, "spin", "broken"), { recursive: true }),
    );
    await writeFile(join(dir, "spin", "broken", "tokens.json"), JSON.stringify(doc, null, 2));
    const lines: string[] = [];
    const code = await run(
      ["brand", "analyze", "broken", "--root", dir],
      (line) => lines.push(line),
      () => {},
    );
    deepStrictEqual(code, 1);
    deepStrictEqual(lines[0], "broken");
    deepStrictEqual(
      lines.some((line) => line.includes("color.text")),
      true,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("brand analyze names code files inside the themes directory", async () => {
  // A themes directory holds documents, not modules: a `.ts` file inside
  // it is said aloud so it can move out.
  const dir = await mkdtemp(join(tmpdir(), "spin-cli-theme-"));
  try {
    const { designLanguages } = await import("@spinjs/theme");
    await import("node:fs/promises").then((fs) =>
      fs.mkdir(join(dir, "spin", "fine"), { recursive: true }),
    );
    await writeFile(
      join(dir, "spin", "fine", "tokens.json"),
      JSON.stringify(designLanguages.minimal, null, 2),
    );
    await writeFile(join(dir, "spin", "theme.ts"), "export const x = 1;\n");
    const warns: string[] = [];
    const code = await run(
      ["brand", "analyze", "fine", "--root", dir],
      () => {},
      (line) => warns.push(line),
    );
    deepStrictEqual(code, 0);
    deepStrictEqual(
      warns.some(
        (line) =>
          line.includes(join("spin", "theme.ts")) &&
          line.includes("code inside the themes directory"),
      ),
      true,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("the theme analyze without a name validates every shipped brand", async () => {
  // No name means every brand is read and judged on its own document: each
  // line names its brand, and one invalid brand fails the run.
  const { designLanguages } = await import("@spinjs/theme");
  const split = await mkdtemp(join(tmpdir(), "spin-cli-theme-"));
  try {
    const full = structuredClone(designLanguages.minimal) as unknown as Record<string, unknown>;
    await import("node:fs/promises").then((fs) =>
      fs.mkdir(join(split, "spin", "full"), { recursive: true }),
    );
    await import("node:fs/promises").then((fs) =>
      fs.mkdir(join(split, "spin", "narrow"), { recursive: true }),
    );
    await writeFile(join(split, "spin", "full", "tokens.json"), JSON.stringify(full, null, 2));
    await writeFile(join(split, "spin", "narrow", "tokens.json"), JSON.stringify(full, null, 2));
    const lines: string[] = [];
    const code = await run(
      ["brand", "analyze", "--root", split],
      (line) => lines.push(line),
      () => {},
    );
    deepStrictEqual(code, 0);
    deepStrictEqual(
      lines.some((line) => line.includes("full") && line.includes("valid")),
      true,
    );
    deepStrictEqual(
      lines.some((line) => line.includes("narrow") && line.includes("valid")),
      true,
    );
    const json: string[] = [];
    const jsonCode = await run(
      ["brand", "analyze", "--root", split, "--format", "json"],
      (line) => json.push(line),
      () => {},
    );
    deepStrictEqual(jsonCode, 0);
    const report = JSON.parse(json.join("\n")) as {
      brands: Array<{ name: string; valid: boolean }>;
    };
    deepStrictEqual(
      report.brands.map((brand) => brand.name).sort(),
      ["full", "narrow"],
    );
    deepStrictEqual(report.brands.every((brand) => brand.valid), true);
  } finally {
    await rm(split, { recursive: true, force: true });
  }
});

test("CLI brand and component commands discover a package design system's brands and tag prefix", async () => {
  const workspace = await mkdtemp(join(import.meta.dir, ".tmp-cli-package-"));
  const pkg = join(workspace, "packages/orbit");
  try {
    await mkdir(join(pkg, "spin/amber"), { recursive: true });
    await mkdir(join(pkg, "spin/zebra"), { recursive: true });
    await mkdir(join(pkg, "spin/components/notice"), { recursive: true });
    await symlink(
      resolve(import.meta.dir, "../../../../node_modules"),
      join(pkg, "node_modules"),
      "dir",
    );
    await writeFile(
      join(pkg, "package.json"),
      JSON.stringify({
        name: "@acme/orbit",
        version: "0.1.0",
        type: "module",
        exports: { ".": { types: "./index.d.ts", default: "./index.js" } },
      }),
    );
    await writeFile(
      join(pkg, "spin/amber/tokens.json"),
      JSON.stringify({ $extends: "minimal", modes: ["light", "dark"], color: { primary: { $value: "#0f766e" } } }),
    );
    await writeFile(
      join(pkg, "spin/zebra/tokens.json"),
      JSON.stringify({ $extends: "minimal", modes: ["light", "dark"], color: { primary: { $value: "#7c3aed" } } }),
    );
    await writeFile(
      join(pkg, "spin/components/notice/note.spin"),
      '<button type="button">Orbit note</button>\n',
    );
    await writeFile(
      join(pkg, "spin/manifest.gen.ts"),
      `import amber_tokens from "./amber/tokens.json" with { type: "json" };
import zebra_tokens from "./zebra/tokens.json" with { type: "json" };

export default {
  root: import.meta.dirname,
  brands: { "amber": amber_tokens, "zebra": zebra_tokens } as const,
  specifierPrefix: "@acme/orbit",
  componentsDirs: ["./components"] as const,
} as const;
`,
    );
    await writeFile(
      join(pkg, "spin/index.ts"),
      `import { createDesignSystem } from "@spinjs/dev/design-system";
import manifest from "./manifest.gen.ts";

export default createDesignSystem(manifest, { prefix: "nebula" });
`,
    );
    await writeFile(
      join(pkg, "index.js"),
      `import { createDesignSystem } from "@spinjs/dev/design-system";
import manifest from "./spin/manifest.gen.js";

export default createDesignSystem(manifest, { prefix: "nebula" });
`,
    );

    const brandsOut: string[] = [];
    const brandsCode = await run(
      ["brand", "list", "--root", pkg, "--format", "json"],
      (line) => brandsOut.push(line),
      () => {},
    );
    deepStrictEqual(brandsCode, 0);
    deepStrictEqual(JSON.parse(brandsOut.join("\n")), ["amber", "zebra"]);

    const componentsOut: string[] = [];
    const componentsCode = await run(
      ["component", "list", "--root", pkg, "--format", "json"],
      (line) => componentsOut.push(line),
      () => {},
    );
    deepStrictEqual(componentsCode, 0);
    const components = JSON.parse(componentsOut.join("\n")) as Array<{
      name: string;
      tag?: string;
      tags?: string[];
    }>;
    const note = components.find((entry) =>
      entry.tags?.includes("nebula-notice-note") || entry.tag === "nebula-notice-note",
    );
    deepStrictEqual(
      note?.tags?.[0],
      "nebula-notice-note",
      JSON.stringify(components.filter((entry) => entry.name === "notice/note")),
    );
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
});

test("init --yes on an empty app uses no detected linter", async () => {
  const dir = await mkdtemp(join(tmpdir(), "spin-cli-init-empty-"));
  try {
    const lines: string[] = [];
    const warnings: string[] = [];
    const code = await run(
      ["init", "--yes", "--root", dir],
      (line) => lines.push(line),
      (line) => warnings.push(line),
    );
    deepStrictEqual(code, 0);
    deepStrictEqual(lines[0], "Initialized spin/default/tokens.json (minimal, manual)");
    const tokens = JSON.parse(
      await readFile(join(dir, "spin", "default", "tokens.json"), "utf8"),
    ) as Record<string, unknown>;
    deepStrictEqual(tokens["$extends"], "minimal");
    await assert.rejects(readFile(join(dir, ".oxlintrc.json"), "utf8"));
    await assert.rejects(readFile(join(dir, "eslint.config.mjs"), "utf8"));
    assert(lines.some((line) => line.includes("No supported build config")), lines.join("\n"));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("the help text names the real init linter fallback", async () => {
  const lines: string[] = [];
  const code = await run(["help"], (line) => lines.push(line), () => {});
  deepStrictEqual(code, 0);
  assert(lines.some((line) => line.includes("default: detected, else none")), lines.join("\n"));
});

test("icons audit refuses --url and documents its local options", async () => {
  let thrown: unknown;
  try {
    parseArgs(["icons", "audit", "--url", "http://localhost:7463"]);
  } catch (error) {
    thrown = error;
  }
  deepStrictEqual(thrown instanceof CliUsageError, true);
  deepStrictEqual((thrown as Error).message.includes("does not accept --url"), true);

  const dir = await mkdtemp(join(tmpdir(), "spin-cli-audit-"));
  try {
    await mkdir(join(dir, "spin", "acme"), { recursive: true });
    await mkdir(join(dir, "src"), { recursive: true });
    await writeFile(
      join(dir, "spin", "acme", "icons.json"),
      JSON.stringify({ $extends: "minimal", library: "tabler", icons: { close: "x" } }),
    );
    await writeFile(join(dir, "src", "a.ts"), 'export const a = icon("close");\n');
    const lines: string[] = [];
    const code = await run(
      ["icons", "audit", "--root", dir, "--format", "json"],
      (line) => lines.push(line),
      () => {},
    );
    deepStrictEqual(code, 0);
    const report = JSON.parse(lines.join("\n")) as { brands: Array<{ name: string }> };
    deepStrictEqual(report.brands.map((brand) => brand.name), ["acme"]);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("primitive copy reports the target path and exits 2 on repeat without overwriting", async () => {
  const dir = await mkdtemp(join(tmpdir(), "spin-cli-copy-"));
  try {
    const lines: string[] = [];
    const code = await run(
      ["primitive", "copy", "button", "--root", dir],
      (line) => lines.push(line),
      () => {},
    );
    deepStrictEqual(code, 0);
    deepStrictEqual(lines, ["Copied button to spin/primitives/button.primitive.ts"]);
    const file = join(dir, "spin", "primitives", "button.primitive.ts");
    const edited = 'export const button = definePrimitive("button", { base: { display: "grid" } });\n';
    await writeFile(file, edited, "utf8");
    const warnings: string[] = [];
    const repeated = await run(
      ["primitive", "copy", "button", "--root", dir],
      () => {},
      (line) => warnings.push(line),
    );
    deepStrictEqual(repeated, 2);
    assert(warnings.some((line) => line.includes("spin/primitives/button.primitive.ts")), warnings.join("\n"));
    assert(warnings.some((line) => line.includes("already exists")), warnings.join("\n"));
    deepStrictEqual(await readFile(file, "utf8"), edited);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
