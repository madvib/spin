/**
 * Theme Files: author the design contract directly in code.
 */
import { For, type JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { ui } from "@spinjs/spinnaret/runtime";
import { customizationGuide } from "./customization-guide.ts";

export default function ThemesCustomization(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Theme Files"
        lede="Edit the same values Studio saves, directly in your project."
      />
      <For each={customizationGuide}>
        {(section) => (
          <Section id={section.id} title={section.title}>
            <Markdown text={section.text} />
          </Section>
        )}
      </For>
    </main>
  );
}
