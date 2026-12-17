export type InlinePart =
  | string
  | { readonly code: string }
  | { readonly href: string; readonly label: string };

export type CliDescription = string | readonly InlinePart[];

export interface CliEntry {
  readonly name: string;
  readonly badge?: string;
  readonly defaultValue?: string;
  readonly description: CliDescription;
  readonly detail?: string;
}

export function inlineMarkdown(description: CliDescription): string {
  if (typeof description === "string") return description;
  return description
    .map((part) =>
      typeof part === "string"
        ? part
        : "code" in part
          ? `\`${part.code}\``
          : `[${part.label}](${part.href})`
    )
    .join("");
}

export const CLI_INTRO: readonly InlinePart[] = [
  "Run ",
  { code: "npx spin --help" },
  " from the app root. Every command accepts ",
  { code: "--root <dir>" },
  " to target another directory. Commands backed by the project API also accept ",
  { code: "--url <url>" },
  " (or read ",
  { code: "SPIN_URL" },
  " / ",
  { code: "SPIN_DAEMON_URL" },
  ") to dial a running Spin API daemon; without one they run in-process against the local project, and no server is needed.",
];

export const CLI_EXIT_CODES: readonly InlinePart[] = [
  "Exit codes: ",
  { code: "0" },
  " for success or a clean check; ",
  { code: "1" },
  " when brand analysis or ",
  { code: "--contract" },
  " reports findings or invalid documents; ",
  { code: "2" },
  " for invalid arguments, missing or unreadable project inputs, or an operation that could not be applied; and ",
  { code: "130" },
  " when an interactive ",
  { code: "spin init" },
  " is interrupted.",
];

export const COMMANDS: readonly CliEntry[] = [
  {
    name: "spin init",
    badge: "setup",
    description: [
      "Sets up Spin in a project. In a terminal it opens Studio on the target directory to choose the design system, brand and starter design, then applies the plan. With ",
      { code: "--yes" },
      " — or when input is not a terminal — it scaffolds from the flags below without opening Studio.",
    ],
    detail:
      "Usage: spin init [options]. Flags: --root, --name, --language, --bundler, --prefix, --specifier-prefix, --vendor, --linter, --primitives, --from, --skill, --skill-dir, --brand-skill, --no-skill, --url, -y/--yes, -h/--help.",
  },
  {
    name: "spin studio",
    badge: "editor",
    description: [
      "Starts the standalone project API and Studio in the terminal. It binds ",
      { code: "127.0.0.1:7463" },
      " by default, prints the RPC endpoint and Studio URL, and stays running until stopped.",
    ],
    detail: "Usage: spin studio [options]. Flags: --root, --host (default 127.0.0.1), --port (default 7463), -h/--help.",
  },
  {
    name: "spin brand",
    badge: "inspect · rename",
    description: [
      "Actions: ",
      { code: "list" },
      " prints brand names; ",
      { code: "analyze [brand]" },
      " validates one brand or all brands when the name is omitted and warns about code files inside the themes directory; ",
      { code: "rename <from> <to>" },
      " renames a brand. Add ",
      { code: "--contract" },
      " to compare scale keys across the named brands (positional names or ",
      { code: "--contract=a,b" },
      "), and ",
      { code: "--migrate" },
      " to list missing keys with their neighbors. Contract checks do not edit files.",
    ],
    detail:
      "Usage: spin brand <list|analyze|rename> [name] [options]. Flags: --root, --url, --format text|json, --contract[=a,b], --migrate, -h/--help.",
  },
  {
    name: "spin component",
    badge: "list · contract · copy",
    description: [
      "Actions: ",
      { code: "list" },
      " lists available components; ",
      { code: "contract <name>" },
      " prints one component's contract: kind, tags, variants, tokens read or spent, its manifest (parts, slots, readers, methods, commands and events), and examples; ",
      { code: "copy <name> <example>" },
      " writes an example template to ",
      { code: "<components-dir>/<name>/<example>.spin" },
      " (default ",
      { code: "spin/components" },
      "), refuses to replace an existing file, refreshes ",
      { code: "src/spin-components.d.ts" },
      " when ",
      { code: "src/" },
      " exists, and prints the file and registered tag. The example name is required.",
    ],
    detail:
      "Usage: spin component <list|contract|copy> [name] [example] [options]. Flags: --root, --url, --format text|json, -h/--help.",
  },
  {
    name: "spin primitive",
    badge: "list · copy",
    description: [
      "Actions: ",
      { code: "list" },
      " lists shipped and project primitives with their origin, active state and file; ",
      { code: "copy <name>" },
      " writes the shipped definition to ",
      { code: "<themes-dir>/primitives/<name>.primitive.ts" },
      " (default ",
      { code: "spin/primitives" },
      ") so the local copy overrides the shipped version.",
    ],
    detail:
      "Usage: spin primitive <list|copy> [name] [options]. Flags: --root, --url, --format text|json, -h/--help.",
  },
  {
    name: "spin icons",
    badge: "audit",
    description: [
      "Action: ",
      { code: "audit" },
      " reads each brand's icon map and scans source files under ",
      { code: "src" },
      ", ",
      { code: "app" },
      " and ",
      { code: "lib" },
      " for icon usage. It reports used icons, unused aliases (dead) and used names missing from the map (unmapped). ",
      { code: "--format json" },
      " prints the complete report.",
    ],
    detail:
      "Usage: spin icons audit [options]. Flags: --root, --format text|json, -h/--help.",
  },
  {
    name: "spin skill",
    badge: "install",
    description: [
      "Action: ",
      { code: "install" },
      " writes or replaces the project agent skill in ",
      { code: "<skill-dir>/spin/" },
      " (default ",
      { code: ".agents/skills/spin/" },
      ") and its references. ",
      { code: "--skill-dir <dir>" },
      " selects ",
      { code: ".agents/skills" },
      ", ",
      { code: ".claude/skills" },
      ", ",
      { code: ".cursor/skills" },
      " or another directory inside the project. ",
      { code: "--brand-skill" },
      " also writes ",
      { code: "<brand>-brand/SKILL.md" },
      ", a snapshot of the current brand files; rerun after brand changes.",
    ],
    detail:
      "Usage: spin skill install [options]. Flags: --root, --url, --skill-dir, --brand-skill, -h/--help.",
  },
  {
    name: "spin mcp",
    badge: "agent server",
    description: [
      "Starts Spin's MCP server over standard input and output for coding agents. It reads the project in-process by default; ",
      { code: "--root <dir>" },
      " selects the project and ",
      { code: "--url <url>" },
      " dials a running Spin API daemon instead. See ",
      { href: "/docs/tooling/mcp", label: "Working with agents" },
      ".",
    ],
    detail: "Usage: spin mcp [options]. Flags: --root, --url, -h/--help.",
  },
  {
    name: "spin lsp",
    badge: "editor",
    description: [
      "Starts the language server over standard input and output for editors. It publishes project diagnostics plus CSS hover, vocabulary completion and quick fixes from the active design system. Start it from the project root or pass ",
      { code: "--root <dir>" },
      ". See ",
      { href: "/docs/tooling/lints", label: "Build checks & lints" },
      ".",
    ],
    detail: "Usage: spin lsp [options]. Flags: --root, -h/--help.",
  },
];

export const INIT_INTRO = "Non-interactive scaffolding uses these flags:";

export const INIT_OPTIONS: readonly CliEntry[] = [
  {
    name: "--root <dir>",
    badge: "default: cwd",
    description: "Project directory to initialize.",
  },
  {
    name: "--name <brand>",
    badge: "default: default",
    description:
      "First brand directory and theme name. Its generated design-system import prefix is <brand>-ui unless --specifier-prefix is set.",
  },
  {
    name: "--language <name>",
    badge: "default: minimal",
    description:
      "Seed design language: minimal, editorial, material, neobrutalist, neumorphic, glassmorphic or cyberpunk. Ignored when --from is set.",
  },
  {
    name: "--bundler <name>",
    badge: "default: detected",
    description:
      "Scaffold a config for vite, rspack, webpack, rollup, rolldown, esbuild or bun. When none is detected, manual setup steps are printed instead.",
  },
  {
    name: "--prefix <name>",
    description:
      "Custom-element prefix for project components. Defaults to the sanitized package name, else app.",
  },
  {
    name: "--specifier-prefix <pkg>",
    description:
      "Design-system import prefix for generated modules (for example @<your-design-system>), overriding <brand>-ui.",
  },
  {
    name: "--vendor",
    description:
      "Write the full design-language document as the brand's tokens.json instead of a sparse $extends layer.",
  },
  {
    name: "--from <brand>",
    description:
      "Copy an existing project brand directory as the first brand instead of seeding from a design language.",
  },
  {
    name: "--linter <name>",
    description:
      "oxlint, eslint or none. Detected from existing config or dependencies; non-interactive init uses none when neither is found.",
  },
  {
    name: "--primitives <set>",
    badge: "default: all",
    description:
      "all, none, or comma-separated shipped primitive names. Seeds spin/primitives/index.ts with the selection.",
  },
  {
    name: "--skill",
    description: "Install the project agent skill during setup. Default parent is .agents/skills.",
  },
  {
    name: "--skill-dir <dir>",
    description:
      "Skill parent directory: .agents/skills, .claude/skills, .cursor/skills or a custom path inside the project. Implies --skill.",
  },
  {
    name: "--brand-skill",
    description:
      "Also install <brand>-brand/SKILL.md, a snapshot of the brand files. Implies --skill.",
  },
  {
    name: "--no-skill",
    description: "Skip installing the project agent skill.",
  },
  {
    name: "--url <url>",
    description: "Use a running Spin API daemon instead of setting up in-process.",
  },
  {
    name: "-y, --yes",
    description: "Skip Studio setup and scaffold non-interactively from these flags.",
  },
  {
    name: "-h, --help",
    description: "Print help for init.",
  },
];

export const PLUGIN_INTRO: readonly InlinePart[] = [
  "Import ",
  { code: "spin" },
  " from ",
  { code: "@spinjs/dev/plugin" },
  ". The same options object works with every bundler accessor: ",
  { code: "spin.vite()" },
  ", ",
  { code: "spin.rspack()" },
  ", ",
  { code: "spin.webpack()" },
  ", ",
  { code: "spin.rollup()" },
  ", ",
  { code: "spin.rolldown()" },
  ", ",
  { code: "spin.esbuild()" },
  " and ",
  { code: "spin.bun()" },
  ". There is no per-bundler package entry. See ",
  { href: "/docs/getting-started/install", label: "Bundler Setup" },
  " for configuration files.",
];

export const PLUGIN_OPTIONS: readonly CliEntry[] = [
  {
    name: "config",
    badge: "string | SpinIntegration",
    description:
      "Explicit integration value or module path. Omitted, the plugin discovers spin.ts (or .mts, .js, .mjs) at the project root and falls back to embedded spin/ conventions.",
  },
  {
    name: "themes",
    badge: "Record<string, ThemeDocument>",
    description:
      "Explicit theme documents to build. Omitted, the plugin serves the integration's brands merged with local spin/<brand>/ directories; an open Studio overlay still takes precedence.",
  },
  {
    name: "content",
    badge: "ContentOptions",
    description:
      "Overrides what gets scanned: { filesystem?: string[]; pipeline?: { include?: RegExp[]; exclude?: RegExp[] } }.",
  },
  {
    name: "prefix",
    badge: "string",
    description:
      "Custom-element prefix for compiled project components. Defaults to the integration prefix, then the sanitized package name, then app.",
  },
  {
    name: "specifierPrefix",
    badge: "string",
    description:
      "Import prefix for generated design-system modules. Wins over the integration's specifierPrefix; absent, each brand uses <brand>-ui.",
  },
  {
    name: "strictClasses",
    badge: "boolean",
    defaultValue: "true",
    description:
      "Fail production builds on extracted classes the theme cannot produce. Development logs the same finding and keeps serving; false silences it.",
  },
  {
    name: "examples",
    badge: "boolean",
    defaultValue: "false",
    description:
      "Scans shipped primitive fixture and component example modules as content for apps that render an element gallery from data.",
  },
  {
    name: "studio",
    badge: "boolean",
    defaultValue: "true",
    description:
      "Mounts Studio and its API on the Vite dev server. False disables both the mount and the launcher.",
  },
  {
    name: "launcher",
    badge: "boolean",
    defaultValue: "true",
    description:
      "Injects the Studio launcher into the dev HTML. Setting studio to false disables it too.",
  },
  {
    name: "mount",
    badge: "(host: { server, root }) => void",
    description:
      "Replaces the built-in Studio mount with a custom root or Studio directory. Receives the dev server and resolved project root.",
  },
  {
    name: "apiBase",
    badge: "string",
    description:
      "Overrides the mounted Studio/API base path (default /__spin). The injected overlay uses the same path.",
  },
  {
    name: "studioUrl",
    badge: "string",
    description:
      "Loads Studio from a separate dev server instead of the bundled mount, for working on Studio itself.",
  },
];

export const DEV_SUBPATHS: readonly CliEntry[] = [
  {
    name: "@spinjs/dev/plugin",
    badge: "plugin",
    description:
      "Composed bundler plugin for Vite, Rspack, webpack, Rollup, Rolldown, esbuild and Bun, plus the build stages it composes.",
  },
  {
    name: "@spinjs/dev/theme",
    badge: "tokens",
    description:
      "Token parsing, resolution, validation, design languages and theme generation.",
  },
  {
    name: "@spinjs/dev/theme/base",
    badge: "theme base",
    description: "CSS document defaults, base preflights and font-face helpers for theme layers.",
  },
  {
    name: "@spinjs/dev/theme/theme-types",
    badge: "types",
    description: "Generated ThemeTokens and token path/value type declarations; no runtime code.",
  },
  {
    name: "@spinjs/dev/diagnostics",
    badge: "lints",
    description: "Oxlint plugin and diagnostic engine for Spin's source lints and rendered-page checks.",
  },
  {
    name: "@spinjs/dev/eslint",
    badge: "lints",
    description: "ESLint flat-config plugin and recommended rule preset over the same rules.",
  },
  {
    name: "@spinjs/dev/cli",
    badge: "cli",
    description: "The spin command runner and argument parser.",
  },
  {
    name: "@spinjs/dev/api",
    badge: "api",
    description: "RPC routers, transport and client factories used by Studio, the CLI and the MCP server.",
  },
  {
    name: "@spinjs/dev/api/client",
    badge: "api",
    description: "Browser-safe typed client over the project API.",
  },
  {
    name: "@spinjs/dev/mcp",
    badge: "agents",
    description: "MCP server builder constructed over a Spin API client.",
  },
  {
    name: "@spinjs/dev/mcp/main",
    badge: "agents",
    description: "Stdio MCP entry point that agent clients launch.",
  },
  {
    name: "@spinjs/dev/lsp",
    badge: "editor",
    description: "Editor features: project diagnostics, CSS hover, completions and quick fixes.",
  },
  {
    name: "@spinjs/dev/skill",
    badge: "agents",
    description: "Location of the shipped skill and the checklist renderer.",
  },
  {
    name: "@spinjs/dev/skill/authoring",
    badge: "agents",
    description: "Primitive authoring reference generation.",
  },
  {
    name: "@spinjs/dev/examples",
    badge: "examples",
    description: "Client-safe glue embedded in copied component examples.",
  },
  {
    name: "@spinjs/dev/design-system",
    badge: "design system",
    description: "Built-in design system and the createDesignSystem authoring API.",
  },
  {
    name: "@spinjs/dev/vent",
    badge: "plugin",
    description: "Filesystem-free plugin for sandboxed Vent builds.",
  },
];

export const RUNTIME_SUBPATHS: readonly CliEntry[] = [
  {
    name: "@spinjs/spin/<name>",
    badge: "machines",
    description: "Individual component definitions, such as tabs, select, dialog and pagination.",
  },
  {
    name: "@spinjs/spin",
    badge: "runtime",
    description:
      "Signals, custom elements, directives, actions, value constructors, layout patterns and ui().",
  },
  {
    name: "@spinjs/spin/fsm",
    badge: "statecharts",
    description: "Headless finite state machine: createMachine, interpret and event types.",
  },
  {
    name: "@spinjs/spin/primitives",
    badge: "primitives",
    description:
      "Built-in primitive definitions for tooling and custom definitions. In an app, import primitives from your design system's /primitives module.",
  },
  {
    name: "@spinjs/spin/testing",
    badge: "testing",
    description: "Test-only parseHTML DOM helper, isolated from browser type bundles.",
  },
  {
    name: "@spinjs/spin/compiler",
    badge: "compiler",
    description: "The .spin compiler: markup transform, include resolver and tag helpers.",
  },
  {
    name: "@spinjs/spin/examples",
    badge: "examples",
    description: "Importing registers every shipped component example element.",
  },
];
