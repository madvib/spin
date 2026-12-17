import { For, type JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { customPrimitivesGuide } from "./custom-primitives-guide.ts";

export default function PrimitivesCustomCss(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Custom primitives"
        lede="Give every button a new option or create a reusable recipe for another element."
      />
      <For each={customPrimitivesGuide}>
        {(section) => (
          <Section id={section.id} title={section.title}>
            <Markdown text={section.text} />
          </Section>
        )}
      </For>
    </main>
  );
}
