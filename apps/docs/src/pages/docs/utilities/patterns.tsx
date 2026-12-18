import { For, Show, type JSX } from "solid-js";
import { Box, Grid, Row, Stack } from "@spinjs/spin";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { badge, button } from "minimal-ui/primitives";
import { patternGuide } from "./pattern-guide.ts";

const PREVIEW_FRAME = ui({
  display: "grid",
  gap: tokens.spacing[4],
  marginBlock: tokens.spacing[4],
  padding: tokens.spacing[4],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
});
const PREVIEW_PANEL = cx(
  Stack({ gap: tokens.spacing[4] }),
  ui({
    padding: tokens.spacing[4],
    borderRadius: tokens.radius.lg,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface,
  }),
);
const PREVIEW_HEADER = Row({
  align: "center",
  justify: "between",
  gap: tokens.spacing[3],
  wrap: "wrap",
});
const PREVIEW_BLOCKS = Grid({
  columns: { base: 1, sm: 2, lg: 3 },
  gap: tokens.spacing[3],
});
const PREVIEW_BLOCK = cx(
  Box({ padding: tokens.spacing[3] }),
  ui({
    borderRadius: tokens.radius.md,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface_raised,
    color: tokens.color.text_muted,
    textStyle: "body-sm",
  }),
);
const PREVIEW_ACTIONS = Row({
  align: "center",
  gap: tokens.spacing[2],
  wrap: "wrap",
});
const PREVIEW_LABEL = ui({
  textStyle: "body-emphasized",
  color: tokens.color.text,
});

const BLOCKS = ["First block", "Second block", "Third block"] as const;

function LayoutPreview(): JSX.Element {
  return (
    <div role="group" aria-label="Pattern layout preview" class={PREVIEW_FRAME}>
      <div class={PREVIEW_PANEL}>
        <div class={PREVIEW_HEADER}>
          <strong class={PREVIEW_LABEL}>Panel header</strong>
          <badge class={badge({ tone: "success" })}>Ready</badge>
        </div>
        <div class={PREVIEW_BLOCKS}>
          <For each={BLOCKS}>{(label) => <div class={PREVIEW_BLOCK}>{label}</div>}</For>
        </div>
        <div class={PREVIEW_ACTIONS}>
          <button type="button" class={button({ tone: "primary" })}>
            Primary action
          </button>
          <button type="button" class={button({})}>Secondary action</button>
        </div>
      </div>
    </div>
  );
}

export default function StylingPatterns(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Patterns"
        lede="Compose repeated layouts from Stack, Row, Grid and Box with theme-scale props."
      />
      <For each={patternGuide}>
        {(section) => (
          <Section id={section.id} title={section.title}>
            <Markdown text={section.text} />
            <Show when={section.id === "model"}>
              <LayoutPreview />
            </Show>
          </Section>
        )}
      </For>
    </main>
  );
}
