import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "bun:test";
import assert, { deepStrictEqual, ok } from "node:assert/strict";
import { Linter } from "eslint";
import eslintPlugin from "../src/eslint.ts";
import { lintFiles } from "../src/service.ts";
import { clearIntegrationCache, loadSpinIntegration } from "@spinjs/server/project";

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

async function packageWorkspace(): Promise<{ workspace: string; pkg: string; app: string }> {
  const workspace = await mkdtemp(join(import.meta.dir, ".tmp-lint-package-"));
  const pkg = join(workspace, "packages/orbit");
  const app = join(workspace, "apps/site");
  await mkdir(join(pkg, "spin/amber"), { recursive: true });
  await mkdir(join(pkg, "spin/zebra"), { recursive: true });
  await mkdir(join(pkg, "spin/components/notice"), { recursive: true });
  await mkdir(join(pkg, "src"), { recursive: true });
  await mkdir(join(app, "src/legacy"), { recursive: true });
  await writeFile(
    join(workspace, "package.json"),
    JSON.stringify({ name: "workspace", private: true, workspaces: ["packages/*", "apps/*"] }),
  );
  await mkdir(join(workspace, "node_modules/@acme"), { recursive: true });
  await symlink(pkg, join(workspace, "node_modules/@acme/orbit"), "dir");
  await symlink(
    resolve(import.meta.dir, "../../../node_modules/@spinjs"),
    join(workspace, "node_modules/@spinjs"),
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
  const amber = { $extends: "minimal", modes: ["light", "dark"], color: { primary: { $value: "#0f766e" } } };
  const zebra = { $extends: "minimal", modes: ["light", "dark"], color: { primary: { $value: "#7c3aed" } } };
  await writeFile(join(pkg, "spin/amber/tokens.json"), JSON.stringify(amber));
  await writeFile(join(pkg, "spin/zebra/tokens.json"), JSON.stringify(zebra));
  await writeFile(join(pkg, "spin/components/notice/note.spin"), "<span>Orbit note</span>\n");
  await writeFile(
    join(pkg, "spin/manifest.gen.ts"),
    `import amber_tokens from "./amber/tokens.json" with { type: "json" };
import zebra_tokens from "./zebra/tokens.json" with { type: "json" };

export default {
  root: import.meta.dirname,
  brands: { "amber": amber_tokens, "zebra": zebra_tokens } as const,
  icons: { collection: "lucide" } as const,
  specifierPrefix: "@acme/orbit",
  componentsDirs: ["./components"] as const,
} as const;
`,
  );
  await writeFile(
    join(pkg, "spin/manifest.gen.js"),
    `import amber_tokens from "./amber/tokens.json" with { type: "json" };
import zebra_tokens from "./zebra/tokens.json" with { type: "json" };

export default {
  root: import.meta.dirname,
  brands: { "amber": amber_tokens, "zebra": zebra_tokens },
  icons: { collection: "lucide" },
  specifierPrefix: "@acme/orbit",
  componentsDirs: ["./components"],
};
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
  await writeFile(
    join(app, "package.json"),
    JSON.stringify({ name: "@acme/site", private: true, type: "module" }),
  );
  await writeFile(
    join(app, "spin.ts"),
    `import designSystem from "@acme/orbit";

export default designSystem({
  brand: "zebra",
  utilities: ["layout", "spacing"],
  include: ["src/**", "!src/legacy/**"],
});
`,
  );
  await writeFile(
    join(app, "src/App.tsx"),
    'export const App = () => <div className="bg-primary zzz-package-missing">x</div>;\n',
  );
  await writeFile(
    join(app, "src/legacy/Old.tsx"),
    'export const Old = () => <div className="zzz-legacy-missing">legacy</div>;\n',
  );
  await writeFile(
    join(pkg, "src/Tool.tsx"),
    'export const Tool = () => <div className="zzz-orbit-missing">tool</div>;\n',
  );
  return { workspace, pkg, app };
}

test("package design system lint agrees for its authoring root and the consumer app's brand policy", async () => {
  const { workspace, pkg, app } = await packageWorkspace();
  try {
    await loadSpinIntegration(pkg);
    const packageReport = await lintFiles([join(pkg, "src/Tool.tsx")], undefined, {
      rules: ["closed-vocabulary"],
    });
    ok(
      packageReport.findings.some((finding) =>
        finding.message.includes("zzz-orbit-missing"),
      ),
      JSON.stringify(packageReport),
    );

    const appReport = await lintFiles(
      [join(app, "src/App.tsx"), join(app, "src/legacy/Old.tsx")],
      undefined,
      { rules: ["closed-vocabulary"] },
    );
    const appFindings = appReport.findings.filter((finding) =>
      finding.file.endsWith("src/App.tsx"),
    );
    ok(
      appFindings.some((finding) => finding.message.includes("zzz-package-missing")),
      "the consumer reports unknown classes under the package design system",
    );
    ok(
      appFindings.some((finding) => finding.message.includes("bg-primary")),
      "the consumer's utility tiers apply to the selected package brand",
    );
    deepStrictEqual(
      appReport.findings.filter((finding) => finding.file.endsWith("src/legacy/Old.tsx")),
      [],
      "the legacy negation in spin.ts scopes the diagnostic",
    );
  } finally {
    clearIntegrationCache(pkg);
    clearIntegrationCache(app);
    await rm(workspace, { recursive: true, force: true });
  }
});
