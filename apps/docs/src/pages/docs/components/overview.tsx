/**
 * Interactive components: the shared copy, register, render, and styling model.
 */
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Markdown } from "../../../markdown/markdown.tsx";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { AUTHORING_SNIPPETS } from "./authoring.snippets.ts";
import componentsMd from "../../../content/components.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

export default function AuthoringComponents(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Interactive components"
        lede="Add a working picker, then change the way it looks without rewriting its keyboard controls."
        playgroundExample="components-select"
      />
      <Markdown text={componentsMd} />

      <Section id="copy" title="Start with one component">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Try the select in a new project. If you already copied it in the quickstart, edit
          your existing file rather than copying it again.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code
            code={AUTHORING_SNIPPETS.copySelect}
            lang="bash"
            title="Copy an example into your project"
          />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Browse every component, prop, event, command, and recipe in the{" "}
          <A href="/components">component catalog</A>.
        </p>
      </Section>
    </main>
  );
}
