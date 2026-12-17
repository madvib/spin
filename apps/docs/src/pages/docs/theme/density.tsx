import { createSignal, For, Show, type JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button, card } from "minimal-ui/primitives";
import { densityGuide } from "./density-guide.ts";

const SHOWTIMES = [
  { time: "6:00 pm", sales: "42 sold · 18 left" },
  { time: "8:30 pm", sales: "76 sold · 4 left" },
  { time: "10:15 pm", sales: "22 sold · 58 left" },
] as const;

function DensityPreview(): JSX.Element {
  const [compact, setCompact] = createSignal(false);
  return (
    <div class={ui({ display: "grid", gap: tokens.spacing[3], marginBlock: tokens.spacing[4] })}>
      <div
        role="group"
        aria-label="Density preview controls"
        class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] })}
      >
        <button
          type="button"
          aria-pressed={!compact()}
          class={
            !compact()
              ? button({ tone: "primary", size: "sm" })
              : button({ tone: "secondary", size: "sm" })
          }
          onClick={() => setCompact(false)}
        >
          Default
        </button>
        <button
          type="button"
          aria-pressed={compact()}
          class={
            compact()
              ? button({ tone: "primary", size: "sm" })
              : button({ tone: "secondary", size: "sm" })
          }
          onClick={() => setCompact(true)}
        >
          Compact
        </button>
      </div>
      <article
        aria-label="Box office run sheet preview"
        data-spacing={compact() ? "compact" : undefined}
        class={card().root}
      >
        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            justifyContent: "between",
            gap: tokens.spacing[3],
          })}
        >
          <h3 class={ui({ textStyle: "subtitle" })}>Box office run sheet</h3>
          <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
            3 shows
          </span>
        </div>
        <div
          role="list"
          class={ui({
            display: "grid",
            gap: tokens.spacing[2],
          })}
        >
          <For each={SHOWTIMES}>
            {(show) => (
              <div
                role="listitem"
                class={ui({
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "baseline",
                  justifyContent: "between",
                  gap: tokens.spacing[2],
                })}
              >
                <span class={ui({ textStyle: "label" })}>{show.time}</span>
                <span
                  class={ui({
                    textStyle: "body-sm",
                    color: tokens.color.text_muted,
                  })}
                >
                  {show.sales}
                </span>
              </div>
            )}
          </For>
        </div>
        <div class={ui({ display: "flex" })}>
          <button type="button" class={button({ tone: "primary", size: "sm" })}>
            Open till
          </button>
        </div>
      </article>
    </div>
  );
}

export default function ThemesDensity(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Density"
        lede="Change how tightly a section spaces its content without changing color, type or shape."
      />
      <For each={densityGuide}>
        {(section) => (
          <Section id={section.id} title={section.title}>
            <Markdown text={section.text} />
            <Show when={section.id === "model"}>
              <DensityPreview />
            </Show>
          </Section>
        )}
      </For>
    </main>
  );
}
