/** Build checks, lint configuration, and examples. */
import type { JSX } from "solid-js";
import { For } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { Code, PageHeader, Section } from "../../../ui/index.ts";
import lintsMd from "../../../content/lints.md?raw";
import { PAIRS } from "./lints.specimens.ts";

function Pair(props: {
  rule: string;
  bad: string;
  good: string;
  note: string;
}): JSX.Element {
  return (
    <div class="mt-4 rounded-lg border bg-surface-raised p-4">
      <code>{props.rule}</code>
      <p class="text-muted">{props.note}</p>
      <div class="grid gap-3 md:grid-cols-2">
        <Code code={props.bad} lang="html" title="Flagged" />
        <Code code={props.good} lang="html" title="Remedy" />
      </div>
    </div>
  );
}

export default function Lints(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Build gate & lints"
        lede="Catch invalid classes in the build and find other issues with lints."
      />
      <Markdown text={lintsMd} />

      <Section id="specimens" title="Flagged and fixed, side by side">
        <p class="max-w-prose">
          Each pair below shows a lint finding alongside its remedy:
        </p>
        <For each={PAIRS}>
          {(pair) => (
            <Pair
              rule={pair.rule}
              bad={pair.bad}
              good={pair.good}
              note={pair.note}
            />
          )}
        </For>
      </Section>
    </main>
  );
}
