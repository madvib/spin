/**
 * Design systems: the styling setup Spin generates before you write screens.
 */
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Markdown } from "../../../markdown/markdown.tsx";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import designSystemsMd from "../../../content/design-systems.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

const FLOW = `Design language
  ↓
Brand
  ↓
Resolved theme
  ↓
Utilities + primitives + components`;

export default function DesignSystems(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Design systems"
        lede="The styling setup Spin generates before you write screens."
      />
      <Markdown text={designSystemsMd} />
      <Section id="surfaces" title="One setup, three places to use it">
        <Code code={FLOW} lang="bash" title="The Spin design-system path" />
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          <A href="/studio">Studio</A> is where you edit the brand visually.{" "}
          <A href="/docs/theme/overview">Themes &amp; Tokens</A> explains the token files behind it.{" "}
          <A href="/docs/utilities/overview">Utilities</A>,{" "}
          <A href="/docs/primitives/overview">primitives</A>, and{" "}
          <A href="/docs/components/overview">components</A> are what you write in product code.
        </p>
      </Section>
    </main>
  );
}
