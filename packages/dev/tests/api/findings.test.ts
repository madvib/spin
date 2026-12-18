import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test } from "bun:test";
/**
 * The findings procedures, over the wire.
 *
 * The daemon is the transport: the rules are the diagnostics' own and the
 * files are the project's own, and what is tested here is the crossing —
 * that a caller learns what the lints say, that a fix lands in the file,
 * and that the corpus's two facts arrive with the actions that settle
 * them.
 */

import assert, { deepStrictEqual } from "node:assert/strict";
import { createSpinClient, setProjectRoot } from "../../src/api/index.ts";
import shippedLanguage from "../../../theme/src/languages/editorial.json" with {
  type: "json",
};
import { RPCHandler } from "@orpc/server/fetch";
import { router } from "../../src/api/index.ts";

/** The daemon, served on an ephemeral port, over a project. */
function serve(root: string) {
  setProjectRoot(root);
  const handler = new RPCHandler(router);
  const server = Bun.serve({
    port: 0,
    async fetch(request) {
      const { response } = await handler.handle(request, { prefix: "/rpc" });
      return response ?? new Response("Not Found", { status: 404 });
    },
  });
  return {
    server,
    client: createSpinClient(`http://localhost:${server.port}/rpc`),
  };
}

/** A project with a theme and a source file that has something to report. */
async function project(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "spin-"));
  await mkdir(`${root}/spin/spin`, { recursive: true });
  await writeFile(`${root}/spin/spin/tokens.json`, JSON.stringify(shippedLanguage));
  await mkdir(`${root}/src`);
  await writeFile(
    `${root}/src/app.tsx`,
    `export const App = () => (
  <div className="not-a-class">
    <button className="text-sm">Save</button>
  </div>
);
`,
  );
  await writeFile(
    `${root}/vite.config.ts`,
    `import { spin } from "@spinjs/dev/plugin";

export default {
  plugins: [
    spin.vite(),
  ],
};
`,
  );
  return root;
}

test("the findings cross the wire, grouped by the rule that said them", async () => {
  const root = await project();
  const { server, client } = serve(root);
  try {
    const report = await client.findings.list({});
    const findings = report.groups.flatMap((group) => group.findings);
    const unknown = findings.find((finding) =>
      finding.ruleId === "spin/closed-vocabulary"
    );
    assert(unknown !== undefined, "the finding did not cross");
    deepStrictEqual(unknown.file, "src/app.tsx");
    deepStrictEqual(
      unknown.remedy,
      "Replace `not-a-class` with a typed ui() call or a semantic primitive. If this file contains legacy non-Spin UI, exclude its path via `!` negations in `include` in `spin.ts` instead of suppressing with shortcuts.",
    );
    deepStrictEqual(unknown.fixable, false);
    deepStrictEqual(report.files, 2);
  } finally {
    await server.stop();
    await rm(root, { recursive: true });
  }
});

test("a script finding crosses the wire with its autofix", async () => {
  const root = await project();
  const { server, client } = serve(root);
  try {
    const report = await client.findings.list({});
    const finding = report.groups.flatMap((group) => group.findings).find(
      (candidate) => candidate.message.includes("text-sm"),
    );
    assert(finding !== undefined, "the text-sm finding did not cross");
    deepStrictEqual(finding.fixable, true);
  } finally {
    await server.stop();
    await rm(root, { recursive: true });
  }
});

test("a bag finding crosses the wire with an applicable fix", async () => {
  const root = await project();
  const bagFile = `${root}/src/example.spin`;
  const classToken = "zzz-bag-dead";
  const source = `<button {...s.Trigger({ base: "${classToken}", open: ui({}) })}>Go</button>\n`;
  await writeFile(bagFile, source);
  const { server, client } = serve(root);
  try {
    const report = await client.findings.list({});
    const finding = report.groups
      .flatMap((group) => group.findings)
      .find((candidate) =>
        candidate.file === "src/example.spin" &&
        candidate.ruleId === "spin/closed-vocabulary" &&
        candidate.message.includes(classToken)
      );
    assert(finding !== undefined, "the bag finding did not cross the wire");
    deepStrictEqual(finding.fixable, true);

    const fixed = await client.findings.fix({
      file: finding.file,
      ruleId: finding.ruleId,
      line: finding.line,
      column: finding.column,
    });
    deepStrictEqual(fixed.applied, true);
    const text = await readFile(bagFile, "utf8");
    const base = /base: "([^"]*)"/.exec(text)?.[1];
    deepStrictEqual(base, "");
    assert(text.includes("open: ui({})"), "the other bag entry survived");
  } finally {
    await server.stop();
    await rm(root, { recursive: true });
  }
});

test("a typed host-zone finding crosses findings list and has no mechanical fix", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-zone-findings-"));
  await mkdir(`${root}/spin/brand`, { recursive: true });
  await writeFile(`${root}/spin/brand/tokens.json`, JSON.stringify(shippedLanguage));
  await writeFile(
    `${root}/spin.ts`,
    `export default ${JSON.stringify({
      themes: { brand: shippedLanguage },
      utilities: ["layout", "spacing"],
    })};\n`,
  );
  await mkdir(`${root}/src`, { recursive: true });
  const source = [
    'import { ui } from "@spinjs/spinnaret";',
    'export const Page = () => ui({ display: "flex", color: "red" });',
    "",
  ].join("\n");
  await writeFile(`${root}/src/page.tsx`, source);
  const { server, client } = serve(root);
  try {
    const report = await client.findings.list({});
    const finding = report.groups
      .flatMap((group) => group.findings)
      .find((candidate) =>
        candidate.file === "src/page.tsx" &&
        candidate.message.includes('ui() property "color"')
      );
    assert(finding !== undefined, "the typed zone finding crosses the wire");
    deepStrictEqual(finding.ruleId, "spin/closed-vocabulary");
    deepStrictEqual(finding.line, 2);
    deepStrictEqual(finding.column, source.split("\n")[1]!.indexOf("color:") + 1);
    deepStrictEqual(finding.fixable, false);

    const fixed = await client.findings.fix({
      file: finding.file,
      ruleId: finding.ruleId,
      line: finding.line,
      column: finding.column,
    });
    deepStrictEqual(fixed.applied, false);
    deepStrictEqual(fixed.error, "This finding has no mechanical fix.");
    deepStrictEqual(await readFile(`${root}/src/page.tsx`, "utf8"), source);
  } finally {
    await server.stop();
    await rm(root, { recursive: true, force: true });
  }
});
