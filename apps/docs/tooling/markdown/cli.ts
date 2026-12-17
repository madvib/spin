import {
  CLI_EXIT_CODES,
  CLI_INTRO,
  COMMANDS,
  DEV_SUBPATHS,
  INIT_INTRO,
  INIT_OPTIONS,
  PLUGIN_INTRO,
  PLUGIN_OPTIONS,
  RUNTIME_SUBPATHS,
  inlineMarkdown,
  type CliEntry,
} from "../../src/pages/docs/tooling/cli-data.ts";

function bullet(entry: CliEntry): string {
  const badge = entry.badge === undefined ? "" : ` (${entry.badge})`;
  const defaultValue = entry.defaultValue === undefined ? "" : ` Default: ${entry.defaultValue}.`;
  return `- **\`${entry.name}\`**${badge}: ${inlineMarkdown(entry.description)}${defaultValue}`;
}

export function buildCliMarkdown(): string {
  const commands = COMMANDS.map((entry) =>
    [
      `### ${entry.name}`,
      "",
      inlineMarkdown(entry.description),
      ...(entry.detail === undefined ? [] : ["", entry.detail]),
    ].join("\n")
  ).join("\n\n");

  return [
    inlineMarkdown(CLI_INTRO),
    "",
    inlineMarkdown(CLI_EXIT_CODES),
    "",
    "## Commands and flags",
    "",
    commands,
    "",
    "### spin init options",
    "",
    INIT_INTRO,
    "",
    INIT_OPTIONS.map(bullet).join("\n"),
    "",
    "## Bundler plugin options",
    "",
    inlineMarkdown(PLUGIN_INTRO),
    "",
    PLUGIN_OPTIONS.map(bullet).join("\n"),
    "",
    "## Published package subpaths",
    "",
    "### @spinjs/dev",
    "",
    DEV_SUBPATHS.map(bullet).join("\n"),
    "",
    "### @spinjs/spin",
    "",
    RUNTIME_SUBPATHS.map(bullet).join("\n"),
    "",
  ].join("\n");
}
