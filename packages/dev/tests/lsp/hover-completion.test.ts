/**
 * Hover and completion over every class-carrying attribute.
 *
 * Diagnostics read every spelling a class can appear in; hover and
 * completion must read the same ones, or the editor answers some classes
 * and stays silent on others. Literal classes generate no CSS in 0.4, so
 * the contract at every spelling — `class`, `classList={{ ... }}`,
 * `:class="..."`, and style-bag strings — is the same: hover names the
 * dead class, completion offers no literal utilities.
 */

import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "bun:test";
import { deepStrictEqual, ok } from "node:assert/strict";
import { classSitesOf, readProjectThemes, themeVariables } from "@spinjs/diagnostics";
import { designLanguages, editorialLanguage } from "@spinjs/theme";
import { completionsAt, hoverAt } from "../../src/lsp/features.ts";
import type { ThemeVariables } from "@spinjs/diagnostics";
import { clearIntegrationCache } from "@spinjs/server/project";
import { createState, handleMessage } from "../../src/lsp/server.ts";

/** A project with a theme, holding one document under each spelling. */
async function project(): Promise<{ root: string; uri: string; vueUri: string; text: string; vueText: string }> {
  const root = await mkdtemp(join(tmpdir(), "spin-lsp-"));
  await mkdir(`${root}/spin/spin`, { recursive: true });
  await writeFile(`${root}/spin/spin/tokens.json`, JSON.stringify(editorialLanguage));
  await mkdir(`${root}/src`);
  const text = `export const App = (active: boolean) => (
  <p class="bg-primary">plain</p>
  <div classList={{ "bg-primary": active }}>object</div>
);
`;
  await writeFile(`${root}/src/app.tsx`, text);
  // A bound class is Vue's own spelling, so it lives in a Vue file — the
  // same document a Vue author hovers. A plain list is the resting shape;
  // the opener admits the attribute, and the literal carries the class.
  const vueText = `<template>
  <div :class="bg-primary">bound</div>
</template>
`;
  await writeFile(`${root}/src/app.vue`, vueText);
  return { root, uri: `file://${root}/src/app.tsx`, vueUri: `file://${root}/src/app.vue`, text, vueText };
}

/** What the style engine answers for the fixture project, as the server fills them. */
function variablesFor(root: string): ThemeVariables {
  return themeVariables([
    ...Object.values(designLanguages),
    ...Object.values(readProjectThemes(root)),
  ]);
}

/** The hover over the `bg-primary` the line carries. */
function hovered(text: string, uri: string, root: string, line: string): string {
  const row = text.split("\n").find((candidate) => candidate.includes(line)) as string;
  const lines = text.split("\n");
  const at = lines.indexOf(row);
  const value = hoverAt(uri, text, at, row.indexOf("bg-primary") + 2, variablesFor(root))?.contents.value;
  ok(value !== undefined, `hover resolves bg-primary in ${line}`);
  return value;
}

test("hover answers the dead class under every class-carrying spelling", async () => {
  const { root, uri, vueUri, text, vueText } = await project();
  try {
    for (const line of [`class="bg-primary"`, `classList={{`]) {
      const value = hovered(text, uri, root, line);
      ok(
        value.includes("is not in the spin vocabulary"),
        `hover answers the dead class in ${line}: ${value}`,
      );
    }
    const value = hovered(vueText, vueUri, root, `:class=`);
    ok(
      value.includes("is not in the spin vocabulary"),
      `hover answers the dead class in :class=: ${value}`,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("completion offers no literal utility under every class-carrying spelling", async () => {
  const { root, uri, vueUri, text, vueText } = await project();
  try {
    const answers = variablesFor(root);
    const completed = (doc: string, docUri: string, docLine: number, character: number): void => {
      deepStrictEqual(
        completionsAt(docUri, doc, docLine, character, answers),
        [],
        "a literal class site completes nothing: the vocabulary is typed calls",
      );
    };
    const lines = text.split("\n");
    for (const needle of [`class="bg-primary"`, `classList={{`]) {
      const at = lines.findIndex((row) => row.includes(needle));
      const row = lines[at] as string;
      completed(text, uri, at, row.indexOf("bg-primary") + "bg-".length);
    }
    const vueLines = vueText.split("\n");
    const at = vueLines.findIndex((row) => row.includes(`:class=`));
    const row = vueLines[at] as string;
    completed(vueText, vueUri, at, row.indexOf("bg-primary") + "bg-".length);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("hover and completion read classes inside a style bag", async () => {
  const { root } = await project();
  const spinUri = `file://${root}/src/example.spin`;
  const spinText = `<button {...s.Trigger({ base: "bg-primary" })}>Go</button>\n`;
  try {
    await writeFile(`${root}/src/example.spin`, spinText);
    const answers = variablesFor(root);
    const at = spinText.indexOf("bg-primary") + "bg-".length;
    const hovered = hoverAt(spinUri, spinText, 0, at, answers)?.contents.value;
    ok(hovered?.includes("is not in the spin vocabulary"), `hover reads the bag class: ${hovered}`);
    deepStrictEqual(
      completionsAt(spinUri, spinText, 0, at, answers),
      [],
      "completion offers no literal utilities in a bag either",
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("the shared reader and hover agree on attribute and bag sites", async () => {
  const { root } = await project();
  const uri = `file://${root}/src/example.spin`;
  const text = `<div class="bg-primary"></div>\n<button {...s.Trigger({ base: "bg-primary" })}>Go</button>\n`;
  try {
    await writeFile(`${root}/src/example.spin`, text);
    const answers = variablesFor(root);
    const sites = classSitesOf(uri, text);
    for (const kind of ["attribute", "bag"] as const) {
      const site = sites.find((candidate) => candidate.kind === kind);
      ok(site?.classes.includes("bg-primary"), `the reader sees the ${kind} site`);
      if (site === undefined) continue;
      const rows = text.split("\n");
      const line = rows.findIndex((row) =>
        row.includes(kind === "attribute" ? "class=" : "s.Trigger(")
      );
      const character = (rows[line] ?? "").indexOf("bg-primary") + "bg-".length;
      const value = hoverAt(uri, text, line, character, answers)?.contents.value;
      ok(value?.includes("is not in the spin vocabulary"), `hover reads the ${kind} site: ${value}`);
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("LSP server resolves spin.ts-only projects for diagnostics and hover", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-lsp-int-"));
  try {
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(
      join(root, "spin.ts"),
      `export default { themes: { minimal: ${JSON.stringify(designLanguages.minimal)} }, utilities: ["layout", "spacing"] };\n`,
    );
    const file = join(root, "src/App.tsx");
    const text = `export const App = () => <div className="bg-primary flex">x</div>;\n`;
    await writeFile(file, text);

    const state = createState(root);
    const uri = `file://${file}`;
    const opened = await handleMessage(state, {
      jsonrpc: "2.0",
      method: "textDocument/didOpen",
      params: { textDocument: { uri, languageId: "typescriptreact", version: 1, text } },
    });
    const published = opened[0] as { params?: { diagnostics?: { message: string }[] } } | undefined;
    ok(
      published?.params?.diagnostics?.some((d) => d.message.includes("bg-primary")),
      "didOpen reports skin utility denied by spin.ts tiers",
    );

    const atBg = text.indexOf("bg-primary") + 3;
    const hovered = await handleMessage(state, {
      jsonrpc: "2.0",
      id: 2,
      method: "textDocument/hover",
      params: { textDocument: { uri }, position: { line: 0, character: atBg } },
    });
    const hoverVal = (hovered[0] as { result?: { contents?: { value?: string } } })?.result?.contents?.value ?? "";
    ok(hoverVal.includes("is not in the spin vocabulary"), `hover answers the dead class from spin.ts: ${hoverVal}`);

    const atFlex = text.indexOf("flex") + 2;
    const completed = await handleMessage(state, {
      jsonrpc: "2.0",
      id: 3,
      method: "textDocument/completion",
      params: { textDocument: { uri }, position: { line: 0, character: atFlex } },
    });
    const labels = ((completed[0] as { result?: { items?: { label: string }[] } })?.result?.items ?? []).map((i) => i.label);
    deepStrictEqual(labels, [], "completion offers no literal utilities, tiered or not");
  } finally {
    clearIntegrationCache(root);
    await rm(root, { recursive: true, force: true });
  }
});

async function packageLspWorkspace(): Promise<{ workspace: string; pkg: string; app: string }> {
  const workspace = await mkdtemp(join(import.meta.dir, ".tmp-lsp-package-"));
  const pkg = join(workspace, "packages/orbit");
  const app = join(workspace, "apps/site");
  await mkdir(join(pkg, "spin/amber"), { recursive: true });
  await mkdir(join(pkg, "spin/zebra"), { recursive: true });
  await mkdir(join(pkg, "src"), { recursive: true });
  await mkdir(join(app, "src"), { recursive: true });
  await writeFile(
    join(workspace, "package.json"),
    JSON.stringify({ name: "workspace", private: true, workspaces: ["packages/*", "apps/*"] }),
  );
  await mkdir(join(workspace, "node_modules/@acme"), { recursive: true });
  await symlink(pkg, join(workspace, "node_modules/@acme/orbit"), "dir");
  await symlink(
    resolve(import.meta.dir, "../../../../node_modules/@spinjs"),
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
  await writeFile(
    join(pkg, "spin/amber/tokens.json"),
    JSON.stringify({ $extends: "minimal", modes: ["light", "dark"], color: { primary: { $value: "#0f766e" } } }),
  );
  await writeFile(
    join(pkg, "spin/zebra/tokens.json"),
    JSON.stringify({ $extends: "minimal", modes: ["light", "dark"], color: { primary: { $value: "#7c3aed" } } }),
  );
  await writeFile(
    join(pkg, "spin/manifest.gen.ts"),
    `import amber_tokens from "./amber/tokens.json" with { type: "json" };
import zebra_tokens from "./zebra/tokens.json" with { type: "json" };

export default {
  root: import.meta.dirname,
  brands: { "amber": amber_tokens, "zebra": zebra_tokens } as const,
  specifierPrefix: "@acme/orbit",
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
  specifierPrefix: "@acme/orbit",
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
  include: ["src/**"],
});
`,
  );
  return { workspace, pkg, app };
}

test("LSP diagnostics and hover follow a package design system in authoring and consumer roots", async () => {
  const { workspace, pkg, app } = await packageLspWorkspace();
  try {
    const packageFile = join(pkg, "src/Tool.tsx");
    const packageText = `export const Tool = () => <div className="zzz-orbit-unknown">tool</div>;\n`;
    await writeFile(packageFile, packageText);
    const packageState = createState(pkg);
    const packageOpened = await handleMessage(packageState, {
      jsonrpc: "2.0",
      method: "textDocument/didOpen",
      params: {
        textDocument: {
          uri: `file://${packageFile}`,
          languageId: "typescriptreact",
          version: 1,
          text: packageText,
        },
      },
    });
    const packageDiagnostics =
      (packageOpened[0] as { params?: { diagnostics?: { message: string }[] } } | undefined)?.params
        ?.diagnostics ?? [];
    ok(
      packageDiagnostics.some((d) => d.message.includes("zzz-orbit-unknown")),
      "the package authoring root uses its local design-system entry",
    );

    const appFile = join(app, "src/App.tsx");
    const appText = `export const App = () => <div className="bg-primary zzz-consumer-unknown">x</div>;\n`;
    await writeFile(appFile, appText);
    const appState = createState(app);
    const appOpened = await handleMessage(appState, {
      jsonrpc: "2.0",
      method: "textDocument/didOpen",
      params: {
        textDocument: {
          uri: `file://${appFile}`,
          languageId: "typescriptreact",
          version: 1,
          text: appText,
        },
      },
    });
    const appDiagnostics =
      (appOpened[0] as { params?: { diagnostics?: { message: string }[] } } | undefined)?.params
        ?.diagnostics ?? [];
    ok(
      appDiagnostics.some((d) => d.message.includes("zzz-consumer-unknown")),
      "the consumer resolves the package brand vocabulary",
    );
    ok(
      appDiagnostics.some((d) => d.message.includes("bg-primary")),
      "the consumer policy applies skin tier denial to the package design system",
    );
    const hovered = await handleMessage(appState, {
      jsonrpc: "2.0",
      id: 9,
      method: "textDocument/hover",
      params: {
        textDocument: { uri: `file://${appFile}` },
        position: { line: 0, character: appText.indexOf("zzz-consumer-unknown") + 4 },
      },
    });
    const hoverValue =
      (hovered[0] as { result?: { contents?: { value?: string } } } | undefined)?.result?.contents
        ?.value ?? "";
    ok(hoverValue.includes("is not in the spin vocabulary"), hoverValue);
  } finally {
    clearIntegrationCache(pkg);
    clearIntegrationCache(app);
    await rm(workspace, { recursive: true, force: true });
  }
});
