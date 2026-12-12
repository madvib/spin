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
export { resolveIncludes, resolveIncludesSync, type ReadFile } from "./includes.ts";

/** The virtual module that registers every project component. */
export const SPIN_COMPONENTS_ID = "spin/components";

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
  /** The SFC binding name when the script exports it (`export const s = ...`). */
  readonly controllerName?: string;
}

/** The SFC-local `props()` shape: fields, the imports its types use, and local type declarations. */
export interface ComponentDtsSfcProps {
  readonly fields: readonly { readonly name: string; readonly type?: string }[];
  readonly imports: readonly {
    readonly name: string;
    readonly importedName: string;
    readonly importSource: string;
  }[];
  readonly declarations: readonly string[];
}

/** A component tag: untyped when a string, typed when carrying script bindings. */
export type ComponentDtsEntry =
  | string
  | {
      readonly tag: string;
      readonly bindings?: readonly ComponentDtsBinding[];
      readonly sfcProps?: ComponentDtsSfcProps;
    };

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
  const byTagSfcProps = new Map<string, ComponentDtsSfcProps>();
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
            seen.importedName === binding.importedName &&
            seen.controllerName === binding.controllerName,
        )
      ) {
        list.push(binding);
      }
    }
    byTag.set(entry.tag, list);
    if (entry.sfcProps !== undefined) byTagSfcProps.set(entry.tag, entry.sfcProps);
  }
  const allTags = [...byTag.keys()].sort();
  const typedTags = allTags.filter(
    (tag) => (byTag.get(tag) ?? []).length > 0 || byTagSfcProps.has(tag),
  );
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
  const controllersOf = (tag: string, propPrefixed = false): string => {
    const named = (byTag.get(tag) ?? []).filter((binding) => binding.controllerName !== undefined);
    if (named.length === 0) return "";
    const entries = named
      .map(
        (binding) =>
          `${JSON.stringify(binding.controllerName!)}: ControllerFor<${typeofOf(binding)}>`,
      )
      .join(", ");
    const receiver = `((value: Readonly<{ ${entries} }> | undefined) => void)`;
    return propPrefixed
      ? ` & { readonly receiveControllers?: ${receiver}; readonly "prop:receiveControllers"?: ${receiver}; }`
      : ` & { readonly receiveControllers?: ${receiver}; }`;
  };
  const sfcNamespace = (tag: string): string =>
    `SpinSfcProps_${tag.replace(/[^A-Za-z0-9]/g, "_")}`;
  const isTyped = (tag: string): boolean =>
    (byTag.get(tag) ?? []).length > 0 || byTagSfcProps.has(tag);
  const SFC_BUILTINS = new Set([
    "string", "number", "boolean", "unknown", "any", "object", "symbol", "bigint",
    "void", "null", "undefined", "true", "false", "readonly", "keyof", "typeof",
    "infer", "extends", "Promise", "Record", "Array", "ReadonlyArray", "Partial",
    "Required", "Pick", "Omit", "Date", "File", "Blob", "Map", "Set",
  ]);
  const sfcFieldType = (type: string | undefined, known: ReadonlySet<string>): string => {
    if (type === undefined) return "unknown";
    if (type === "object[]") return "unknown[]";
    if (type === "object") return "Record<string, unknown>";
    for (const id of type.match(/[A-Za-z_$][\w$]*/g) ?? []) {
      if (/^[A-Z]/.test(id) && !known.has(id) && !SFC_BUILTINS.has(id)) return "unknown";
    }
    return type;
  };
  const propsOf = (tag: string): string => {
    const bindings = (byTag.get(tag) ?? [])
      .map((binding) => `SpinElementProps<${typeofOf(binding)}>`)
      .join(" & ");
    const sfc = byTagSfcProps.get(tag);
    if (sfc === undefined) return bindings;
    const keys = sfc.fields.map((f) => JSON.stringify(f.name)).join(" | ");
    const base = bindings === "" ? "" : `Omit<${bindings}, ${keys}>`;
    return [base, `${sfcNamespace(tag)}.Props`].filter((part) => part !== "").join(" & ");
  };
  const sfcBlocks = typedTags
    .filter((tag) => byTagSfcProps.has(tag))
    .map((tag) => {
      const sfc = byTagSfcProps.get(tag)!;
      const declared = new Set<string>();
      for (const block of sfc.declarations) {
        for (const m of block.matchAll(/(?:interface|type)\s+([A-Za-z_$][\w$]*)/g)) declared.add(m[1]!);
      }
      const known = new Set<string>([
        ...sfc.imports.map((entry) => entry.name),
        ...declared,
      ]);
      const lines = [
        `declare namespace ${sfcNamespace(tag)} {`,
        ...sfc.imports.map(
          (entry) =>
            `  import type { ${entry.importedName === entry.name ? entry.name : `${entry.importedName} as ${entry.name}`} } from ${JSON.stringify(entry.importSource)};`,
        ),
        ...sfc.declarations.map((block) => block.split("\n").map((line) => `  ${line}`).join("\n")),
        `  interface Props {`,
        ...sfc.fields.map((f) => `    ${f.name}?: ${sfcFieldType(f.type, known)};`),
        `  }`,
        `}`,
      ];
      return lines.join("\n");
    })
    .join("\n");
  const eventsOf = (tag: string): string => {
    const joined = (byTag.get(tag) ?? []).map((binding) => `SpinElementEvents<${typeofOf(binding)}>`).join(" & ");
    return joined === "" ? "{}" : joined;
  };
  const commandsOf = (tag: string): string => {
    const joined = (byTag.get(tag) ?? [])
      .map((binding) => `SpinElementCommands<${typeofOf(binding)}>`)
      .join(" & ");
    return joined === "" ? "{}" : joined;
  };
  const globalEntries = allTags
    .map((tag) =>
      !isTyped(tag)
        ? `    "${tag}": HTMLElement & SpinProjectComponentAttributes;`
        : `    "${tag}": HTMLElement & ${propsOf(tag)} & ${commandsOf(tag)}${controllersOf(tag)};`,
    )
    .join("\n");
  const reactEntries = allTags
    .map((tag) =>
      !isTyped(tag)
        ? `      "${tag}": SpinProjectComponentAttributes;`
        : `      "${tag}": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElementTagNameMap["${tag}"]>, HTMLElementTagNameMap["${tag}"]> & ${propsOf(tag)} & { [K in keyof (${eventsOf(tag)}) as \`on\${K & string}\`]?: (event: (${eventsOf(tag)})[K]) => void }${controllersOf(tag)};`,
    )
    .join("\n");
  const solidEntries = allTags
    .map((tag) =>
      !isTyped(tag)
        ? `      "${tag}": SpinProjectComponentAttributes;`
        : `      "${tag}": Omit<JSX.HTMLAttributes<HTMLElementTagNameMap["${tag}"]>, \`on:\${keyof (${eventsOf(tag)}) & string}\`> & ${propsOf(tag)} & { [K in keyof (${propsOf(tag)}) as \`prop:\${K & string}\`]?: (${propsOf(tag)})[K] } & { [K in keyof (${eventsOf(tag)}) as \`on:\${K & string}\`]?: (event: (${eventsOf(tag)})[K] & { currentTarget: HTMLElementTagNameMap["${tag}"]; target: Element }) => void }${controllersOf(tag, true)};`,
    )
    .join("\n");
  const solid2Entries = allTags
    .map((tag) =>
      !isTyped(tag)
        ? `      "${tag}": SpinProjectComponentAttributes;`
        : `      "${tag}": Omit<JSX.HTMLAttributes<HTMLElementTagNameMap["${tag}"]>, \`on:\${keyof (${eventsOf(tag)}) & string}\` | \`on\${Capitalize<keyof (${eventsOf(tag)}) & string>}\`> & ${propsOf(tag)} & { [K in keyof (${propsOf(tag)}) as \`prop:\${K & string}\`]?: (${propsOf(tag)})[K] } & { [K in keyof (${eventsOf(tag)}) as \`on\${Capitalize<K & string>}\`]?: (event: (${eventsOf(tag)})[K] & { currentTarget: HTMLElementTagNameMap["${tag}"]; target: Element }) => void } & { [K in keyof (${eventsOf(tag)}) as \`on:\${K & string}\`]?: (event: (${eventsOf(tag)})[K] & { currentTarget: HTMLElementTagNameMap["${tag}"]; target: Element }) => void }${controllersOf(tag, true)};`,
    )
    .join("\n");
  const vueEntries = allTags
    .map((tag) =>
      !isTyped(tag)
        ? `    "${tag}": SpinProjectComponentAttributes;`
        : `    "${tag}": import("vue").DefineComponent<${propsOf(tag)} & { [K in keyof (${eventsOf(tag)}) as \`on\${Capitalize<K & string>}\` | \`on\${K & string}\`]?: (event: (${eventsOf(tag)})[K]) => void }${controllersOf(tag)}>;`,
    )
    .join("\n");
  const svelteEntries = allTags
    .map((tag) =>
      !isTyped(tag)
        ? `    "${tag}": SpinProjectComponentAttributes;`
        : `    "${tag}": Omit<import("svelte/elements").HTMLAttributes<HTMLElementTagNameMap["${tag}"]>, \`on\${keyof (${eventsOf(tag)}) & string}\` | \`on:\${keyof (${eventsOf(tag)}) & string}\`> & ${propsOf(tag)} & { [K in keyof (${eventsOf(tag)}) as \`on\${K & string}\` | \`on:\${K & string}\`]?: (event: (${eventsOf(tag)})[K]) => void }${controllersOf(tag)};`,
    )
    .join("\n");
  const out = [
    "/**",
    " * The project's own components, for TypeScript — every framework, and none.",
    " *",
    " * GENERATED by the spin components stage from spin/components. Do not edit by hand.",
    " */",
    'import type { ControllerFor, SpinElementCommands, SpinElementEvents, SpinElementProps } from "@spinjs/components/runtime";',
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
    sfcBlocks,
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
    const exportedBindings = scriptBindings.filter((b) => b.exported === true);
    if (exportedBindings.length > 0 && script.propsDecl?.fields.some((f) => f.name === "receiveControllers")) {
      throw new Error(`spin-components: ${input.id} declares a "receiveControllers" prop, which is reserved for exported machine controllers`);
    }
    if (script.propsDecl !== undefined) {
      const decl = script.propsDecl;
      const resolved = `${decl.name}$resolved`;
      scriptCalls.push(
        `  const ${resolved} = resolveSfcProps(${JSON.stringify(decl.fields)}, ${decl.defaultsSource}, () => hostProps);\n` +
          `  const ${decl.name} = ${resolved};\n` +
          `  values[${JSON.stringify(decl.name)}] = ${resolved};\n`,
      );
    }
    for (const binding of scriptBindings) {
      const bridge = `${binding.name}Bridge`;
      const component = `${binding.factory}`;
      const platformBranch = binding.exported === true
        ? `(() => { throw new Error("[spin] cannot expose a platform controller as a machine"); })()`
        : `{ api: ${component}.attach(el), dispose() {} }`;
      scriptCalls.push(
        `  const ${bridge}Events = Object.fromEntries(Object.entries(${component}.events ?? {}).map(([eventName, contract]) => [contract.on, (details) => { el.dispatchEvent(new CustomEvent(eventName, { detail: contract.detail(details), bubbles: true })); }]));\n` +
          `  const ${bridge}Script = ${binding.args || "{}"};\n` +
          `  const ${bridge}Props = () => { const p = { ...${bridge}Script }; for (const k of ${component}.elementProps ?? []) { const v = hostProps[k]; if (v !== undefined) p[k] = v; } Object.assign(p, ${bridge}Events); delete p["@@resolve"]; delete p["@@slots"]; p["@@authored"] = (name) => authored(name) || name in ${bridge}Script; return p; };\n` +
          `  const ${bridge} = watch(${component}, () => "createBridge" in ${component}\n` +
          `    ? ${component}.createBridge(${bridge}Props, () => el, bridgeId(el, ${JSON.stringify(input.tag)}, ${JSON.stringify(binding.name)}))\n` +
          `    : ${platformBranch}, ${JSON.stringify(binding.name)});\n` +
          `  values[${JSON.stringify(binding.name)}] = ${bridge}.api;\n` +
          `  for (const command of ("createBridge" in ${component} ? ${component}.viewCommands ?? [] : ${component}.commands ?? [])) el[command] = (...args) => ${bridge}.api[command](...args);\n`,
      );
    }
    for (const binding of script.plainCalls) {
      scriptCalls.push(
        `  const ${binding.name} = ${binding.factory}(${binding.args});\n` +
          `  values[${JSON.stringify(binding.name)}] = ${binding.name};\n`,
      );
    }
  }
  const valueWirings: string[] = [];
  if (script !== undefined) {
    const bridged = new Set(scriptBindings.map((b) => b.name));
    if (script.propsDecl !== undefined) {
      bridged.add(script.propsDecl.name);
      bridged.add("props");
    }
    for (const name of [...script.imports, ...script.consumes.map((c) => c.name)]) {
      if (bridged.has(name)) continue;
      valueWirings.push(`  values[${JSON.stringify(name)}] = ${name};`);
    }
  }
  const hasConsume = scriptCalls.length > 0;
  const hasBindings = scriptBindings.length > 0;
  const componentRefs = scriptBindings.map((b) => b.factory);
  const propsDecl = script?.propsDecl;
  const declParserKey = (type: string | undefined): string | undefined => {
    if (type === "boolean") return "bool";
    if (type === "number" || type === "int") return "int";
    if (type === "string") return "string";
    if (type === "string[]") return "string[]";
    if (type !== undefined && type.endsWith("[]")) return "object[]";
    return undefined;
  };
  const declAttrEntries = (propsDecl?.fields ?? [])
    .flatMap((f) => {
      const key = declParserKey(f.type);
      return key === undefined ? [] : [`${JSON.stringify(f.name)}: attrParsers[${JSON.stringify(key)}]`];
    })
    .join(", ");
  const exportedBindings = scriptBindings.filter((b) => b.exported === true);
  const fieldParts = componentRefs.map((c) => `...(${c}.fields ?? [])`);
  if (propsDecl !== undefined && propsDecl.fields.length > 0) {
    fieldParts.push(`...${JSON.stringify(propsDecl.fields.map((f) => f.name))}`);
  }
  if (exportedBindings.length > 0) fieldParts.push(JSON.stringify("receiveControllers"));
  const fieldsExpr = fieldParts.length > 0
    ? `[...new Set([${fieldParts.join(", ")}])]`
    : "[]";
  const needsBuildCtx = hasConsume || exportedBindings.length > 0;
  const buildParams = needsBuildCtx ? "el, props: hostProps, watch, consume, authored, scope" : "el";
  const runtimeImport = `import { ${hasConsume ? "ACTIONS, define, uniqueId, projectSlots" : "ACTIONS, define, projectSlots"}${exportedBindings.length > 0 ? ", effect as __spinEffect, untrack as __spinUntrack" : ""}${propsDecl !== undefined ? ", attrParsers, resolveSfcProps" : ""} } from "@spinjs/components/runtime";`;
  const bridgeIdHelper = hasBindings
    ? 'const bridgeId = (el, tag, name) => el.id !== "" ? `${el.id}:${name}` : uniqueId(`${tag}-${name}`);'
    : "";
  const attributesExpr = hasBindings || declAttrEntries !== ""
    ? `, attributes: Object.assign({}, ${[
      ...componentRefs.map((c) => `${c}.attributes ?? {}`),
      ...(declAttrEntries !== "" ? [`{${declAttrEntries}}`] : []),
    ].join(", ")})`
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
    ...(componentRefs.length > 1
      ? [
        `const spinAttrParsersSeen = new Map();`,
        `for (const spinAttrs of [${componentRefs.map((c) => `${c}.attributes ?? {}`).join(", ")}]) for (const [spinKey, spinParser] of Object.entries(spinAttrs)) { if (spinAttrParsersSeen.has(spinKey) && spinAttrParsersSeen.get(spinKey) !== spinParser && ![${(propsDecl?.fields ?? []).map((f) => JSON.stringify(f.name)).join(", ")}].includes(spinKey)) throw new Error(\`[spin] ${input.tag}: conflicting attribute parsers for "\${spinKey}"\`); spinAttrParsersSeen.set(spinKey, spinParser); }`,
      ]
      : []),
    defineHead,
    `  const values = {};`,
    ...scriptCalls,
    ...valueWirings,
    `  values["@@slots"] = projectSlots(el);`,
    `  const { nodes } = create(actions, values, el);`,
    `  for (const node of nodes) el.appendChild(node);`,
    ...(exportedBindings.length > 0
      ? [
        `  {`,
        `    const controllersOf = () => Object.freeze({ ${exportedBindings.map((b) => `${JSON.stringify(b.name)}: ${b.name}Bridge.controller`).join(", ")} });`,
        `    let deliveredReceiver;`,
        `    let deliveredControllers;`,
        `    const releaseControllers = () => { const prev = deliveredReceiver; deliveredReceiver = undefined; deliveredControllers = undefined; if (typeof prev === "function") __spinUntrack(() => prev(undefined)); };`,
        `    scope.own(() => { ${exportedBindings.map((b) => `${b.name}Bridge.dispose(); `).join("")}releaseControllers(); });`,
        `    scope.run(() => __spinEffect(() => { const receiver = hostProps.receiveControllers; const next = typeof receiver === "function" ? receiver : undefined; if (next === deliveredReceiver) return; releaseControllers(); deliveredReceiver = next; if (next !== undefined) { deliveredControllers ??= controllersOf(); __spinUntrack(() => next(deliveredControllers)); } }));`,
        `  }`,
      ]
      : []),
    `} });`,
    ...(file.includes("/examples/")
      ? [`if (import.meta.hot) import.meta.hot.accept(() => import.meta.hot.invalidate());`]
      : []),
    `export default ${JSON.stringify(input.tag)};`,
  ].join("\n");
}

export { sanitizePrefix };
