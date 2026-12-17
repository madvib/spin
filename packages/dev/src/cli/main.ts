/** The CLI: a client of the service. */

import { realpathSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { BundlerKind, SkillStatusEntry } from "@spinjs/server/project";
import {
  analyzeContract,
  contractInsertions,
  contractJson,
  formatContractMigrate,
  formatContractText,
} from "@spinjs/diagnostics";

/** A usage the CLI cannot make sense of. */
export class CliUsageError extends Error {}

/* ------------------------------------------------------------ the options -- */

const FORMATS = ["text", "json"] as const;

/** How the findings are printed. */
export type Format = (typeof FORMATS)[number];

/** The RPC mount the standalone daemon serves. */
const RPC_BASE = "/rpc";

const BRAND_ACTIONS = ["list", "analyze", "rename"] as const;
const COMPONENT_ACTIONS = ["list", "contract", "copy"] as const;
const PRIMITIVE_ACTIONS = ["list", "copy"] as const;
const SKILL_ACTIONS = ["install", "status"] as const;
const ICONS_ACTIONS = ["audit"] as const;
const LINTERS = ["oxlint", "eslint", "none"] as const;

/** The linter the generated config wires. */
export type Linter = (typeof LINTERS)[number];

/** The resolved `--format` value, or a usage error naming the choices. */
function parseFormat(value: string | undefined): Format {
  if (value !== "text" && value !== "json") {
    throw new CliUsageError(`--format takes ${FORMATS.join(" or ")} — not "${value}".`);
  }
  return value;
}

/** Reject an argument the command does not take. */
function unknownArgument(argument: Argument): never {
  throw new CliUsageError(
    argument.option
      ? `Unknown option "${argument.raw}".`
      : `Unexpected argument "${argument.raw}".`,
  );
}

/** The choices a list of names reads as, for a usage error. */
function joinNames(names: readonly string[]): string {
  if (names.length <= 2) return names.join(" or ");
  return `${names.slice(0, -1).join(", ")}, or ${names[names.length - 1]}`;
}

/** An action positional, validated against the command's actions. */
function parseAction<A extends string>(name: string, actions: readonly A[], noun: string): A {
  const action = actions.find((candidate) => candidate === name);
  if (action === undefined) {
    throw new CliUsageError(`${noun} takes ${joinNames(actions)} — not "${name}".`);
  }
  return action;
}

/** The action a command was given, or a usage error naming the choices. */
function requireAction<A extends string>(
  action: A | undefined,
  actions: readonly A[],
  noun: string,
): A {
  if (action === undefined) {
    throw new CliUsageError(`${noun} needs an action: ${joinNames(actions)}.`);
  }
  return action;
}

/** What the CLI was asked to do: make a project. */
export interface InitCommand {
  readonly kind: "init";
  /** The root to make the project in. */
  readonly root: string;
  /** The name of the first theme — the file stem it is written under. */
  readonly name?: string;
  /** The design language to seed the theme from. */
  readonly language?: string;
  /** The bundler the generated build config wires. Defaults to `"vite"`. */
  readonly bundler?: string;
  readonly prefix?: string;
  /** Package-mode DS: import prefix of the generated modules (e.g. `@<your-design-system>`). */
  readonly specifierPrefix?: string;
  /** Vendor the full design language text instead of a sparse `$extends` document. */
  readonly vendor?: boolean;
  /** The linter the generated config wires. Defaults to detected, else `"none"`. */
  readonly linter?: Linter;
  readonly skill?: boolean;
  /** Target directory (relative to root) for project agent skills. */
  readonly skillDir?: string;
  /** Generate the `<brand>-brand` skill alongside the general `spin` skill. */
  readonly brandSkill?: boolean;
  /** Primitive seed: "all" (default), "none", or comma-separated names. */
  readonly primitives?: string;
  /** The daemon to dial, when the procedures live elsewhere. */
  readonly url?: string;
  /** Seed from an existing brand directory instead of a design language. */
  readonly from?: string;
  /** Skip the interactive prompts. */
  readonly yes: boolean;
}

/** What the CLI was asked to do: open the standalone studio. */
export interface StudioCommand {
  readonly kind: "studio";
  /** The project root to serve. */
  readonly root: string;
  /** The port to bind. */
  readonly port?: number;
  /** The address to bind. */
  readonly host?: string;
}

/** What the CLI was asked to do: run the agent server over stdio. */
export interface McpCommand {
  readonly kind: "mcp";
  /** The project root to serve in-process. */
  readonly root?: string;
  /** The daemon to dial, when the procedures live elsewhere. */
  readonly url?: string;
}

/** What the CLI was asked to do: run the language server over stdio. */
export interface LspCommand {
  readonly kind: "lsp";
  /** The project root the server was started in. */
  readonly root?: string;
}

/** What the CLI was asked to do: read or rename a brand. */
export interface BrandCommand {
  readonly kind: "brand";
  readonly action: (typeof BRAND_ACTIONS)[number];
  /** The brand the action reads, for `analyze`. */
  readonly name?: string;
  /** The name the brand takes, for `rename`. */
  readonly to?: string;
  /** Whether the scale-key contract was asked for, via `--contract`. */
  readonly contract: boolean;
  /** The shipped set the contract compares: positionals, or `--contract=a,b`. */
  readonly contractThemes?: readonly string[];
  /** Whether the missing scale keys are listed with their neighbors. */
  readonly migrate: boolean;
  /** The project root to read. */
  readonly root?: string;
  /** The daemon to dial, when the procedures live elsewhere. */
  readonly url?: string;
  /** How the answer is printed. */
  readonly format: Format;
}

/** What the CLI was asked to do: read the components. */
export interface ComponentCommand {
  readonly kind: "component";
  readonly action: (typeof COMPONENT_ACTIONS)[number];
  /** The component the action reads, for `contract` and `copy`. */
  readonly name?: string;
  /** The example to copy, for `copy`. */
  readonly example?: string;
  /** The project root to read and to write the copy into. */
  readonly root?: string;
  /** The daemon to dial, when the procedures live elsewhere. */
  readonly url?: string;
  /** How the answer is printed. */
  readonly format: Format;
}

/** Manage CSS primitives. */
export interface PrimitiveCommand {
  readonly kind: "primitive";
  readonly action: (typeof PRIMITIVE_ACTIONS)[number];
  readonly name?: string;
  readonly root?: string;
  readonly url?: string;
  readonly format: Format;
}

export interface SkillCommand {
  readonly kind: "skill";
  readonly action: (typeof SKILL_ACTIONS)[number];
  readonly root?: string;
  readonly url?: string;
  /** Skill folder; unset resolves to the first known skill dir. */
  readonly skillDir?: string;
  readonly brandSkill: boolean;
}

/** What the CLI was asked to do: read the brand icons. */
export interface IconsCommand {
  readonly kind: "icons";
  readonly action: (typeof ICONS_ACTIONS)[number];
  readonly root?: string;
  readonly format: Format;
}

/** What the CLI was asked to do. */
export type Command =
  | InitCommand
  | StudioCommand
  | McpCommand
  | LspCommand
  | BrandCommand
  | ComponentCommand
  | PrimitiveCommand
  | SkillCommand
  | IconsCommand
  | HelpCommand;

/** What the CLI was asked to do when it was asked what it does. */
export interface HelpCommand {
  readonly kind: "help";
}

const USAGE = `spin — the project, its brands, and its components.
Usage:
  spin init [options]
  spin studio [options]
  spin mcp [options]
  spin lsp [options]
  spin brand <list|analyze|rename> [name] [options]
  spin component <list|contract|copy> [name] [example] [options]
  spin primitive <list|copy> [name] [options]
  spin skill <install|status> [options]
  spin icons audit [options]
Commands:
  init        scaffold a project, its first brand, and its bundler wiring
  studio      open the standalone theme editor: the API, and the studio beside it
  mcp         run the agent server over stdio
  lsp         run the language server over stdio
  brand       read the brands: list; analyze one document, or the corpus across all; rename one
  component   read the components: list, contract, or copy an example
  primitive   manage typed primitives: list, copy locally
  skill       install, refresh, or inspect the project agent skill
  icons       read the brand icons: usage, dead aliases, style coverage
Options for init:
  --root <dir>           the project root (default: the current directory)
  --name <name>          the first theme's file stem (default: default)
  --language <language>  minimal | editorial | material | neobrutalist | neumorphic | glassmorphic | cyberpunk (default: minimal)
  --bundler <bundler>    vite | rspack | webpack | rollup | rolldown | esbuild | bun (default: detected; manual when none)
  --prefix <prefix>      custom-element prefix for project components
  --specifier-prefix <pkg>  package-mode DS import prefix (e.g. @<your-design-system>)
  --vendor               vendor the full design language text instead of a sparse document
  --linter <linter>      oxlint | eslint | none (default: detected, else none)
  --primitives <set>     all | none | comma-separated names (default: all)
  --skill                write the project agent skill (default: .agents/skills/spin)
  --skill-dir <dir>      skill folder (.agents/skills | .claude/skills | .cursor/skills | custom)
  --brand-skill          generate <brand>-brand/SKILL.md beside the spin skill
  --no-skill             skip the project agent skill
  --from <brand>         seed from an existing brand instead of a design language
  --url <url>            the daemon to dial (default: in-process)
  -y, --yes              skip the interactive prompts
  -h, --help             this text

Options for studio:
  --root <dir>           the project root (default: the current directory)
  --port <n>             the port to bind (default: 7463)
  --host <addr>          the address to bind (default: 127.0.0.1)
  -h, --help             this text

Options for mcp:
  --root <dir>           the project root (default: the current directory)
  --url <url>            the daemon to dial (default: in-process)
  -h, --help             this text

Options for lsp:
  --root <dir>           the project root (default: the current directory)
  -h, --help             this text

Options for brand:
  --root <dir>           the project root (default: the current directory)
  --url <url>            the daemon to dial (default: in-process)
  --format <text|json>   how the answer is printed (default: text)
  --contract[=a,b]       compare the scale keys across the shipped set (names the themes, or reads positionals)
  --migrate              list the missing scale keys with their neighbors (needs --contract)
  -h, --help             this text

Options for component:
  --root <dir>           the project root (default: the current directory)
  --url <url>            the daemon to dial (default: in-process)
  --format <text|json>   how the answer is printed (default: text)
  -h, --help             this text

Options for primitive:
  --root <dir>           the project root (default: the current directory)
  --url <url>            the daemon to dial (default: in-process)
  --format <text|json>   how the answer is printed (default: text)
  -h, --help             this text

Options for icons:
  --root <dir>           the project root (default: the current directory)
  --format <text|json>   how the answer is printed (default: text)
  -h, --help             this text

Options for skill:
  --root <dir>           the project root (default: the current directory)
  --url <url>            the daemon to dial (default: in-process)
  --skill-dir <dir>      skill folder (default: .agents/skills)
  --brand-skill          also generate the project-specific brand skill (install only)
  -h, --help             this text

Exit codes:
  0  nothing to report
  1  an error to report
  2  the CLI could not read what it was asked to read`;

/** Read the command line. */
export function parseArgs(argv: readonly string[]): Command {
  // A `--` is the end of the options: everything after it is the command,
  // whatever it is called.
  const [command, ...rest] = argv[0] === "--" ? argv.slice(1) : argv;
  if (command === undefined) {
    throw new CliUsageError(
      "Name a command: init, studio, mcp, lsp, brand, component, primitive, skill, or icons.",
    );
  }
  if (command === "-h" || command === "--help" || command === "help") {
    return { kind: "help" };
  }
  if (command === "lint")
    throw new CliUsageError(
      `Unknown command "lint". Run the spin rules through oxlint or ESLint instead.`,
    );
  if (command === "init") return parseInit(rest);
  if (command === "studio") return parseStudio(rest);
  if (command === "mcp") return parseMcp(rest);
  if (command === "lsp") return parseLsp(rest);
  if (command === "brand") return parseBrand(rest);
  if (command === "component") return parseComponent(rest);
  if (command === "primitive") return parsePrimitive(rest);
  if (command === "skill") return parseSkill(rest);
  if (command === "icons") return parseIcons(rest);
  throw new CliUsageError(`Unknown command "${command}".`);
}
/** Make a project: a theme, and a build config that wires spin. */
function parseInit(argv: readonly string[]): Command {
  let root = process.cwd();
  let name: string | undefined;
  let language: string | undefined;
  let bundler: string | undefined;
  let prefix: string | undefined;
  let specifierPrefix: string | undefined;
  let vendor: boolean | undefined;
  let linter: Linter | undefined;
  let skill: boolean | undefined;
  let skillDir: string | undefined;
  let brandSkill: boolean | undefined;
  let primitives: string | undefined;
  let url: string | undefined;
  let from: string | undefined;
  let yes = false;

  for (const argument of read(argv)) {
    switch (argument.name) {
      case "help":
        return { kind: "help" };
      case "root":
        root = argument.value as string;
        break;
      case "name":
        name = argument.value as string;
        break;
      case "language":
        language = argument.value as string;
        break;
      case "bundler":
        bundler = argument.value as string;
        break;
      case "prefix":
        prefix = argument.value as string;
        break;
      case "specifier-prefix":
        specifierPrefix = argument.value as string;
        break;
      case "vendor":
        vendor = true;
        break;
      case "linter": {
        const value = argument.value as string;
        const parsed = LINTERS.find((candidate) => candidate === value);
        if (parsed === undefined) {
          throw new CliUsageError(`--linter takes ${LINTERS.join(", ")} — not "${value}".`);
        }
        linter = parsed;
        break;
      }
      case "skill":
        skill = true;
        break;
      case "skill-dir":
        skillDir = argument.value as string;
        skill ??= true;
        break;
      case "brand-skill":
        brandSkill = true;
        skill ??= true;
        break;
      case "primitives":
        primitives = argument.value as string;
        break;
      case "no-skill":
        skill = false;
        break;
      case "url":
        url = argument.value as string;
        break;
      case "from":
        from = argument.value as string;
        break;
      case "yes":
        yes = true;
        break;
      default:
        unknownArgument(argument);
    }
  }
  return {
    kind: "init",
    root,
    ...(name === undefined ? {} : { name }),
    ...(language === undefined ? {} : { language }),
    ...(bundler === undefined ? {} : { bundler }),
    ...(prefix === undefined ? {} : { prefix }),
    ...(specifierPrefix === undefined ? {} : { specifierPrefix }),
    ...(vendor === undefined ? {} : { vendor }),
    ...(linter === undefined ? {} : { linter }),
    ...(skill === undefined ? {} : { skill }),
    ...(skillDir === undefined ? {} : { skillDir }),
    ...(brandSkill === undefined ? {} : { brandSkill }),
    ...(primitives === undefined ? {} : { primitives }),
    ...(url === undefined ? {} : { url }),
    ...(from === undefined ? {} : { from }),
    yes,
  };
}

/** Open the standalone studio: the API, and the studio beside it. */
function parseStudio(argv: readonly string[]): Command {
  let root = process.cwd();
  let port: number | undefined;
  let host: string | undefined;

  for (const argument of read(argv)) {
    switch (argument.name) {
      case "help":
        return { kind: "help" };
      case "root":
        root = argument.value as string;
        break;
      case "port": {
        const value = Number(argument.value);
        if (!Number.isInteger(value) || value < 0 || value > 65535) {
          throw new CliUsageError(`--port takes a port number, not "${argument.value}".`);
        }
        port = value;
        break;
      }
      case "host":
        host = argument.value as string;
        break;
      default:
        unknownArgument(argument);
    }
  }
  return {
    kind: "studio",
    root,
    ...(port === undefined ? {} : { port }),
    ...(host === undefined ? {} : { host }),
  };
}

/** Run the agent server over stdio. */
function parseMcp(argv: readonly string[]): Command {
  let root: string | undefined;
  let url: string | undefined;

  for (const argument of read(argv)) {
    switch (argument.name) {
      case "help":
        return { kind: "help" };
      case "root":
        root = argument.value as string;
        break;
      case "url":
        url = argument.value as string;
        break;
      default:
        unknownArgument(argument);
    }
  }
  return {
    kind: "mcp",
    ...(root === undefined ? {} : { root }),
    ...(url === undefined ? {} : { url }),
  };
}

/** Run the language server over stdio. */
function parseLsp(argv: readonly string[]): Command {
  let root: string | undefined;

  for (const argument of read(argv)) {
    switch (argument.name) {
      case "help":
        return { kind: "help" };
      case "root":
        root = argument.value as string;
        break;
      default:
        unknownArgument(argument);
    }
  }
  return {
    kind: "lsp",
    ...(root === undefined ? {} : { root }),
  };
}

/** Read or rename a brand: list, analyze, or rename. */
function parseBrand(argv: readonly string[]): Command {
  let action: BrandCommand["action"] | undefined;
  let name: string | undefined;
  let to: string | undefined;
  let contract = false;
  let contractThemes: string[] | undefined;
  const positionals: string[] = [];
  let migrate = false;
  let root: string | undefined;
  let url: string | undefined;
  let format: Format = "text";
  const addContractThemes = (value: string): void => {
    contractThemes ??= [];
    for (const entry of value.split(",")) {
      const theme = entry.trim();
      if (theme !== "" && !contractThemes.includes(theme)) contractThemes.push(theme);
    }
  };

  for (const argument of read(argv)) {
    switch (argument.name) {
      case "help":
        return { kind: "help" };
      case "root":
        root = argument.value as string;
        break;
      case "url":
        url = argument.value as string;
        break;
      case "format":
        format = parseFormat(argument.value);
        break;
      case "contract":
        contract = true;
        if (argument.value !== undefined) addContractThemes(argument.value);
        break;
      case "migrate":
        migrate = true;
        break;
      default:
        if (argument.option) unknownArgument(argument);
        if (action === undefined) {
          action = parseAction(argument.name, BRAND_ACTIONS, "brand");
        } else {
          positionals.push(argument.name);
        }
    }
  }
  action = requireAction(action, BRAND_ACTIONS, "brand");
  if (action === "rename") {
    // Rename takes exactly two names: the brand's, and the name it takes.
    if (positionals.length !== 2 || positionals[0] === undefined || positionals[1] === undefined) {
      throw new CliUsageError("brand rename needs the brand's name and the name it takes.");
    }
    name = positionals[0];
    to = positionals[1];
  } else if (action === "analyze" && contract) {
    for (const positional of positionals) addContractThemes(positional);
  } else if (positionals.length === 1 && name === undefined) {
    name = positionals[0];
  } else if (positionals.length > 0) {
    throw new CliUsageError(`Unexpected argument "${positionals[positionals.length - 1]}".`);
  }
  return {
    kind: "brand",
    action,
    ...(name === undefined ? {} : { name }),
    ...(to === undefined ? {} : { to }),
    contract,
    ...(contractThemes === undefined || contractThemes.length === 0 ? {} : { contractThemes }),
    migrate,
    ...(root === undefined ? {} : { root }),
    ...(url === undefined ? {} : { url }),
    format,
  };
}

/** Read the components: list, contract, or copy an example. */
function parseComponent(argv: readonly string[]): Command {
  let action: ComponentCommand["action"] | undefined;
  let name: string | undefined;
  let example: string | undefined;
  let root: string | undefined;
  let url: string | undefined;
  let format: Format = "text";

  for (const argument of read(argv)) {
    switch (argument.name) {
      case "help":
        return { kind: "help" };
      case "root":
        root = argument.value as string;
        break;
      case "url":
        url = argument.value as string;
        break;
      case "format":
        format = parseFormat(argument.value);
        break;
      default:
        if (argument.option) unknownArgument(argument);
        if (action === undefined) {
          action = parseAction(argument.name, COMPONENT_ACTIONS, "component");
        } else if (name === undefined) {
          name = argument.name;
        } else if (example === undefined) {
          example = argument.name;
        } else {
          throw new CliUsageError(`Unexpected argument "${argument.raw}".`);
        }
    }
  }
  action = requireAction(action, COMPONENT_ACTIONS, "component");
  return {
    kind: "component",
    action,
    ...(name === undefined ? {} : { name }),
    ...(example === undefined ? {} : { example }),
    ...(root === undefined ? {} : { root }),
    ...(url === undefined ? {} : { url }),
    format,
  };
}

function parseSkill(argv: readonly string[]): Command {
  let action: SkillCommand["action"] | undefined;
  let root: string | undefined;
  let url: string | undefined;
  let skillDir: string | undefined;
  let brandSkill = false;
  for (const argument of read(argv)) {
    switch (argument.name) {
      case "help":
        return { kind: "help" };
      case "root":
        root = argument.value;
        break;
      case "url":
        url = argument.value;
        break;
      case "skill-dir":
        skillDir = argument.value as string;
        break;
      case "brand-skill":
        brandSkill = true;
        break;
      default:
        if (argument.option) unknownArgument(argument);
        if (action !== undefined) {
          throw new CliUsageError(`skill takes install or status — not "${argument.raw}".`);
        }
        action = parseAction(argument.name, SKILL_ACTIONS, "skill");
    }
  }
  action = requireAction(action, SKILL_ACTIONS, "skill");
  return {
    kind: "skill",
    action,
    brandSkill,
    ...(skillDir === undefined ? {} : { skillDir }),
    ...(root === undefined ? {} : { root }),
    ...(url === undefined ? {} : { url }),
  };
}

function parsePrimitive(argv: readonly string[]): Command {
  let action: PrimitiveCommand["action"] | undefined;
  let name: string | undefined;
  let root: string | undefined;
  let url: string | undefined;
  let format: Format = "text";
  for (const argument of read(argv)) {
    switch (argument.name) {
      case "help":
        return { kind: "help" };
      case "root":
        root = argument.value;
        break;
      case "url":
        url = argument.value;
        break;
      case "format":
        format = parseFormat(argument.value);
        break;
      default:
        if (argument.option) unknownArgument(argument);
        if (action === undefined) {
          action = parseAction(argument.name, PRIMITIVE_ACTIONS, "primitive");
        } else if (name === undefined) {
          name = argument.name;
        } else {
          throw new CliUsageError(`Unexpected argument "${argument.raw}".`);
        }
    }
  }
  action = requireAction(action, PRIMITIVE_ACTIONS, "primitive");
  return {
    kind: "primitive",
    action,
    ...(name === undefined ? {} : { name }),
    ...(root === undefined ? {} : { root }),
    ...(url === undefined ? {} : { url }),
    format,
  };
}

/** Read the brand icons to audit. */
function parseIcons(argv: readonly string[]): Command {
  let action: IconsCommand["action"] | undefined;
  let root: string | undefined;
  let format: Format = "text";
  for (const argument of read(argv)) {
    switch (argument.name) {
      case "help":
        return { kind: "help" };
      case "root":
        root = argument.value;
        break;
      case "url":
        throw new CliUsageError("icons audit reads the local project and does not accept --url.");
      case "format":
        format = parseFormat(argument.value);
        break;
      default:
        if (argument.option) unknownArgument(argument);
        if (action !== undefined) {
          throw new CliUsageError(`icons takes audit — not "${argument.raw}".`);
        }
        action = parseAction(argument.name, ICONS_ACTIONS, "icons");
    }
  }
  action = requireAction(action, ICONS_ACTIONS, "icons");
  return {
    kind: "icons",
    action,
    format,
    ...(root === undefined ? {} : { root }),
  };
}

/** Options that take the following argument as their value. */
const VALUE_OPTIONS: Record<string, true> = {
  format: true,
  root: true,
  url: true,
  name: true,
  language: true,
  bundler: true,
  prefix: true,
  "specifier-prefix": true,
  linter: true,
  "skill-dir": true,
  primitives: true,
  from: true,
  port: true,
  host: true,
};

/**
 * The arguments, as name and value.
 *
 * An option that takes a value takes the next argument; one that does not
 * is named on its own. A `--name=value` is the same as a `--name value`.
 */
function read(argv: readonly string[]): Argument[] {
  const out: Argument[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index] as string;
    if (argument === "--") {
      // The end of the options: what follows is what the command is given.
      for (const rest of argv.slice(index + 1)) {
        out.push({ name: rest, option: false, raw: rest });
      }
      break;
    }
    if (!argument.startsWith("-")) {
      out.push({ name: argument, option: false, raw: argument });
      continue;
    }
    const equals = argument.indexOf("=");
    if (equals >= 0) {
      const name = argument.slice(2, equals);
      out.push({
        name,
        value: argument.slice(equals + 1),
        option: true,
        raw: argument,
      });
      continue;
    }
    const short = argument.replace(/^--?/, "");
    const name = short === "y" ? "yes" : short === "h" ? "help" : short;
    if (!Object.hasOwn(VALUE_OPTIONS, name)) {
      out.push({ name, option: true, raw: argument });
      continue;
    }
    const value = argv[index + 1];
    if (value === undefined) {
      throw new CliUsageError(`${argument} needs a value.`);
    }
    index += 1;
    out.push({ name, value, option: true, raw: argument });
  }
  return out;
}

/** One argument, as the command line wrote it. */
interface Argument {
  /** The name, without the dashes. */
  readonly name: string;
  /** The value, when the option takes one. */
  readonly value?: string;
  /** Whether it was written as an option. */
  readonly option: boolean;
  /** The text as it was written. */
  readonly raw: string;
}

/* ------------------------------------------------------------------ the run -- */

/** A thrown value as the message a script reads on stderr. */
function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Warn a thrown error; the CLI could not read what it was asked to read: exit 2. */
function warnError(warn: (line: string) => void, error: unknown): number {
  warn(errorMessage(error));
  return 2;
}

/** The project root a command serves: its `--root`, else the working directory. */
function rootOf(command: { readonly root?: string }): string {
  return command.root ?? process.cwd();
}

/** The root argument a procedure takes, when the command named one. */
function rootArg(
  command: { readonly root?: string },
): { readonly root: string } | Record<string, never> {
  return command.root === undefined ? {} : { root: command.root };
}

/** The spin client a command dials, loaded lazily like the other handler imports. */
async function clientFor(command: { readonly root?: string; readonly url?: string }) {
  const { resolveSpinClient } = await import("../api/index.ts");
  return resolveSpinClient({ root: command.root, url: command.url });
}

/**
 * Run the CLI.
 *
 * The exit code is what a script reads: 0 when the command ran, 2 when the
 * CLI could not read what it was asked to read.
 */
export async function run(
  argv: readonly string[],
  write: (line: string) => void = (line) => console.log(line),
  warn: (line: string) => void = (line) => console.error(line),
): Promise<number> {
  let command: Command;
  try {
    command = parseArgs(argv);
  } catch (error) {
    warn(errorMessage(error));
    warn(USAGE);
    return 2;
  }
  if (command.kind === "help") {
    write(USAGE);
    return 0;
  }
  switch (command.kind) {
    case "init":
      return await runInit(command, write, warn);
    case "studio":
      return await runStudio(command, write, warn);
    case "mcp":
      return await runMcp(command, write, warn);
    case "lsp":
      return await runLsp(command, write, warn);
    case "brand":
      return await runBrand(command, write, warn);
    case "component":
      return await runComponent(command, write, warn);
    case "primitive":
      return await runPrimitive(command, write, warn);
    case "skill":
      return await runSkill(command, write, warn);
    case "icons":
      return await runIcons(command, write, warn);
  }
}

async function runIcons(
  command: IconsCommand,
  write: (line: string) => void,
  warn: (line: string) => void,
): Promise<number> {
  const { auditBrandIcons } = await import("./icons-audit.ts");
  try {
    const report = await auditBrandIcons(rootOf(command));
    if (command.format === "json") {
      write(JSON.stringify(report, null, 2));
      return 0;
    }
    if (report.brands.length === 0) {
      warn("No brands with icon maps found.");
      return 2;
    }
    for (const brand of report.brands) {
      write(`${brand.name} (${brand.library}, ${brand.style}): ${brand.used.length} used, ${brand.dead.length} dead`);
      for (const name of brand.dead) write(`  dead: ${name}`);
      for (const name of brand.unmapped) write(`  unmapped use: ${name}`);
    }
    return 0;
  } catch (error) {
    return warnError(warn, error);
  }
}

function skillDifferenceSummary(entry: SkillStatusEntry): string {
  const differences = entry.files
    .filter((file) => file.state !== "current")
    .map((file) => `${file.path} (${file.state})`);
  return differences.length > 0 ? differences.join(", ") : "metadata";
}

function formatSkillStatus(entry: SkillStatusEntry): string {
  const supplied = entry.installedSource ?? entry.source;
  switch (entry.state) {
    case "missing": {
      const files = entry.files.map((file) => file.path).join(", ");
      return `${entry.dir}: spin skill not installed — running ${entry.availableVersion} (${entry.source}); would write: ${files}; ${entry.nextStep ?? ""}`.trim();
    }
    case "current":
      return `${entry.dir}: spin skill current at ${entry.installedVersion} (supplied by ${supplied}); running ${entry.availableVersion}`;
    case "update-available":
      return `${entry.dir}: spin skill update available — installed ${entry.installedVersion} (supplied by ${supplied}), running ${entry.availableVersion} (${entry.source}); differs: ${skillDifferenceSummary(entry)}; ${entry.nextStep ?? ""}`.trim();
    case "modified":
      return `${entry.dir}: spin skill modified — installed ${entry.installedVersion} (supplied by ${supplied}); differs: ${skillDifferenceSummary(entry)}; ${entry.nextStep ?? ""}`.trim();
    case "unrecognized":
      return `${entry.dir}: spin skill unrecognized legacy install — no Spin ownership metadata; ${entry.nextStep ?? ""}`.trim();
    case "newer":
      return `${entry.dir}: spin skill newer than running ${entry.availableVersion} — installed ${entry.installedVersion} (supplied by ${supplied}); ${entry.nextStep ?? ""}`.trim();
  }
}

async function runSkill(
  command: SkillCommand,
  write: (line: string) => void,
  warn: (line: string) => void,
): Promise<number> {
  const { KNOWN_SKILL_DIRS } = await import("@spinjs/server/project");
  const client = await clientFor(command);
  try {
    if (command.action === "status") {
      const result = await client.project.skills.status({
        ...rootArg(command),
        ...(command.skillDir === undefined ? {} : { customDir: command.skillDir }),
      });
      for (const entry of result.dirs) write(formatSkillStatus(entry));
      return 0;
    }
    const result = await client.project.skills.install({
      ...rootArg(command),
      skillDir: command.skillDir ?? KNOWN_SKILL_DIRS[0],
      brandSkill: command.brandSkill,
    });
    if (result.error !== null) {
      warn(result.error);
      return 2;
    }
    if (result.written.length === 0) write("Spin skill is current.");
    for (const file of result.written) write(file);
    if (command.brandSkill && !result.written.some((file) => file.endsWith("-brand/SKILL.md"))) {
      warn("Cannot generate the brand skill: no project brand with readable tokens was found.");
      return 2;
    }
    return 0;
  } catch (error) {
    return warnError(warn, error);
  }
}

/** Open the local Studio setup session and keep serving until apply, open, cancel, or interrupt. */
async function runInteractiveInit(
  command: InitCommand,
  write: (line: string) => void,
  warn: (line: string) => void,
): Promise<number> {
  const { startDaemon } = await import("@spinjs/server/daemon");
  const { createSpinApp } = await import("../api/index.ts");
  const { endSetupSession, onSetupCancel, startSetupSession } = await import(
    "@spinjs/server/project"
  );
  const { resolve } = await import("node:path");
  const root = resolve(rootOf(command));
  try {
    const session = await startSetupSession(root);
    const daemon = await startDaemon({
      root,
      app: createSpinApp({ root, base: RPC_BASE }),
      port: 0,
    });
    const studioUrl = new URL(
      `/studio/init?cap=${encodeURIComponent(session.capability)}`,
      daemon.url,
    ).toString();
    write(`${studioUrl} — open Spin Studio to configure this project`);
    const { spawn } = await import("node:child_process");
    const opener: readonly [string, readonly string[]] =
      process.platform === "darwin"
        ? ["open", [studioUrl]]
        : process.platform === "win32"
          ? ["cmd", ["/c", "start", "", studioUrl]]
          : ["xdg-open", [studioUrl]];
    try {
      const child = spawn(opener[0], [...opener[1]], { detached: true, stdio: "ignore" });
      child.on("error", () => {
        write(`Open this link in your browser: ${studioUrl}`);
      });
      child.unref();
    } catch {
      write(`Open this link in your browser: ${studioUrl}`);
    }
    return await new Promise<number>((resolvePromise) => {
      let finished = false;
      const finish = (code: number): void => {
        if (finished) return;
        finished = true;
        onSetupCancel(undefined);
        process.off("SIGINT", onSigint);
        process.off("SIGTERM", onSigterm);
        endSetupSession();
        daemon.close();
        resolvePromise(code);
      };
      const onSigint = (): void => finish(130);
      const onSigterm = (): void => finish(130);
      process.on("SIGINT", onSigint);
      process.on("SIGTERM", onSigterm);
      onSetupCancel(() => finish(0));
    });
  } catch (error) {
    return warnError(warn, error);
  }
}

/** Make a project: a brand, and a build config that wires spin. */
async function runInit(
  command: InitCommand,
  write: (line: string) => void,
  warn: (line: string) => void,
): Promise<number> {
  const interactive = process.stdin.isTTY === true && !command.yes && command.url === undefined;
  if (interactive) return await runInteractiveInit(command, write, warn);
  const { detectBundler, PROJECT_DIR } = await import("@spinjs/server/project");
  const name = command.name ?? "default";
  const language = command.language ?? "minimal";
  const { linter, skill, skillDir, brandSkill } = command;
  const bundler = command.bundler ?? (await detectBundler(command.root));
  const client = await clientFor(command);
  const fail = (error: string): number => {
    warn(error);
    return 2;
  };
  let manual: readonly string[] = [];
  try {
    const inited = await client.project.init({
      root: command.root,
      name,
      language,
      ...(bundler === undefined ? {} : { bundler: bundler as BundlerKind }),
      ...(command.prefix === undefined ? {} : { prefix: command.prefix }),
      ...(command.specifierPrefix === undefined
        ? {}
        : { specifierPrefix: command.specifierPrefix }),
      ...(command.vendor === undefined ? {} : { vendor: command.vendor }),
      ...(linter === undefined ? {} : { linter }),
      ...(skill === undefined ? {} : { skill }),
      ...(skillDir === undefined ? {} : { skillDir }),
      ...(brandSkill === undefined ? {} : { brandSkill }),
      ...(command.from === undefined ? {} : { from: command.from }),
      ...(command.primitives === undefined
        ? {}
        : {
            primitives:
              command.primitives === "none"
                ? []
                : command.primitives === "all"
                  ? Object.keys(
                      (await import("@spinjs/primitives/primitive-sources")).PRIMITIVE_SOURCES,
                    )
                  : command.primitives.split(",").map((n) => n.trim()).filter(Boolean),
          }),
    });
    if (inited.error !== null) return fail(inited.error);
    manual = inited.manual ?? [];
  } catch (error) {
    return warnError(warn, error);
  }
  write(`Initialized ${PROJECT_DIR}/${name}/tokens.json (${language}, ${bundler ?? "manual"})`);
  for (const line of manual) write(line);
  return 0;
}

/** Open the standalone studio: the API, and the studio beside it. */
async function runStudio(
  command: StudioCommand,
  write: (line: string) => void,
  warn: (line: string) => void,
): Promise<number> {
  const { startDaemon } = await import("@spinjs/server/daemon");
  const { createSpinApp } = await import("../api/index.ts");
  const { randomUUID } = await import("node:crypto");
  const {
    canonicalProjectRoot,
    isLoopbackHost,
    registerStudioSession,
  } = await import("@spinjs/server");
  const root = canonicalProjectRoot(command.root);
  const sessionId = randomUUID();
  const daemon = await startDaemon({
    root,
    app: createSpinApp({ root, base: RPC_BASE, sessionId }),
    ...(command.port === undefined ? {} : { port: command.port }),
    ...(command.host === undefined ? {} : { hostname: command.host }),
  });
  const host = command.host ?? "127.0.0.1";
  const registration = isLoopbackHost(host)
    ? await registerStudioSession({
        sessionId,
        projectRoot: root,
        rpcUrl: daemon.url,
      })
    : {
        sessionId,
        published: false,
        reason: `Studio is bound to non-loopback host ${host}`,
        remove: async (): Promise<void> => {},
      };

  write(`${daemon.url} — rpc`);
  write(`${new URL("/studio/?library", daemon.url)} — studio`);
  if (!registration.published) {
    warn(
      `Studio discovery disabled: ${registration.reason}. Use --url ${daemon.url} to connect explicitly.`,
    );
  }
  return await new Promise<number>((resolvePromise) => {
    let finished = false;
    const finish = (code: number): void => {
      if (finished) return;
      finished = true;
      process.off("SIGINT", onSigint);
      process.off("SIGTERM", onSigterm);
      void registration.remove().finally(() => {
        daemon.close();
        resolvePromise(code);
      });
    };
    const onSigint = (): void => finish(130);
    const onSigterm = (): void => finish(130);
    process.on("SIGINT", onSigint);
    process.on("SIGTERM", onSigterm);
  });
}

/** Run the language server over stdio. */
async function runLsp(
  command: LspCommand,
  _write: (line: string) => void,
  _warn: (line: string) => void,
): Promise<number> {
  const { handleMessage, createState, encodeFrame, readFrames } = await import("../lsp/index.ts");
  const state = createState(rootOf(command));
  let shutdown = false;
  for await (const message of readFrames(process.stdin)) {
    for (const reply of await handleMessage(state, message)) {
      process.stdout.write(encodeFrame(reply));
    }
    if (message.method === "shutdown") shutdown = true;
    if (message.method === "exit") break;
  }
  return shutdown ? 0 : 1;
}

/** Run the agent server over stdio. */
async function runMcp(
  command: McpCommand,
  _write: (line: string) => void,
  _warn: (line: string) => void,
): Promise<number> {
  const { createSpinMcpServer } = await import("../mcp/index.ts");
  const { resolveMcpClient } = await import("../mcp/resolve.ts");
  const { StdioServerTransport } = await import("@modelcontextprotocol/server/stdio");
  const server = await createSpinMcpServer(() =>
    resolveMcpClient({
      ...(command.root === undefined ? {} : { root: command.root }),
      ...(command.url === undefined ? {} : { url: command.url }),
    }),
  );
  const transport = new StdioServerTransport();
  await server.connect(transport);
  await new Promise<void>((resolve) => {
    const done = () => resolve();
    transport.onclose = done;
    process.stdin.once("end", done);
  });
  return 0;
}

/** The shared-scale key contract: the keys the shipped set owes each other. */
async function runContract(
  command: BrandCommand,
  entries: Array<{ name: string; text?: string | null }>,
  names: readonly string[],
  write: (line: string) => void,
  warn: (line: string) => void,
): Promise<number> {
  const wanted = names.length > 0 ? names : entries.map((entry) => entry.name);
  const themes: Record<string, unknown> = {};
  for (const name of wanted) {
    const entry = entries.find((candidate) => candidate.name === name);
    const text = entry?.text ?? null;
    if (text === null) {
      warn(`no brand named "${name}" in this project.`);
      return 2;
    }
    try {
      themes[name] = JSON.parse(text);
    } catch {
      warn(`${name}: not a JSON document this run can compare.`);
      return 2;
    }
  }
  const report = analyzeContract({ themes });
  if (command.format === "json") {
    const base = contractJson(report);
    if (!command.migrate) {
      write(JSON.stringify(base, null, 2));
    } else {
      const migrate = contractInsertions({ report, themes }).map((insertion) => ({ ...insertion }));
      write(JSON.stringify({ ...base, migrate }, null, 2));
    }
  } else {
    for (const line of formatContractText(report)) write(line);
    if (command.migrate && !report.clean) {
      for (const line of formatContractMigrate(contractInsertions({ report, themes }))) write(line);
    }
  }
  return report.clean ? 0 : 1;
}

/** Warn about code files inside the themes directory. */
async function warnForeignFiles(root: string, warn: (line: string) => void): Promise<void> {
  try {
    const { PROJECT_DIR, foreignFiles, readConfiguration, resolveProjectDir } =
      await import("@spinjs/server/project");
    const { join } = await import("node:path");
    const config = await readConfiguration(root).catch(() => null);
    const value = config?.themesDir ?? PROJECT_DIR;
    const resolved = await resolveProjectDir(root, value, "themes").catch(() => null);
    if (resolved === null || resolved.file) return;
    for (const file of foreignFiles(resolved.path)) {
      warn(
        `${join(value, file)} is code inside the themes directory: themes hold DTCG JSON, styles.css, and icons/ — move it out.`,
      );
    }
  } catch {
    // No themes directory: nothing foreign in it.
  }
}

/** Read the brands: list or analyze one. */
async function runBrandRead(
  command: BrandCommand,
  write: (line: string) => void,
  warn: (line: string) => void,
): Promise<number> {
  const client = await clientFor(command);
  try {
    const listThemes = () => client.project.themes.list(rootArg(command));
    if (command.action === "list") {
      const listed = await listThemes();
      printValue(command.format, write, listed.map((entry) => entry.name));
      return 0;
    }
    await warnForeignFiles(rootOf(command), warn);
    if (command.migrate && !command.contract) {
      warn("--migrate lists the contract's missing keys: pass --contract with it.");
      return 2;
    }
    const listed = await listThemes();
    if (command.contract) {
      const names = [...(command.contractThemes ?? [])];
      if (names.length === 0) {
        warn("the contract compares a shipped set: name themes with --contract=a,b.");
        return 2;
      }
      return await runContract(command, listed, names, write, warn);
    }
    const entries =
      command.name === undefined
        ? listed
        : listed.filter((entry) => entry.name === command.name);
    if (command.name === undefined && entries.length === 0) {
      warn("no brands in this project.");
      return 2;
    }
    if (command.name !== undefined && entries.length === 0) {
      warn(`no brand named "${command.name}" in this project.`);
      return 2;
    }
    const results: Array<{
      name: string;
      error: string | null;
      issues: Array<{ path: string; message: string }>;
    }> = [];
    for (const entry of entries) {
      const read =
        entry.text !== undefined && entry.text !== null
          ? { text: entry.text as string }
          : await client.project.themes.read({ name: entry.name, ...rootArg(command) });
      if (read.text === null) {
        warn(`no brand named "${entry.name}" in this project.`);
        return 2;
      }
      const analysis = await client.theme.analyze({ text: read.text });
      results.push({
        name: entry.name,
        error: analysis.error,
        issues: [...analysis.issues],
      });
    }
    if (command.format === "json") {
      if (command.name === undefined) {
        write(
          JSON.stringify(
            {
              brands: results.map((result) => ({
                name: result.name,
                valid: result.error === null && result.issues.length === 0,
                error: result.error,
                issues: result.issues,
              })),
            },
            null,
            2,
          ),
        );
      } else {
        write(
          JSON.stringify(
            {
              name: results[0]?.name,
              valid: (results[0]?.error ?? null) === null && (results[0]?.issues.length ?? 1) === 0,
              error: results[0]?.error ?? null,
              issues: results[0]?.issues ?? [],
            },
            null,
            2,
          ),
        );
      }
    } else {
      for (const result of results) {
        if (result.error !== null) {
          write(`${result.name}: ${result.error}`);
          continue;
        }
        if (result.issues.length === 0) {
          write(`${result.name}: valid`);
          continue;
        }
        write(result.name);
        for (const issue of result.issues) {
          write(`  ${issue.path ? `${issue.path}: ` : ""}${issue.message}`);
        }
      }
    }
    return results.some((result) => result.error !== null || result.issues.length > 0) ? 1 : 0;
  } catch (error) {
    return warnError(warn, error);
  }
}

/** Read the components: list, contract, or copy an example. */
async function runComponent(
  command: ComponentCommand,
  write: (line: string) => void,
  warn: (line: string) => void,
): Promise<number> {
  const client = await clientFor(command);
  try {
    if (command.action === "list") {
      const listed = await client.components.list({});
      printValue(command.format, write, listed);
      return 0;
    }
    if (command.name === undefined) {
      warn(`component ${command.action} needs a component name.`);
      return 2;
    }
    if (command.action === "contract") {
      const resolved = await client.components.contract({ name: command.name });
      printValue(command.format, write, resolved);
      return 0;
    }
    const copied = await client.components.copy({
      name: command.name,
      ...(command.example === undefined ? {} : { example: command.example }),
      ...rootArg(command),
    });
    if (copied.error !== null) {
      warn(copied.error);
      return 2;
    }
    printValue(command.format, write, copied);
    return 0;
  } catch (error) {
    return warnError(warn, error);
  }
}

/** Manage CSS primitives. */
async function runPrimitive(
  command: PrimitiveCommand,
  write: (line: string) => void,
  warn: (line: string) => void,
): Promise<number> {
  // Subcommand handlers load heavy preset/server/api modules lazily so `spin --help` stays instant.
  const { PRIMITIVE_SOURCES } = await import("@spinjs/primitives/primitive-sources");
  const { listProjectPrimitives, readConfiguration } =
    await import("@spinjs/server/project");
  const root = rootOf(command);
  const client = await clientFor(command);
  const action = command.action;
  try {
    if (action === "list") {
      const config = await readConfiguration(root);
      const rows = await listProjectPrimitives(root, PRIMITIVE_SOURCES, config.themesDir);
      if (command.format === "json") {
        printValue(command.format, write, rows);
      } else {
        for (const row of rows) {
          const flags = [row.origin, row.active ? "active" : "inactive"].join(", ");
          write(`${row.name} (${flags})${row.file ? ` -> ${row.file}` : ""}`);
        }
      }
      return 0;
    }

    if (command.name === undefined) {
      warn(`primitive ${command.action} needs a primitive name.`);
      return 2;
    }

    const res = await client.components.copyPrimitive({
      name: command.name,
      ...rootArg(command),
    });
    if (res.error !== null) {
      warn(res.error);
      return 2;
    }
    if (command.format === "json") printValue(command.format, write, res);
    else write(`Copied ${command.name} to ${res.file}`);
    return 0;
  } catch (error) {
    return warnError(warn, error);
  }
}

/** Read or rename a brand. */
async function runBrand(
  command: BrandCommand,
  write: (line: string) => void,
  warn: (line: string) => void,
): Promise<number> {
  if (command.action === "rename") return await runBrandRename(command, write, warn);
  return await runBrandRead(command, write, warn);
}

/** Rename a brand: its directory, its seating, and the name inside. */
async function runBrandRename(
  command: BrandCommand,
  write: (line: string) => void,
  warn: (line: string) => void,
): Promise<number> {
  const client = await clientFor(command);
  try {
    const root = rootOf(command);
    const renamed = await client.project.brand.rename({
      root,
      brand: command.name as string,
      to: command.to as string,
    });
    if (renamed.error !== null) {
      warn(renamed.error);
      return 2;
    }
    printValue(command.format, write, { brand: command.to, renamedFrom: command.name });
    return 0;
  } catch (error) {
    return warnError(warn, error);
  }
}

/** Print a value as JSON or text, per format. */
function printValue(format: Format, write: (line: string) => void, value: unknown): void {
  write(format === "json" ? JSON.stringify(value, null, 2) : textOf(value));
}

/** A value as text: one line per string, JSON for the rest. */
function textOf(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && value.every((entry) => typeof entry === "string")) {
    return value.join("\n");
  }
  return JSON.stringify(value, null, 2);
}

/* ------------------------------------------------------------ invocation -- */

/** Whether this module is the one that was run. */
function invokedDirectly(): boolean {
  const meta = import.meta as { main?: boolean };
  if (meta.main === true) return true;
  const entry = process.argv[1];
  if (entry === undefined) return false;
  return sameFile(entry, fileURLToPath(import.meta.url));
}

/** Whether two paths are the same file. */
function sameFile(left: string, right: string): boolean {
  try {
    return realpathSync(left) === realpathSync(right);
  } catch {
    return resolve(left) === resolve(right);
  }
}

if (invokedDirectly()) {
  try {
    process.exit(await run(process.argv.slice(2)));
  } catch (error) {
    console.error(errorMessage(error));
    process.exit(2);
  }
}
