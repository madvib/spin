import { For, type JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { ui } from "@spinjs/spinnaret/runtime";
import { adoption } from "./adoption.ts";

export default function Paths(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Adopting Spin"
        lede="Add Spin to the app you have: keep your framework, routing, and build, then choose how much UI moves to your design system."
      />
      <For each={adoption}>
        {(step) => (
          <Section id={step.id} title={step.title}>
            <Markdown text={step.text} />
          </Section>
        )}
      </For>
    </main>
  );
}
