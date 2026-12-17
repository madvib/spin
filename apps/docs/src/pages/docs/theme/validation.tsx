import { For, type JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { validationGuide } from "./validation-guide.ts";

export default function ThemesValidation(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Theme Validation"
        lede="Find broken theme decisions with the same checks in Studio, the CLI and your tests."
      />
      <For each={validationGuide}>
        {(section) => (
          <Section id={section.id} title={section.title}>
            <Markdown text={section.text} />
          </Section>
        )}
      </For>
    </main>
  );
}
