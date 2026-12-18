const SCRIPT = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/;

export type ReadFile = (path: string) => Promise<string>;

function normalize(path: string): string {
  const absolute = path.startsWith("/");
  const parts: string[] = [];
  for (const part of path.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      const last = parts.at(-1);
      if (last !== undefined && last !== "..") {
        parts.pop();
        continue;
      }
      if (absolute) continue;
    }
    parts.push(part);
  }
  return `${absolute ? "/" : ""}${parts.join("/")}`;
}

const directory = (file: string): string => file.slice(0, file.lastIndexOf("/") + 1);
const importsOf = (script: string): string[] =>
  (script.match(/^import[ \t]+[\s\S]*?from\s*["'][^"']+["'];?[ \t]*$/gm) ?? []).map((line) => line.trim());

function relativeSpecifier(fromDir: string, target: string): string {
  const from = fromDir.split("/").filter((part) => part !== "");
  const to = target.split("/").filter((part) => part !== "");
  let common = 0;
  while (common < from.length && common < to.length && from[common] === to[common]) common++;
  const up = from.slice(common).map(() => "..");
  const down = to.slice(common);
  const joined = [...up, ...down].join("/");
  if (joined === "") return "./";
  return joined.startsWith(".") ? joined : `./${joined}`;
}

function rewriteRelativeImport(line: string, file: string, rootDir: string): string {
  return line.replace(
    /(\bfrom\s*["'])(\.[^"']*)(["'])/,
    (_match, prefix: string, specifier: string, quote: string) => {
      const target = normalize(directory(file) + specifier);
      return `${prefix}${relativeSpecifier(rootDir, target)}${quote}`;
    },
  );
}

function* expand(source: string, id: string): Generator<string, string, string | undefined> {
  const root = normalize(id.split("?")[0]!);
  const rootDir = directory(root);
  const script = SCRIPT.exec(source);
  const imports = new Set(importsOf(script?.[2] ?? ""));
  const hoisted: string[] = [];
  const active = new Set([root]);

  function* inline(text: string, file: string): Generator<string, string, string | undefined> {
    let result = "";
    let end = 0;
    for (const match of text.matchAll(/<!--[\s\S]*?-->|<script(?:\s[^>]*)?>[\s\S]*?<\/script>|<include\s+file=(["'])([^"']+)\1\s*\/?>/g)) {
      const target = match[2];
      if (target === undefined) continue;
      const offset = match.index;
      result += text.slice(end, offset);
      end = offset + match[0].length;
      const path = normalize(target.startsWith("/") ? target : directory(file) + target);
      if (active.has(path)) throw new Error(`spin-components: ${file} includes ${target} recursively`);
      const included = yield path;
      if (included === undefined) throw new Error(`spin-components: ${file} includes ${target}, which is not there`);
      const setup = SCRIPT.exec(included);
      if (setup !== null) {
        for (const line of importsOf(setup[2]!)) {
          // Moving a relative import out of its directory changes its target.
          const rewritten = /from\s*["']\./.test(line)
            ? rewriteRelativeImport(line, path, rootDir)
            : line;
          if (imports.has(rewritten)) continue;
          imports.add(rewritten);
          hoisted.push(rewritten);
        }
      }
      active.add(path);
      result += yield* inline(setup === null ? included : included.replace(SCRIPT, ""), path);
      active.delete(path);
    }
    return result + text.slice(end);
  }

  const code = yield* inline(source, root);
  if (hoisted.length === 0) return code;
  const statements = hoisted.join("\n");
  return script === null
    ? `<script lang="ts">\n${statements}\n</script>\n${code}`
    : code.replace(/<script(\s[^>]*)?>/, (open) => `${open}\n${statements}\n`);
}

export async function resolveIncludes(source: string, id: string, readFile: ReadFile): Promise<string> {
  const expansion = expand(source, id);
  let step = expansion.next();
  while (!step.done) {
    let included: string | undefined;
    try {
      included = await readFile(step.value);
    } catch {
      // The expander owns the diagnostic, including the path that asked for it.
    }
    step = expansion.next(included);
  }
  return step.value;
}

export function resolveIncludesSync(
  source: string,
  id: string,
  readFile: (path: string) => string | undefined,
): string {
  const expansion = expand(source, id);
  let step = expansion.next();
  while (!step.done) step = expansion.next(readFile(step.value));
  return step.value;
}
