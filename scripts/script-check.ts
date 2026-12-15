/**
 * The script gate: every example's <script> block typechecks.
 *
 * The plugin extracts and codegens scripts without checking them (fast
 * path — the transform runs on every build). This gate is the slow path:
 * it synthesizes a virtual module per example — the stripped script
 * written beside the example so its relative imports resolve — and runs
 * tsc --noEmit over the set. A mistyped machine arg is a build error
 * here, not a silent runtime wrong-value.
 *
 *   bun run scripts/script-check.ts
 */

import { readdir, readFile, writeFile, rm } from "node:fs/promises";
import { resolveIncludes } from "@spinjs/runtime/compiler";
import { writeProjectBrandTypes } from "@spinjs/server/project";
import {
  extractScript,
  type Node,
  parse,
  stripScript,
} from "../packages/runtime/src/runtime/syntax/index.ts";

const ROOT = new URL("..", import.meta.url).pathname;
async function* walkFiles(root: string, exts: string[]): AsyncGenerator<{ path: string; isFile: boolean }> {
  const entries = await readdir(root, { withFileTypes: true });
  for (const e of entries) {
    const p = `${root}/${e.name}`;
    if (e.isDirectory()) yield* walkFiles(p, exts);
    else if (e.isFile() && exts.some((x) => e.name.endsWith(x))) yield { path: p, isFile: true };
  }
}

function emitTemplateChecks(nodes: readonly Node[], out: string[]): void {
  for (const node of nodes) {
    if (node.kind === "text") {
      for (const part of node.parts) {
        if (part.kind === "expr") out.push(`void (${part.expr});`);
      }
      continue;
    }
    if (node.kind === "for") {
      out.push(`for (const ${node.binding} of (${node.source})) {`);
      if (node.key !== undefined) out.push(`void (${node.key});`);
      emitTemplateChecks(node.body, out);
      out.push(`}`);
      continue;
    }
    if (node.show !== undefined) out.push(`void Boolean(${node.show});`);
    for (const attr of node.attrs) {
      if (attr.value.kind === "expr") out.push(`void (${attr.value.expr});`);
    }
    for (const ev of node.events) {
      const targetType = node.tag === "select"
        ? "HTMLSelectElement"
        : node.tag === "input"
        ? "HTMLInputElement"
        : node.tag === "textarea"
        ? "HTMLTextAreaElement"
        : "HTMLElement";
      const evType = ev.event === "keydown" || ev.event === "keyup"
        ? "KeyboardEvent"
        : ev.event === "click"
        ? "MouseEvent"
        : `Event & { readonly target: ${targetType}; readonly currentTarget: ${targetType} }`;
      out.push(`{ const __ev: (event: ${evType}) => unknown = (${ev.handler}); void __ev; }`);
    }
    for (const use of node.actions) {
      if (use.param !== undefined) {
        const action = `typeof import("@spinjs/runtime/runtime").ACTIONS[${JSON.stringify(use.name)}]`;
        out.push(`{ const __param: Parameters<${action}>[1] = (${use.param}); void __param; }`);
      }
    }
    for (const spread of node.spreads) {
      out.push(
        `{ const __bag: Record<string, unknown> = (${spread.expr}); void __bag; }`,
      );
    }
    emitTemplateChecks(node.children, out);
  }
}

async function main(): Promise<void> {
  const modules: string[] = [];
  const failures: string[] = [];
  try {
    const paths: string[] = [];
    for await (const entry of walkFiles(ROOT + "packages/runtime/src", [".spin"])) {
      if (entry.isFile) paths.push(entry.path);
    }
    for await (const entry of walkFiles(ROOT + "apps/studio/spin/components", [".spin"])) {
      if (entry.isFile) paths.push(entry.path);
    }
    for (const path of paths) {
      const entry = { path, isFile: true };
      const source = await resolveIncludes(await readFile(entry.path, "utf8"), entry.path, (file) =>
        readFile(file, "utf8"),
      );
      const body = extractScript(source);
      if (body === undefined) continue;
      const stripped = stripScript(body);
      if (stripped.stripped.length > 0) {
        failures.push(
          `${entry.path}: script has stripped statements (effects?):\n    ${
            stripped.stripped.join("\n    ")
          }`,
        );
      }
      const markup = source
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/<script(\s[^>]*)?>[\s\S]*?<\/script>\s*/g, "")
        .replace(/<style(\s[^>]*)?>[\s\S]*?<\/style>\s*/g, "");
      const ir = parse(markup);
      const templateChecks: string[] = [];
      emitTemplateChecks(ir.nodes, templateChecks);
      const virtualModule = [
        ...(stripped.propsDecl === undefined ? [stripped.module] : [
          'import { props as __spinProps } from "@spinjs/runtime/runtime";',
          stripped.module.replace(/^(\s*const\s+[\w$]+\s*=\s*)props\b/m, "$1__spinProps"),
        ]),
        ...stripped.bindings.map((b) => `void ${b};`),
        `{`,
        ...templateChecks,
        `}`,
      ].join("\n");
      // Beside the example, so `../slider.machine.ts` resolves.
      const tmp = `${entry.path}.script-check.ts`;
      await writeFile(tmp, virtualModule);
      modules.push(tmp);
    }
    if (modules.length === 0) {
      console.log("script-check: no <script> blocks found");
      return;
    }
    await writeProjectBrandTypes(ROOT + "apps/studio");
    const { spawnSync } = await import("node:child_process");
    const r = spawnSync("bunx", [
      "tsc", "--noEmit", "--ignoreConfig", "--strict", "--target", "esnext", "--module", "esnext",
      "--moduleResolution", "bundler", "--allowImportingTsExtensions", "--skipLibCheck",
      ROOT + "apps/studio/src/spin-components.d.ts", ...modules,
    ], { cwd: ROOT, encoding: "utf8" });
    const code = r.status ?? 1;
    const out = (r.stdout ?? "") + (r.stderr ?? "");
    for (const f of failures) console.log(`FAIL ${f}`);
    if (r.error) throw r.error;
    if (code !== 0) console.log(out.replaceAll(".script-check.ts", ""));
    if (code !== 0 || failures.length > 0) {
      process.exitCode = 1;
      return;
    }
    console.log(`script-check: ${modules.length} script block(s), all clear`);
  } finally {
    for (const tmp of modules) await rm(tmp).catch(() => {});
  }
}

await main();
