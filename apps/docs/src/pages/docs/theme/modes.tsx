import { createSignal, For, Show, type JSX } from "solid-js";
import { mode } from "@spinjs/kit";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";
import { modeGuide } from "./mode-guide.ts";

const previewModes = ["Page", "Light", "Dark"] as const;

function ModePreview(): JSX.Element {
  const [choice, setChoice] = createSignal<typeof previewModes[number]>("Page");
  const override = () => choice() === "Page" ? undefined : choice().toLowerCase();
  return (
    <div class={ui({ display: "grid", gap: tokens.spacing[3], marginBlock: tokens.spacing[4] })}>
      <div
        role="group"
        aria-label="Booking preview mode"
        class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[2] })}
      >
        <For each={previewModes}>
          {(name) => (
            <button
              type="button"
              aria-pressed={choice() === name}
              class={choice() === name ? button({ tone: "primary", size: "sm" }) : button({ tone: "secondary", size: "sm" })}
              onClick={() => setChoice(name)}
            >
              {name}
            </button>
          )}
        </For>
      </div>
      <figure
        aria-label="Booking preview"
        data-mode={override()}
        class={ui({
          display: "grid",
          gap: tokens.spacing[2],
          padding: tokens.spacing[4],
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          borderRadius: tokens.radius.lg,
          backgroundColor: tokens.color.surface,
          color: tokens.color.text,
        })}
      >
        <figcaption class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
          {override() ? `data-mode="${override()}"` : `Inherits ${mode()} from the page`}
        </figcaption>
        <span class={ui({ textStyle: "heading" })}>Friday at 8:00 pm</span>
        <span class={ui({ textStyle: "body" })}>2 tickets · Row C · Seats 12 and 13</span>
      </figure>
    </div>
  );
}

export default function ThemesModes(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Light & Dark Modes"
        lede="Set the appearance of a page or a single preview, and restore the reader’s choice before the page appears."
      />
      <For each={modeGuide}>
        {(section) => (
          <Section id={section.id} title={section.title}>
            <Markdown text={section.text} />
            <Show when={section.id === "model"}>
              <ModePreview />
            </Show>
          </Section>
        )}
      </For>
    </main>
  );
}
