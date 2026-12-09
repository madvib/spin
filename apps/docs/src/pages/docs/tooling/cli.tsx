/**
 * CLI Reference: commands, flags, plugin options, and published subpaths.
 */
import type { JSX } from "solid-js";
import { Code, PageHeader, PropList, Section, type PropEntry } from "../../../ui/index.ts";
import { GETTING_STARTED_SNIPPETS } from "../getting-started/getting-started.snippets.ts";
import { ch, ui } from "@spinjs/spinnaret/runtime";

const COMMANDS: readonly PropEntry[] = [
  {
    name: "spin init",
    badge: "scaffold",
    description:
      "Detects the bundler, creates the first brand, wires the plugin, writes the design-system entry and stylesheet, and scaffolds optional lint, MCP, and skill config.",
    detail:
      "Flags: --root, --name, --language, --bundler, --prefix, --linter, --skill, --skill-dir, --brand-skill, --no-skill, --vendor, --from, --url, -y / --yes",
  },
  {
    name: "spin studio",
    badge: "workbench",
    description: "Opens the standalone Studio and its project API.",
    detail: "Flags: --root, --port (default 7463), --host (default 127.0.0.1)",
  },
  {
    name: "spin brand",
    badge: "inspect · rename",
    description:
      "Lists brands, analyzes one brand or the corpus, compares contracts, migrates missing scale keys, and renames a brand.",
    detail:
      "Actions: list, analyze, rename. Flags: --root, --url, --format text|json, --contract[=a,b], --migrate",
  },
  {
    name: "spin component",
    badge: "list · contract · copy",
    description:
      "Lists machine components, prints a component contract, and copies an example into spin/components/.",
    detail: "Actions: list, contract, copy. Flags: --root, --url, --format text|json",
  },
  {
    name: "spin primitive",
    badge: "list · expand · copy · diff · update",
    description:
      "Lists CSS primitives, expands the stylesheet manifest, copies a primitive into the project, and diffs or updates copied primitives.",
    detail: "Actions: list, expand, copy, diff, update. Flags: --root, --url, --format text|json",
  },
  {
    name: "spin skill",
    badge: "install",
    description:
      "Installs or refreshes the agent skill and its references in .agents/skills/spin/ without reinitializing the project.",
    detail: "Flags: --root, --url, --skill-dir, --brand-skill",
  },
  {
    name: "spin mcp",
    badge: "agent server",
    description:
      "Starts the MCP server over stdio, reading the project in-process or dialing a running Studio.",
    detail: "Flags: --root, --url",
  },
  {
    name: "spin lsp",
    badge: "editor",
    description:
      "Starts the language server over stdio with diagnostics, hover CSS, completion, and quick fixes from the active design system.",
    detail: "Flags: --root",
  },
];

const PLUGIN_OPTIONS: readonly PropEntry[] = [
  {
    name: "config",
    badge: "string | SpinIntegration",
    description:
      "Explicit integration value or module path. Omitted, the plugin discovers spin.ts at the project root and falls back to embedded spin/ conventions.",
  },
  {
    name: "themes",
    badge: "Record<string, ThemeDocument>",
    description:
      "Explicit theme documents to serve verbatim instead of the integration's brand layer and local spin/<brand>/ files.",
  },
  {
    name: "presets",
    badge: "readonly Preset[]",
    description: "Additional UnoCSS presets composed alongside Spin's preset.",
  },
  {
    name: "icons",
    badge: "boolean",
    defaultValue: "true",
    description:
      "Registers the shipped Iconify preset and its five offline collections. An explicit icons preset in presets wins.",
  },
  {
    name: "shortcuts",
    badge: "UserShortcuts",
    description:
      "Legacy overlay for function-based shortcuts. Prefer pattern calls (Stack/Row/Box/Grid).",
  },
  {
    name: "content",
    badge: "ContentOptions",
    description: "Filesystem globs and pipeline include/exclude filters for class extraction.",
  },
  {
    name: "strictClasses",
    badge: "boolean",
    defaultValue: "true",
    description:
      "Fails production builds on classes the project cannot produce. Development reports the same finding and keeps serving.",
  },
  {
    name: "safelist",
    badge: "boolean",
    defaultValue: "false",
    description:
      "Emits the full utility catalog so classes named only as data still resolve. Ordinary apps leave it off and ship only what their sources name.",
  },
  {
    name: "examples",
    badge: "boolean",
    defaultValue: "false",
    description:
      "Scans the toolchain's example and taxonomy modules as content, for apps that render the element gallery from data.",
  },
  {
    name: "studio",
    badge: "boolean",
    defaultValue: "true",
    description: "Mounts Studio and its API on the Vite dev server.",
  },
  {
    name: "mount",
    badge: "(host) => void",
    description: "Overrides the Studio mount with a custom root or studio directory.",
  },
  {
    name: "apiBase",
    badge: "string",
    description: "Overrides the API address injected into the Studio launcher.",
  },
  {
    name: "studioUrl",
    badge: "string",
    description:
      "Loads Studio from a separate dev server instead of the bundled mount. Useful when developing Studio itself.",
  },
  {
    name: "launcher",
    badge: "boolean",
    defaultValue: "true",
    description: "Injects the floating Studio launcher. studio: false disables it too.",
  },
  {
    name: "prefix",
    badge: "string",
    description:
      "Custom-element prefix for compiled project components. Defaults to the integration prefix, then the sanitized package name, then app.",
  },
];

const DEV_SUBPATHS: readonly PropEntry[] = [
  {
    name: "@spinjs/dev",
    badge: "plugin",
    description:
      "Plugin entry for Vite, Rspack, webpack, Rollup, Rolldown, esbuild, and Bun. The /vite entry remains an alias.",
  },
  {
    name: "@spinjs/dev/preset",
    badge: "preset",
    description: "Standalone UnoCSS preset and CSS variable helpers.",
  },
  {
    name: "@spinjs/dev/preset/css",
    badge: "css",
    description: "CSS variable and stylesheet helpers.",
  },
  {
    name: "@spinjs/dev/preset/elements",
    badge: "types",
    description: "Custom-element type declarations.",
  },
  {
    name: "@spinjs/dev/elements",
    badge: "types",
    description: "Framework type entries for Spin elements.",
  },
  {
    name: "@spinjs/dev/elements/solid2",
    badge: "types",
    description: "Solid 2 JSX types for Spin elements.",
  },
  {
    name: "@spinjs/dev/theme",
    badge: "tokens",
    description: "Token parser, alias resolver, validator, design languages, and facets.",
  },
  {
    name: "@spinjs/dev/theme/base",
    badge: "tokens",
    description: "The base reference theme document.",
  },
  {
    name: "@spinjs/dev/diagnostics",
    badge: "lints",
    description: "The six spin/* rules and shared diagnostics engine.",
  },
  {
    name: "@spinjs/dev/eslint",
    badge: "eslint",
    description: "ESLint flat-config plugin and recommended set.",
  },
  {
    name: "@spinjs/dev/cli",
    badge: "cli",
    description: "The spin command runner and argument parser.",
  },
  { name: "@spinjs/dev/mcp", badge: "mcp", description: "Stdio MCP server for coding agents." },
  { name: "@spinjs/dev/lsp", badge: "lsp", description: "Language server over stdio." },
  {
    name: "@spinjs/dev/api",
    badge: "api",
    description: "Project procedures used by Studio and MCP.",
  },
  {
    name: "@spinjs/dev/api/client",
    badge: "api",
    description: "Typed client for the project API.",
  },
  {
    name: "@spinjs/dev/skill",
    badge: "skill",
    description: "Agent skill text and checklist rendering.",
  },
  {
    name: "@spinjs/dev/skill/authoring",
    badge: "skill",
    description: "Primitive authoring reference generation.",
  },
  {
    name: "@spinjs/dev/compositions",
    badge: "shortcuts",
    description: "Project-declared utility compositions.",
  },
  { name: "@spinjs/dev/examples", badge: "examples", description: "Component example recipes." },
  {
    name: "@spinjs/dev/design-system",
    badge: "design system",
    description: "Built-in design system and createDesignSystem authoring API.",
  },
];

const COMPONENT_SUBPATHS: readonly PropEntry[] = [
  {
    name: "@spinjs/components/<name>",
    badge: "machine",
    description: "Individual machine definitions and controllers.",
  },
  {
    name: "@spinjs/components/react",
    badge: "adapter",
    description: "useSpinController for React.",
  },
  {
    name: "@spinjs/components/solid",
    badge: "adapter",
    description: "useSpinController for Solid.",
  },
  { name: "@spinjs/components/vue", badge: "adapter", description: "useSpinController for Vue." },
  {
    name: "@spinjs/components/svelte",
    badge: "adapter",
    description: "spinController action/store for Svelte.",
  },
  {
    name: "@spinjs/components/controller",
    badge: "adapter",
    description: "spinController for vanilla DOM.",
  },
  {
    name: "@spinjs/components/runtime",
    badge: "runtime",
    description: "Signals, elements, directives, defineComponent, and defineController.",
  },
  {
    name: "@spinjs/components/fsm",
    badge: "statechart",
    description: "createMachine and interpret.",
  },
  {
    name: "@spinjs/components/props",
    badge: "props",
    description: "Prop parsing and authored-prop helpers.",
  },
  { name: "@spinjs/components/load", badge: "directive", description: "The load directive." },
  {
    name: "@spinjs/components/actions",
    badge: "actions",
    description: "The action registry and createAction/runAction lifecycle API.",
  },
  {
    name: "@spinjs/components/testing",
    badge: "testing",
    description: "DOM and statechart test helpers.",
  },
  {
    name: "@spinjs/components/compiler",
    badge: "compiler",
    description: "The .spin transform and tag helpers.",
  },
  {
    name: "@spinjs/components/examples",
    badge: "examples",
    description: "Example sources and machine definitions.",
  },
];

export default function ToolingCli(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="CLI Reference"
        lede="Commands, flags, plugin options, and package subpaths."
      />
      <Section id="commands" title="Commands and flags">
        <p class={ui({ maxWidth: ch(65) })}>
          Exit codes: <code class={ui({ textStyle: "code" })}>0</code> when clean or warnings only, <code class={ui({ textStyle: "code" })}>1</code> on validation or
          lint errors, and <code class={ui({ textStyle: "code" })}>2</code> on invalid arguments or unreadable files.
        </p>
        <PropList items={COMMANDS} />
      </Section>
      <Section id="plugin" title="SpinPluginOptions">
        <p class={ui({ maxWidth: ch(65) })}>
          Every bundler plugin accepts the same options object from <code class={ui({ textStyle: "code" })}>@spinjs/dev</code>. The
          existing <code class={ui({ textStyle: "code" })}>@spinjs/dev/vite</code> entry remains an alias.
        </p>
        <PropList items={PLUGIN_OPTIONS} />
        <Code code={GETTING_STARTED_SNIPPETS.viteOptions} lang="ts" title="Plugin options" />
      </Section>
      <Section id="subpaths" title="Published package subpaths">
        <h3 class={ui({ textStyle: "heading" })}>@spinjs/dev</h3>
        <PropList items={DEV_SUBPATHS} />
        <h3 class={ui({ textStyle: "heading" })}>@spinjs/components</h3>
        <PropList items={COMPONENT_SUBPATHS} />
      </Section>
    </main>
  );
}
