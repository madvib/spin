import { For, Show, type JSX } from "solid-js";
import { mode } from "@spinjs/kit";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { typographyGuide } from "./typography-guide.ts";

const samples = [
  { name: "label", style: ui({ textStyle: "label" }) },
  { name: "label-regular", style: ui({ textStyle: "label-regular" }) },
  { name: "body-sm", style: ui({ textStyle: "body-sm" }) },
];

function TypeComparison(): JSX.Element {
  return (
    <figure
      data-theme="minimal"
      data-mode={mode()}
      class={ui({
        display: "grid",
        gap: tokens.spacing[4],
        marginBlock: tokens.spacing[4],
        padding: tokens.spacing[4],
        borderRadius: tokens.radius.lg,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        backgroundColor: tokens.color.surface,
        color: tokens.color.text,
      })}
    >
      <figcaption class={ui({ textStyle: "body-emphasized" })}>Minimal</figcaption>
      <For each={samples}>
        {(sample) => (
          <div
            class={ui({
              display: "grid",
              gridTemplateColumns: { sm: 2 },
              alignItems: "baseline",
              gap: tokens.spacing[2],
            })}
          >
            <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>{sample.name}</span>
            <span class={sample.style}>Collect your tickets at the box office from 6:30 pm on the day of the show.</span>
          </div>
        )}
      </For>
    </figure>
  );
}

export default function ThemesFonts(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Typography"
        lede="Choose a type style, change the font behind it and check what the browser renders."
      />
      <For each={typographyGuide}>
        {(section) => (
          <Section id={section.id} title={section.title}>
            <Markdown text={section.text} />
            <Show when={section.id === "compare"}>
              <TypeComparison />
            </Show>
          </Section>
        )}
      </For>
    </main>
  );
}
