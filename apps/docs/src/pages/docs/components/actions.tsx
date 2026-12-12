/**
 * Actions: reusable DOM behavior with an element-scoped lifecycle.
 */
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Markdown } from "../../../markdown/markdown.tsx";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import actionsMd from "../../../content/actions.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";

const LIFECYCLE = `mount → action(node, param)
param changes → update(nextParam)
unmount → destroy()`;

export default function ComponentActions(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader title="Actions" lede="Reusable DOM behavior with an element-scoped lifecycle." />
      <Markdown text={actionsMd} />
      <Section id="lifecycle" title="One lifecycle, no reattachment">
        <Code code={LIFECYCLE} lang="bash" title="Action lifecycle" />
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Parameters can change without recreating listeners, timers, or observers. That is the
          difference between an action and an effect that happens to touch the DOM.
        </p>
      </Section>
      <Section id="boundary" title="An action is not a component">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          If behavior coordinates multiple elements, owns meaningful interaction states, or exposes
          props and events, it is a component. If it performs one DOM job on one node and reports
          outward through callbacks, it is an action.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          For component-level interaction, see{" "}
          <A href="/docs/components/overview">Interactive components</A>. For the host-side command
          and state API, see <A href="/docs/components/controllers">Controllers</A>.
        </p>
      </Section>
    </main>
  );
}
