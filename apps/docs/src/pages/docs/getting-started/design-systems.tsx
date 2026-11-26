/**
 * Design systems: the contract Spin creates before it creates UI.
 */
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Markdown } from "../../../markdown/markdown.tsx";
import { Code, PageHeader, Section } from "../../../ui/index.ts";
import designSystemsMd from "../../../content/design-systems.md?raw";

const FLOW = `Design language
  ↓
Brand
  ↓
Resolved theme
  ↓
Utilities + primitives + components`;

export default function DesignSystems(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Design systems"
        lede="The contract Spin creates before it creates UI."
      />
      <Markdown text={designSystemsMd} />
      <Section id="surfaces" title="One contract, three surfaces">
        <Code code={FLOW} lang="bash" title="The Spin design-system path" />
        <p class="max-w-prose">
          <A href="/studio">Studio</A> is the visual surface for humans.{" "}
          <A href="/docs/theme/overview">Themes &amp; Tokens</A> explains the
          underlying contract. <A href="/docs/utilities/overview">Utilities</A>,{" "}
          <A href="/docs/primitives/overview">primitives</A>, and{" "}
          <A href="/docs/components/overview">components</A> are the surfaces that
          spend it in product code.
        </p>
      </Section>
    </main>
  );
}
