import { createSignal, For, Show, type JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { Specimen } from "@docs/ui/specimen.tsx";
import { PlaygroundEmbed } from "@docs/ui/playground-embed.tsx";
import { rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";
import { stylingGuide } from "./styling-guide.ts";

const panel = ui({
  padding: tokens.spacing[4],
  borderRadius: tokens.radius.md,
  backgroundColor: tokens.color.surface_raised,
});

function addressGrid(compact: boolean): string {
  return ui({
    display: "grid",
    gridTemplateColumns: { base: 1, md: 2 },
    gap: compact ? tokens.spacing[2] : tokens.spacing[6],
  });
}

export default function StylingUtilities(): JSX.Element {
  const [compact, setCompact] = createSignal(false);
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Styling with ui()"
        lede="Use theme values to style an element and arrange a page."
      />
      <For each={stylingGuide}>
        {(step) => (
          <Section id={step.id} title={step.title}>
            <Markdown text={step.text} />
            <Show when={step.example}>
              {(example) => (
                <Specimen
                  title={example().title}
                  code={example().code}
                  lang="ts"
                  mode="both"
                  controls={step.id === "contract" && (
                    <button
                      type="button"
                      aria-pressed={compact()}
                      class={compact() ? button({ tone: "primary" }) : button({ tone: "secondary" })}
                      onClick={() => setCompact((value) => !value)}
                    >
                      Compact spacing
                    </button>
                  )}
                  preview={step.id === "contract" ? (
                    <div role="group" aria-label="Addresses" class={addressGrid(compact())}>
                      <div class={panel}>Delivery address</div>
                      <div class={panel}>Billing address</div>
                    </div>
                  ) : (
                    <div class={ui({
                      width: rem(13),
                      maxWidth: "full",
                      padding: tokens.spacing[3],
                      backgroundColor: tokens.color.surface_raised,
                    })}>
                      Address preview
                    </div>
                  )}
                />
              )}
            </Show>
            <Show when={step.id === "live-preview"}>
              <PlaygroundEmbed />
            </Show>
          </Section>
        )}
      </For>
    </main>
  );
}
