/**
 * The dist's module graph — what imports what, and what is reachable.
 *
 * The build prunes the dist with it, and the check verifies the dist with
 * it: one reading of what a file imports, so the two cannot disagree about
 * which files the package needs.
 */

import { dirname, join, relative, resolve } from "node:path";
import { readFile, stat } from "node:fs/promises";
import { parseSync } from "oxc-parser";

/**
 * The specifiers a file imports, read off the parse tree.
 *
 * Regex scans invent imports inside template literals (overlay scripts,
 * embedded `.spin` example sources, config scaffolds) whose nested
 * backticks defeat blanking. The parse tree does not: only real
 * `import`/`export ... from` declarations and dynamic `import()` /
 * `require()` calls with literal specifiers count. Unparseable files
 * fall back to no specifiers — the reachability check then treats them
 * as leaves, which is the safe direction for pruning.
 */
export function importSpecifiers(text: string): string[] {
  const found: string[] = [];
  let parsed: { program: unknown } | undefined;
  try {
    // TypeScript grammar parses both the emitted JS and the `.d.ts`
    // companions (interfaces are not JS); either alone loses imports.
    parsed = parseSync("file.ts", text, { sourceType: "module", lang: "ts" }) as {
      program: unknown;
    };
  } catch {
    return found;
  }
  const visit = (node: unknown): void => {
    if (node === null || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const child of node) visit(child);
      return;
    }
    const record = node as Record<string, unknown>;
    if (
      record["type"] === "ImportDeclaration" ||
      record["type"] === "ExportAllDeclaration" ||
      record["type"] === "ExportNamedDeclaration"
    ) {
      const source = record["source"] as { value?: unknown } | undefined;
      if (typeof source?.value === "string") found.push(source.value);
    }
    if (record["type"] === "ImportExpression") {
      const source = record["source"] as { type?: unknown; value?: unknown } | undefined;
      if (source?.type === "Literal" && typeof source.value === "string") {
        found.push(source.value);
      }
    }
    if (record["type"] === "CallExpression") {
      const callee = record["callee"] as
        | { type?: unknown; name?: string; object?: { type?: unknown; name?: string } }
        | undefined;
      const isRequire =
        (callee?.type === "Identifier" && callee?.name === "require") ||
        (callee?.type === "MemberExpression" &&
          callee.object?.type === "Identifier" &&
          callee.object?.name === "require");
      const args = record["arguments"] as readonly { type?: unknown; value?: unknown }[] | undefined;
      const first = args?.[0];
      if (isRequire && first?.type === "Literal" && typeof first.value === "string") {
        found.push(first.value);
      }
    }
    for (const value of Object.values(record)) visit(value);
  };
  visit(parsed.program);
  return found;
}

/** Whether a file is a module — the things that import and are imported. */
export function isModule(file: string): boolean {
  return file.endsWith(".js") || file.endsWith(".d.ts");
}

/**
 * The files a set of entry points reaches.
 *
 * A declaration and the module beside it are one file's worth of contract:
 * whichever is reached, the other ships with it. The declarations import
 * too — a type-only import is a dependency the package has, and the file
 * behind it ships with it.
 */
export async function reachableFiles(
  dist: string,
  entries: readonly string[],
): Promise<Set<string>> {
  const reachable = new Set<string>();
  const queue = [...entries];
  while (queue.length > 0) {
    const file = queue.pop()!;
    if (reachable.has(file)) continue;
    reachable.add(file);
    const path = `${dist}/${file}`;
    const companion = file.endsWith(".d.ts")
      ? file.slice(0, -5) + ".js"
      : file.replace(/\.js$/, ".d.ts");
    if (await exists(`${dist}/${companion}`)) queue.push(companion);
    if (!isModule(file)) continue;
    for (const specifier of importSpecifiers(await readFile(path, "utf8"))) {
      if (!specifier.startsWith(".")) continue;
      const next = relative(dist, resolve(dirname(path), specifier));
      if (await exists(join(dist, next))) queue.push(next);
    }
  }
  return reachable;
}

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}
