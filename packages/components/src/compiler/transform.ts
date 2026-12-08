/**
 * The pure half of the `.spin → define()` transform: markup in, module out.
 *
 * No filesystem, no bundler, no project root. The unplugin stage lives
 * composer-side and calls in with the source it loaded; includes and
 * actions arrive through injected readers because only the stage knows
 * where the project keeps them.
 */

import {
  expandVariantGroups,
  extractScript,
  extractStyle,
  parse,
  stripScript,
} from "@spinjs/components/runtime";
import { emit } from "./emit.ts";
export { emit, type EmitOutput } from "./emit.ts";

/** The virtual module that registers every project component. */
export const SPIN_COMPONENTS_ID = "spin/components";

/** Read a file's text, or throw naming it. The stage injects the fs. */
export type ReadFile = (path: string) => Promise<string>;

/** One action module beside a component: the import line and the registry entry. */
export interface ActionImports {
  readonly imports: string;
  readonly entries: readonly string[];
}

const sanitizePrefix = (raw: string): string => {
  let base = raw;
  const slash = base.lastIndexOf("/");
  if (slash >= 0) base = base.slice(slash + 1);
  const out = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return out === "" || out === "workspace" ? "app" : out;
};

/** The tag a project file registers, shared by the transform and the type writer. */
export function tagForProjectFile(file: string, componentsDir: string, prefix: string): string {
  const stem = file
    .split("/")
    .pop()!
    .replace(/\.spin$/, "");
  const parts = file.split("/");
  const at = parts.lastIndexOf(componentsDir.split("/").pop()!);
  const segments = at < 0 ? [] : parts.slice(at + 1, -1);
  if (stem.startsWith(`${prefix}-`) || stem.startsWith("spin-")) return stem;
  return [prefix, ...segments, stem].join("-");
}

/** The custom-element tag a `.spin` source file compiles to, whether example or project. */
export function tagForComponentSource(file: string, componentsDir: string, prefix: string): string {
  const clean = file.split("?")[0]!.replace(/\\/g, "/");
  const stem = clean
    .split("/")
    .pop()!
    .replace(/\.spin$/, "");
  const parts = clean.split("/");
  const parentDir = parts.slice(-2, -1)[0] ?? "";
  const grandparent = parts.slice(-3, -2)[0] ?? "";
  const machine =
    parentDir === "examples"
      ? grandparent.startsWith("spin-")
        ? grandparent.slice("spin-".length)
        : grandparent
      : "";
  if (machine.length > 0) return `${machine}-${stem}`;
  if (parentDir === stem && grandparent === "src") return `spin-${stem}`;
  const cleanDir = componentsDir.replace(/\\/g, "/").replace(/\/$/, "").replace(/^\.\//, "");
  if (clean.includes(`/${cleanDir}/`) || clean.startsWith(`${cleanDir}/`)) {
    return tagForProjectFile(clean, cleanDir, prefix);
  }
  return stem;
}

/** The body of the virtual registration module: one side-effect import per file. */
export function renderComponentsModule(files: readonly string[]): string {
  return files.map((file) => `import "/${file}";`).join("\n") + "\n";
}

/** A framework the project's component tags are typed for. */
export type ComponentFramework = "react" | "solid" | "solid2" | "svelte" | "vue";

/** One `<script>` factory import a project's component tag is typed from. */
export interface ComponentDtsBinding {
  readonly importSource: string;
  readonly importedName: string;
}

/** A component tag: untyped when a string, typed when carrying script bindings. */
export type ComponentDtsEntry =
  | string
  | { readonly tag: string; readonly bindings?: readonly ComponentDtsBinding[] };

/**
 * The project's component tags as JSX types.
 *
 * The DOM map always ships — every framework reads custom elements through
 * it, and none of them owns it. Each named framework gets its own module
 * augmentation beside it; a framework the project does not use gets
 * nothing, so a React project never sees a `solid-js` module it did not
 * install. Omitted, React and Solid both ship: the fallback for a project
 * whose manifest names no framework at all.
 */
export function renderComponentsDts(
  tags: readonly ComponentDtsEntry[],
  frameworks: readonly ComponentFramework[] = ["react", "solid"],
): string {
  const byTag = new Map<string, ComponentDtsBinding[]>();
  for (const entry of tags) {
    if (typeof entry === "string") {
      if (!byTag.has(entry)) byTag.set(entry, []);
      continue;
    }
    const list = byTag.get(entry.tag) ?? [];
    for (const binding of entry.bindings ?? []) {
      if (
        !list.some(
          (seen) =>
            seen.importSource === binding.importSource &&
            seen.importedName === binding.importedName,
        )
      ) {
        list.push(binding);
      }
    }
    byTag.set(entry.tag, list);
  }
  const allTags = [...byTag.keys()].sort();
  const typedTags = allTags.filter((tag) => (byTag.get(tag) ?? []).length > 0);
  if (typedTags.length === 0) {
    const globalEntries = allTags
      .map((tag) => `    "${tag}": HTMLElement & SpinProjectComponentAttributes;`)
      .join("\n");
    const jsxEntries = allTags
      .map((tag) => `      "${tag}": SpinProjectComponentAttributes;`)
      .join("\n");
    const out = [
      "/**",
      " * The project's own components, for TypeScript — every framework, and none.",
      " *",
      " * GENERATED by the spin components stage from spin/components. Do not edit by hand.",
      " */",
      "export {};",
      "",
      "/** What every project component accepts: a ref, common attributes, and machine props. */",
      "interface SpinProjectComponentAttributes {",
      "  ref?: HTMLElement | ((el: HTMLElement) => void);",
      "  class?: string;",
      "  id?: string;",
      "  role?: string;",
      "  title?: string;",
      "  children?: unknown;",
      "  [attribute: string]: unknown;",
      "}",
      "",
      "declare global {",
      "  interface HTMLElementTagNameMap {",
      globalEntries,
      "  }",
      "}",
      "",
    ];
    if (frameworks.includes("react")) {
      out.push(
        'declare module "react" {',
        "  namespace JSX {",
        "    interface IntrinsicElements {",
        jsxEntries,
        "    }",
        "  }",
        "}",
        "",
      );
    }
    if (frameworks.includes("solid")) {
      out.push(
        'declare module "solid-js" {',
        "  namespace JSX {",
        "    interface IntrinsicElements {",
        jsxEntries,
        "    }",
        "  }",
        "}",
        "",
      );
    }
    if (frameworks.includes("solid2")) {
      out.push(
        'declare module "@solidjs/web/jsx-runtime" {',
        "  namespace JSX {",
        "    interface IntrinsicElements {",
        jsxEntries,
        "    }",
        "  }",
        "}",
        "",
      );
    }
    if (frameworks.includes("vue")) {
      const vueEntries = allTags
        .map((tag) => `    "${tag}": SpinProjectComponentAttributes;`)
        .join("\n");
      out.push(
        'declare module "vue" {',
        "  interface GlobalComponents {",
        vueEntries,
        "  }",
        "}",
        "",
      );
    }
    if (frameworks.includes("svelte")) {
      const svelteEntries = allTags
        .map((tag) => `    "${tag}": SpinProjectComponentAttributes;`)
        .join("\n");
      out.push(
        'declare module "svelte/elements" {',
        "  export interface SvelteHTMLElements {",
        svelteEntries,
        "  }",
        "}",
        "",
      );
    }
    return out.join("\n");
  }
  const typeofOf = (binding: ComponentDtsBinding): string =>
    `typeof import(${JSON.stringify(binding.importSource)}).${binding.importedName}`;
  const propsOf = (tag: string): string =>
    (byTag.get(tag) ?? []).map((binding) => `SpinElementProps<${typeofOf(binding)}>`).join(" & ");
  const eventsOf = (tag: string): string =>
    (byTag.get(tag) ?? []).map((binding) => `SpinElementEvents<${typeofOf(binding)}>`).join(" & ");
  const commandsOf = (tag: string): string =>
    (byTag.get(tag) ?? [])
      .map((binding) => `SpinElementCommands<${typeofOf(binding)}>`)
      .join(" & ");
  const globalEntries = allTags
    .map((tag) =>
      (byTag.get(tag) ?? []).length === 0
        ? `    "${tag}": HTMLElement & SpinProjectComponentAttributes;`
        : `    "${tag}": HTMLElement & ${propsOf(tag)} & ${commandsOf(tag)};`,
    )
    .join("\n");
  const reactEntries = allTags
    .map((tag) =>
      (byTag.get(tag) ?? []).length === 0
        ? `      "${tag}": SpinProjectComponentAttributes;`
        : `      "${tag}": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElementTagNameMap["${tag}"]>, HTMLElementTagNameMap["${tag}"]> & ${propsOf(tag)} & { [K in keyof (${eventsOf(tag)}) as \`on\${K & string}\`]?: (event: (${eventsOf(tag)})[K]) => void };`,
    )
    .join("\n");
  const solidEntries = allTags
    .map((tag) =>
      (byTag.get(tag) ?? []).length === 0
        ? `      "${tag}": SpinProjectComponentAttributes;`
        : `      "${tag}": Omit<JSX.HTMLAttributes<HTMLElementTagNameMap["${tag}"]>, \`on:\${keyof (${eventsOf(tag)}) & string}\`> & ${propsOf(tag)} & { [K in keyof (${propsOf(tag)}) as \`prop:\${K & string}\`]?: (${propsOf(tag)})[K] } & { [K in keyof (${eventsOf(tag)}) as \`on:\${K & string}\`]?: (event: (${eventsOf(tag)})[K] & { currentTarget: HTMLElementTagNameMap["${tag}"]; target: Element }) => void };`,
    )
    .join("\n");
  const solid2Entries = allTags
    .map((tag) =>
      (byTag.get(tag) ?? []).length === 0
        ? `      "${tag}": SpinProjectComponentAttributes;`
        : `      "${tag}": Omit<JSX.HTMLAttributes<HTMLElementTagNameMap["${tag}"]>, \`on:\${keyof (${eventsOf(tag)}) & string}\` | \`on\${Capitalize<keyof (${eventsOf(tag)}) & string>}\`> & ${propsOf(tag)} & { [K in keyof (${propsOf(tag)}) as \`prop:\${K & string}\`]?: (${propsOf(tag)})[K] } & { [K in keyof (${eventsOf(tag)}) as \`on\${Capitalize<K & string>}\`]?: (event: (${eventsOf(tag)})[K] & { currentTarget: HTMLElementTagNameMap["${tag}"]; target: Element }) => void } & { [K in keyof (${eventsOf(tag)}) as \`on:\${K & string}\`]?: (event: (${eventsOf(tag)})[K] & { currentTarget: HTMLElementTagNameMap["${tag}"]; target: Element }) => void };`,
    )
    .join("\n");
  const vueEntries = allTags
    .map((tag) =>
      (byTag.get(tag) ?? []).length === 0
        ? `    "${tag}": SpinProjectComponentAttributes;`
        : `    "${tag}": import("vue").DefineComponent<${propsOf(tag)} & { [K in keyof (${eventsOf(tag)}) as \`on\${Capitalize<K & string>}\` | \`on\${K & string}\`]?: (event: (${eventsOf(tag)})[K]) => void }>;`,
    )
    .join("\n");
  const svelteEntries = allTags
    .map((tag) =>
      (byTag.get(tag) ?? []).length === 0
        ? `    "${tag}": SpinProjectComponentAttributes;`
        : `    "${tag}": Omit<import("svelte/elements").HTMLAttributes<HTMLElementTagNameMap["${tag}"]>, \`on\${keyof (${eventsOf(tag)}) & string}\` | \`on:\${keyof (${eventsOf(tag)}) & string}\`> & ${propsOf(tag)} & { [K in keyof (${eventsOf(tag)}) as \`on\${K & string}\` | \`on:\${K & string}\`]?: (event: (${eventsOf(tag)})[K]) => void };`,
    )
    .join("\n");
  const out = [
    "/**",
    " * The project's own components, for TypeScript — every framework, and none.",
    " *",
    " * GENERATED by the spin components stage from spin/components. Do not edit by hand.",
    " */",
    'import type { SpinElementCommands, SpinElementEvents, SpinElementProps } from "@spinjs/components/runtime";',
    "export {};",
    "",
    "/** What every untyped project component accepts: a ref, common attributes, and any prop. */",
    "interface SpinProjectComponentAttributes {",
    "  ref?: HTMLElement | ((el: HTMLElement) => void);",
    "  class?: string;",
    "  id?: string;",
    "  role?: string;",
    "  title?: string;",
    "  children?: unknown;",
    "  [attribute: string]: unknown;",
    "}",
    "",
    "declare global {",
    "  interface HTMLElementTagNameMap {",
    globalEntries,
    "  }",
    "}",
    "",
  ];
  if (frameworks.includes("react")) {
    out.push(
      'declare module "react" {',
      "  namespace JSX {",
      "    interface IntrinsicElements {",
      reactEntries,
      "    }",
      "  }",
      "}",
      "",
    );
  }
  if (frameworks.includes("solid")) {
    out.push(
      'declare module "solid-js" {',
      "  namespace JSX {",
      "    interface IntrinsicElements {",
      solidEntries,
      "    }",
      "  }",
      "}",
      "",
    );
  }
  if (frameworks.includes("solid2")) {
    out.push(
      'declare module "@solidjs/web/jsx-runtime" {',
      "  namespace JSX {",
      "    interface IntrinsicElements {",
      solid2Entries,
      "    }",
      "  }",
      "}",
      "",
    );
  }
  if (frameworks.includes("vue")) {
    out.push(
      'declare module "vue" {',
      "  interface GlobalComponents {",
      vueEntries,
      "  }",
      "}",
      "",
    );
  }
  if (frameworks.includes("svelte")) {
    out.push(
      'declare module "svelte/elements" {',
      "  export interface SvelteHTMLElements {",
      svelteEntries,
      "  }",
      "}",
      "",
    );
  }
  return out.join("\n");
}

/**
 * The includes in a markup: `<include file="./_markup.spin" />`.
 *
 * A family's markup lives ONCE, and its examples are that markup with
 * their own parameters. The include is resolved textually, before the
 * parse, so the parser never sees it: the included file's body is
 * inlined, and the INCLUDING file's scope decl stands (the included
 * file's own scope decl is dropped — it is the family's, and the
 * example's is narrower). The dropped script's imports are hoisted into
 * the including file instead: the inlined markup names them, and without
 * them it would read undefined at runtime.
 */
export async function resolveIncludes(
  source: string,
  id: string,
  readFile: ReadFile,
): Promise<string> {
  const file = id.split("?")[0]!;
  const dir = file.split("/").slice(0, -1).join("/");
  let code = source;
  // The including file keeps its own declarations; only imports travel.
  // Relative imports resolve beside the included file, so they hoist only
  // when both files share a directory — otherwise the specifier would point
  // somewhere the including file never meant.
  const hoistIncludedImports = (script: string, resolved: string): void => {
    const includedDir = resolved.split("/").slice(0, -1).join("/");
    const imports = script.match(/^import\s+[\s\S]*?from\s*["'][^"']+["'];?\s*$/gm) ?? [];
    const missing = imports.filter((line) => {
      const specifier = /from\s*["']([^"']+)["']/.exec(line)?.[1] ?? "";
      if (specifier.startsWith(".")) {
        const includingDir = file.split("/").slice(0, -1).join("/");
        if (includingDir !== includedDir) return false;
      }
      return !code.includes(line.trim());
    });
    if (missing.length === 0) return;
    code = code.replace(
      /<script(\s[^>]*)?>/,
      (open) => `${open}\n${missing.map((line) => line.trim()).join("\n")}`,
    );
  };
  for (let pass = 0; pass < 8; pass += 1) {
    const m = /<include\s+file="([^"]+)"\s*\/?>/.exec(code);
    if (m === null) break;
    const target = m[1]!;
    const path = target.startsWith("/") ? target.slice(1) : `${dir}/${target}`;
    const resolved = path
      .split("/")
      .reduce((parts, part) => {
        if (part === "..") return parts.slice(0, -1);
        if (part === ".") return parts;
        return [...parts, part];
      }, [] as string[])
      .join("/");
    let included: string;
    try {
      included = await readFile(resolved);
    } catch {
      throw new Error(`spin-components: ${id} includes ${target}, which is not there`);
    }
    const script = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/.exec(included);
    const body = included.replace(/<script(\s[^>]*)?>[\s\S]*?<\/script>\s*/, "");
    code = code.replace(m[0], body);
    if (script !== null) hoistIncludedImports(script[2]!, resolved);
  }
  return code;
}

/** Everything the transform needs beyond the markup itself. */
export interface TransformInput {
  /** The bundler id, `?spin-component` suffix included. */
  readonly id: string;
  /** The custom-element tag this module defines. */
  readonly tag: string;
  /** The action imports the stage resolved beside the file. */
  readonly actions: ActionImports;
}

/**
 * Markup to module: strip comments, expand groups, extract the script,
 * parse, emit, and wrap in `define()`. The stage resolved the tag and
 * the actions; this assembles them.
 */
export function transformMarkup(source: string, input: TransformInput): string {
  const withoutComments = source.replace(/<!--[\s\S]*?-->/g, "");
  const style = extractStyle(withoutComments);
  if (style !== null) {
    throw new Error(
      `spin-components: ${input.id} contains a <style> block at line ${style.startLine} — style parts via s.Part({...}) bags instead`,
    );
  }
  const code = expandVariantGroups(withoutComments);
  const scriptSource = extractScript(code);
  const script = scriptSource === undefined ? undefined : stripScript(scriptSource);
  const markup =
    scriptSource === undefined
      ? code
      : code.replace(/<script(\s[^>]*)?>[\s\S]*?<\/script>\s*/g, "");
  if (/<!doctype/i.test(markup)) {
    throw new Error(`spin-components: ${input.id} looks like a document, not a component`);
  }
  const ir = parse(markup);
  const { js } = emit(ir, script?.bindings ?? []);
  const scriptBindings = script?.calls ?? [];
  const body = js
    .replace(
      /^export function create\(ctx, actions\) \{/,
      "export function create(actions, values) {",
    )
    .replace(/void ctx;\n/, "");
  const scriptImports: string[] = [];
  if (script !== undefined) {
    for (const m of script.module.matchAll(
      /^\s*import(?:\s|\{|\*)[\s\S]*?from\s*["'][^"']+["']\s*;?/gm,
    )) {
      scriptImports.push(m[0].trim());
    }
  }
  const scriptCalls: string[] = [];
  if (script !== undefined) {
    for (const c of script.consumes) {
      scriptCalls.push(`  const ${c.name} = consume(${c.handle});`);
    }
    for (const binding of scriptBindings) {
      const bridge = `${binding.name}Bridge`;
      const component = `${binding.factory}`;
      scriptCalls.push(
        `  const ${bridge}Events = Object.fromEntries(Object.entries(${component}.events ?? {}).map(([eventName, contract]) => [contract.on, (details) => { el.dispatchEvent(new CustomEvent(eventName, { detail: contract.detail(details), bubbles: true })); }]));\n` +
          `  const ${bridge}Script = ${binding.args || "{}"};\n` +
          `  const ${bridge}Props = () => { const p = { ...${bridge}Script, ...props, ...${bridge}Events }; delete p["@@resolve"]; delete p["@@slots"]; p["@@authored"] = (name) => authored(name) || name in ${bridge}Script; return p; };\n` +
          `  const ${bridge} = watch(${component}, () => "createBridge" in ${component}\n` +
          `    ? ${component}.createBridge(${bridge}Props, () => el, bridgeId(el, ${JSON.stringify(input.tag)}, ${JSON.stringify(binding.name)}))\n` +
          `    : { api: ${component}.attach(el), dispose() {} }, ${component}.commands, ${JSON.stringify(binding.name)});\n` +
          `  values[${JSON.stringify(binding.name)}] = ${bridge}.api;\n` +
          `  for (const command of ${component}.commands ?? []) el[command] = (...args) => ${bridge}.api[command](...args);\n`,
      );
    }
  }
  const valueWirings: string[] = [];
  if (script !== undefined) {
    const bridged = new Set(scriptBindings.map((b) => b.name));
    for (const name of [...script.imports, ...script.consumes.map((c) => c.name)]) {
      if (bridged.has(name)) continue;
      valueWirings.push(`  values[${JSON.stringify(name)}] = ${name};`);
    }
  }
  const hasConsume = scriptCalls.length > 0;
  const hasBindings = scriptBindings.length > 0;
  const componentRefs = scriptBindings.map((b) => b.factory);
  const fieldsExpr =
    hasConsume && componentRefs.length > 0
      ? `[...new Set([${componentRefs.map((c) => `...(${c}.fields ?? [])`).join(", ")}])]`
      : "[]";
  const buildParams = hasConsume ? "el, props, watch, consume, authored" : "el";
  const runtimeImport = hasConsume
    ? `import { ACTIONS, define, uniqueId, projectSlots } from "@spinjs/components/runtime";`
    : `import { ACTIONS, define, projectSlots } from "@spinjs/components/runtime";`;
  const bridgeIdHelper = hasBindings
    ? 'const bridgeId = (el, tag, name) => el.id !== "" ? `${el.id}:${name}` : uniqueId(`${tag}-${name}`);'
    : "";
  const attributesExpr = hasBindings
    ? `, attributes: Object.assign({}, ${componentRefs.map((c) => `${c}.attributes ?? {}`).join(", ")})`
    : "";
  const defineHead = hasConsume
    ? `define(${JSON.stringify(input.tag)}, { props: ${fieldsExpr}${attributesExpr}, build({ ${buildParams} }) {`
    : `define(${JSON.stringify(input.tag)}, { build({ ${buildParams} }) {`;
  const file = input.id.split("?")[0]!;
  return [
    runtimeImport,
    input.actions.imports,
    ...scriptImports,
    `const actions = { ...ACTIONS${input.actions.entries.length > 0 ? `, ${input.actions.entries.join(", ")}` : ""} };`,
    ...(bridgeIdHelper === "" ? [] : [bridgeIdHelper]),
    body,
    `/* spin-components v1 ${input.tag} */`,
    defineHead,
    `  const values = {};`,
    ...scriptCalls,
    ...valueWirings,
    `  values["@@slots"] = projectSlots(el);`,
    `  const { nodes } = create(actions, values, el);`,
    `  for (const node of nodes) el.appendChild(node);`,
    `} });`,
    ...(file.includes("/examples/")
      ? [`if (import.meta.hot) import.meta.hot.accept(() => import.meta.hot.invalidate());`]
      : []),
    `export default ${JSON.stringify(input.tag)};`,
  ].join("\n");
}

export { sanitizePrefix };
