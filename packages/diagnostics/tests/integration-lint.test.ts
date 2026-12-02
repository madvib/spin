import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import assert, { deepStrictEqual, ok } from "node:assert/strict";
import { Linter } from "eslint";
import eslintPlugin from "../src/eslint.ts";
import { lintFiles } from "../src/service.ts";
import { loadSpinIntegration } from "@spinjs/server/project";

/**
 * A project governed only by `spin.ts`: no `spin/` directory, no Spin
 * options in any linter config. The integration selects layout-only
 * utility tiers and keeps every path but the legacy tree in scope.
 */
const SPIN_TS = `export default {
  themes: {},
  utilities: ["layout", "spacing"],
  include: ["**/*", "!src/legacy/**"],
};
`;

const APP = `export function App() {
  return (
    <div className="bg-primary p-4">
      <span className="zzz-unknown-xyz">x</span>
    </div>
  );
}
`;

const LEGACY = `export function Old() {
  return <span className="zzz-unknown-xyz">legacy</span>;
}
`;

async function fixture(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "spin-int-lint-"));
  await mkdir(join(root, "src/legacy"), { recursive: true });
  await writeFile(join(root, "spin.ts"), SPIN_TS);
  await writeFile(join(root, "src/App.tsx"), APP);
  await writeFile(join(root, "src/legacy/Old.tsx"), LEGACY);
  return root;
}

/** The plugin, in ESLint's own types. */
const typed = eslintPlugin as never;

test("spin.ts alone governs vocabulary, tiers, and scope across service, oxlint, and eslint", async () => {
  const root = await fixture();
  try {
    await loadSpinIntegration(root);

    // Service: the unknown class and the skin utility are reported in the
    // governed file; the legacy tree the include negation drops is silent.
    const report = await lintFiles(
      [join(root, "src/App.tsx"), join(root, "src/legacy/Old.tsx")],
      undefined,
      { rules: ["closed-vocabulary"] },
    );
    const appFindings = report.findings.filter((finding) =>
      finding.file.endsWith("src/App.tsx")
    );
    const legacyFindings = report.findings.filter((finding) =>
      finding.file.endsWith("src/legacy/Old.tsx")
    );
    ok(
      appFindings.some((finding) =>
        finding.message.includes("zzz-unknown-xyz")
      ),
      "the service reports the unknown class through spin.ts",
    );
    ok(
      appFindings.some((finding) =>
        finding.message.includes("bg-primary")
      ),
      "the service reports the skin utility through spin.ts tiers",
    );
    deepStrictEqual(legacyFindings, []);

    // ESLint: the same verdict through the real linter with zero Spin options.
    const { dirname } = await import("node:path");
    const linter = new Linter({
      configType: "flat",
      cwd: dirname(join(root, "src/App.tsx")),
    });
    const messages = linter.verify(
      APP,
      {
        files: ["**/*.tsx"],
        languageOptions: {
          parserOptions: { ecmaFeatures: { jsx: true } },
        },
        plugins: { spin: typed },
        rules: { "spin/closed-vocabulary": "error" },
      } as never,
      join(root, "src/App.tsx"),
    );
    ok(
      messages.some((message) =>
        String(message.message).includes("zzz-unknown-xyz")
      ),
      "eslint reports the unknown class through spin.ts",
    );
    ok(
      messages.some((message) => String(message.message).includes("bg-primary")),
      "eslint reports the skin utility through spin.ts tiers",
    );
    const legacyMessages = linter.verify(
      LEGACY,
      {
        files: ["**/*.tsx"],
        languageOptions: {
          parserOptions: { ecmaFeatures: { jsx: true } },
        },
        plugins: { spin: typed },
        rules: { "spin/closed-vocabulary": "error" },
      } as never,
      join(root, "src/legacy/Old.tsx"),
    );
    deepStrictEqual(
      legacyMessages.filter((message) =>
        String(message.ruleId ?? "").startsWith("spin/")
      ),
      [],
    );

    // oxlint: the same verdict through the real binary with zero Spin options.
    const config = join(root, ".oxlintrc.json");
    await writeFile(
      config,
      JSON.stringify({
        jsPlugins: [new URL("../../dev/src/diagnostics.ts", import.meta.url).pathname],
        rules: { "spin/closed-vocabulary": "error" },
      }),
    );
    const proc = Bun.spawn(
      [
        "bunx",
        "oxlint@1.85.0",
        "--config",
        config,
        "--format=json",
        join(root, "src/App.tsx"),
        join(root, "src/legacy/Old.tsx"),
      ],
      {
        cwd: new URL("../", import.meta.url).pathname,
        stdout: "pipe",
        stderr: "pipe",
      },
    );
    const [stdout, stderr, code] = await Promise.all([
      new Response(proc.stdout).arrayBuffer(),
      new Response(proc.stderr).arrayBuffer(),
      proc.exited,
    ]);
    if (code > 1) {
      throw new Error(
        `oxlint exited with ${code}: ${new TextDecoder().decode(stderr)}`,
      );
    }
    const text = new TextDecoder().decode(stdout);
    const parsed = JSON.parse(text.slice(text.indexOf("{"))) as {
      diagnostics: { message: string; code: string }[];
    };
    const spinDiagnostics = parsed.diagnostics.filter((diagnostic) =>
      diagnostic.code.startsWith("spin(")
    );
    const messagesText = spinDiagnostics
      .map((diagnostic) => diagnostic.message)
      .join("\n");
    assert(
      messagesText.includes("zzz-unknown-xyz"),
      `oxlint reports the unknown class through spin.ts: ${messagesText}`,
    );
    assert(
      messagesText.includes("bg-primary"),
      `oxlint reports the skin utility through spin.ts tiers: ${messagesText}`,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
