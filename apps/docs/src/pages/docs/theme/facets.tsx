import { createSignal, For, Show, type JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";
import { paletteGuide } from "./palette-guide.ts";

const festivals = [
  { name: "Autumn Festival", palette: "terracotta", label: "Terracotta" },
  { name: "Spring Festival", palette: "botanical", label: "Botanical" },
] as const;

function TicketPreview(): JSX.Element {
  const [festival, setFestival] = createSignal<typeof festivals[number]>(festivals[0]);
  return (
    <div class={ui({ display: "grid", gap: tokens.spacing[3], marginBlock: tokens.spacing[4] })}>
      <div
        role="group"
        aria-label="Ticket palette"
        class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] })}
      >
        <For each={festivals}>
          {(item) => (
            <button
              type="button"
              aria-pressed={festival() === item}
              class={festival() === item ? button({ tone: "primary", size: "sm" }) : button({ tone: "secondary", size: "sm" })}
              onClick={() => setFestival(item)}
            >
              {item.label}
            </button>
          )}
        </For>
      </div>
      <article
        aria-label="Festival ticket"
        data-palette={festival().palette}
        class={ui({
          display: "grid",
          gap: tokens.spacing[2],
          padding: tokens.spacing[5],
          borderRadius: tokens.radius.lg,
          backgroundColor: tokens.color.primary,
          color: tokens.color.on_primary,
        })}
      >
        <h3 class={ui({ textStyle: "title", color: tokens.color.on_primary })}>{festival().name}</h3>
        <p class={ui({ textStyle: "body" })}>Friday at 8:00 pm · Row C · Seat 12</p>
      </article>
    </div>
  );
}

export default function ThemesFacets(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Alternate Palettes"
        lede="Give a section its own colors without changing its typography, spacing or layout."
      />
      <For each={paletteGuide}>
        {(section) => (
          <Section id={section.id} title={section.title}>
            <Markdown text={section.text} />
            <Show when={section.id === "model"}>
              <TicketPreview />
            </Show>
          </Section>
        )}
      </For>
    </main>
  );
}
