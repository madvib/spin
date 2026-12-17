/**
 * CLI Reference: commands, flags, plugin options, and published subpaths.
 */
import { For, type JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { PropList, type PropEntry } from "@docs/ui/prop-list.tsx";
import { GETTING_STARTED_SNIPPETS } from "../getting-started/getting-started.snippets.ts";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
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
  type CliDescription,
  type CliEntry,
  type InlinePart,
} from "./cli-data.ts";

const PROSE_CLASS = ui({ maxWidth: tokens.prose.measure });

function InlineParts(props: { readonly parts: readonly InlinePart[] }): JSX.Element {
  return (
    <For each={props.parts}>
      {(part) =>
        typeof part === "string"
          ? part
          : "code" in part
            ? <code>{part.code}</code>
            : <A href={part.href}>{part.label}</A>}
    </For>
  );
}

function partsOf(description: CliDescription): readonly InlinePart[] {
  return typeof description === "string" ? [description] : description;
}

function propEntries(entries: readonly CliEntry[]): readonly PropEntry[] {
  return entries.map((entry) => ({
    name: entry.name,
    ...(entry.badge === undefined ? {} : { badge: entry.badge }),
    ...(entry.defaultValue === undefined ? {} : { defaultValue: entry.defaultValue }),
    description: <InlineParts parts={partsOf(entry.description)} />,
    ...(entry.detail === undefined ? {} : { detail: entry.detail }),
  }));
}

export default function ToolingCli(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="CLI Reference"
        lede="Commands, init flags, bundler plugin options, and published package subpaths."
      />
      <Section id="commands" title="Commands and flags">
        <p class={PROSE_CLASS}>
          <InlineParts parts={CLI_INTRO} />
        </p>
        <p class={PROSE_CLASS}>
          <InlineParts parts={CLI_EXIT_CODES} />
        </p>
        <PropList items={propEntries(COMMANDS)} />
        <h3 id="init-options" class={ui({ textStyle: "heading" })}>spin init options</h3>
        <p class={PROSE_CLASS}>{INIT_INTRO}</p>
        <PropList items={propEntries(INIT_OPTIONS)} />
      </Section>
      <Section id="plugin" title="Bundler plugin options">
        <p class={PROSE_CLASS}>
          <InlineParts parts={PLUGIN_INTRO} />
        </p>
        <PropList items={propEntries(PLUGIN_OPTIONS)} />
        <Code code={GETTING_STARTED_SNIPPETS.viteOptions} lang="ts" title="Disabling Studio in Vite" />
      </Section>
      <Section id="subpaths" title="Published package subpaths">
        <h3 class={ui({ textStyle: "heading" })}>@spinjs/dev</h3>
        <PropList items={propEntries(DEV_SUBPATHS)} />
        <h3 class={ui({ textStyle: "heading" })}>@spinjs/spin</h3>
        <PropList items={propEntries(RUNTIME_SUBPATHS)} />
      </Section>
    </main>
  );
}
