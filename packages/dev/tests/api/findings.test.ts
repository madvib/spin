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
    `import { spin } from "@spinjs/preset";

export default {
  plugins: [
    spin.vite({
      shortcuts: {},
    }),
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
      "Replace `not-a-class` with Spin utilities or a semantic primitive. If this file contains legacy non-Spin UI, exclude its path via `!` negations in `include` in `spin.ts` instead of suppressing with shortcuts.",
    );
    deepStrictEqual(unknown.fixable, false);
    deepStrictEqual(report.files, 2);
  } finally {
    await server.stop();
    await rm(root, { recursive: true });
  }
});

test("a fix crosses the wire and lands in the file", async () => {
  const root = await project();
  const { server, client } = serve(root);
  try {
    const report = await client.findings.list({});
    const finding = report.groups.flatMap((group) => group.findings).find(
      (candidate) => candidate.fixable,
    );
    assert(finding !== undefined, "there was nothing to fix");

    const fixed = await client.findings.fix({
      file: finding.file,
      ruleId: finding.ruleId,
      line: finding.line,
      column: finding.column,
    });
    deepStrictEqual(fixed.applied, true);
    deepStrictEqual(fixed.error, null);

    const text = await readFile(`${root}/src/app.tsx`, "utf8");
    assert(
      !text.includes("text-sm"),
      `the removed utility is still in the file: ${text}`,
    );

    // The finding is gone because the code changed: the lints are run
    // again over the file as it now stands.
    const after = await client.findings.list({});
    deepStrictEqual(
      after.groups.flatMap((group) => group.findings).filter((candidate) =>
        candidate.message.includes("text-sm")
      ),
      [],
    );
  } finally {
    await server.stop();
    await rm(root, { recursive: true });
  }
});

test("a bag finding crosses the wire with an applicable fix", async () => {
  const root = await project();
  const bagFile = `${root}/src/example.spin`;
  const classToken = "zzz-bag-dead";
  const source = `<button {...s.Trigger({ base: "flex ${classToken}", open: "bg-surface" })}>Go</button>\n`;
  await writeFile(bagFile, source);
  const { server, client } = serve(root);
  try {
    const report = await client.findings.list({});
    const finding = report.groups
      .flatMap((group) => group.findings)
      .find((candidate) =>
        candidate.file === "src/example.spin" &&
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
    deepStrictEqual(base, "flex");
    assert(text.includes("open: \"bg-surface\""), "the other bag class survived");
  } finally {
    await server.stop();
    await rm(root, { recursive: true });
  }
});
