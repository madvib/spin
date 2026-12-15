import { For, type JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { ui } from "@spinjs/spinnaret/runtime";
import { adoption } from "./adoption.ts";

export default function Paths(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader title="Adopting Spin" lede="Try Spin on one route without rewriting the rest of your app, or upgrade an existing project to 0.4." />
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
