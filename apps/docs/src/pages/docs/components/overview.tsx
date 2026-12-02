/**
 * Interactive components: the shared copy, register, render, and styling model.
 */
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Markdown } from "../../../markdown/markdown.tsx";
import { Code, PageHeader, Section } from "../../../ui/index.ts";
import { AUTHORING_SNIPPETS } from "./authoring.snippets.ts";
import componentsMd from "../../../content/components.md?raw";

export default function AuthoringComponents(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Interactive components"
        lede="Portable behavior, styled by your theme."
        playgroundExample="components-select"
      />
      <Markdown text={componentsMd} />

      <Section id="copy" title="Start with one component">
        <p class="max-w-prose">
          The catalog owns the per-component contracts and examples. This guide
          owns the workflow you use with any of them.
        </p>
        <div class="my-3">
          <Code
            code={AUTHORING_SNIPPETS.copySelect}
            lang="bash"
            title="Copy an example into your project"
          />
        </div>
        <p class="max-w-prose">
          Browse every component, prop, event, command, and recipe in the{" "}
          <A href="/components">component catalog</A>.
        </p>
      </Section>
    </main>
  );
}
