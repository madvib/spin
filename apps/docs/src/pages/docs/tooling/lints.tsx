/** Build checks, lint configuration, and examples. */
import type { JSX } from "solid-js";
import { For } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import lintsMd from "../../../content/lints.md?raw";
import { PAIRS } from "./lints.specimens.ts";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

function Pair(props: { rule: string; bad: string; good: string; note: string }): JSX.Element {
  return (
    <div
      class={ui({
        marginTop: tokens.spacing[4],
        borderRadius: tokens.radius.lg,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        backgroundColor: tokens.color.surface_raised,
        padding: tokens.spacing[4],
      })}
    >
      <code class={ui({ textStyle: "code" })}>{props.rule}</code>
      <p class={ui({ color: tokens.color.text_muted })}>{props.note}</p>
      <div class={ui({ display: "grid", gap: tokens.spacing[3], gridTemplateColumns: { md: 2 } })}>
        <Code code={props.bad} lang="html" title="Flagged" />
        <Code code={props.good} lang="html" title="Remedy" />
      </div>
    </div>
  );
}

export default function Lints(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Build checks & lints"
        lede="Know which mistakes stop a build and which rules your team can set for code review."
      />
      <Markdown text={lintsMd} />

      <Section id="specimens" title="Replace hardcoded styles with tokens">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          These template examples use <code>ui</code> from <code>@spinjs/spin</code> and{" "}
          <code>tokens</code> from your design system’s <code>/tokens</code> export.
        </p>
        <For each={PAIRS}>
          {(pair) => <Pair rule={pair.rule} bad={pair.bad} good={pair.good} note={pair.note} />}
        </For>
      </Section>
    </main>
  );
}
