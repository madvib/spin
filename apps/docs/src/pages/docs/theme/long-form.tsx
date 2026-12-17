import { For, Show, type JSX } from "solid-js";
import { prose } from "minimal-ui/primitives";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { longFormGuide } from "./long-form-guide.ts";

const PREVIEW_FRAME = ui({
  marginBlock: tokens.spacing[4],
  padding: tokens.spacing[4],
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
});
const PREVIEW_SHEET = ui({
  padding: tokens.spacing[4],
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
});
const LIST_GRID = ui({
  display: "grid",
  gridTemplateColumns: { sm: 2 },
  gap: tokens.spacing[4],
  alignItems: "start",
});
const LIST_COLUMN = ui({
  display: "grid",
  gap: tokens.spacing[2],
  alignContent: "start",
});
const LIST_CAPTION = ui({
  textStyle: "overline",
  color: tokens.color.text_muted,
});
const NAV_LIST = ui({
  display: "flex",
  flexWrap: "wrap",
  gap: tokens.spacing[4],
  listStyleType: "none",
  margin: 0,
  padding: 0,
});
const NAV_LINK = ui({
  color: tokens.color.link,
  textDecorationLine: "underline",
  textDecorationThickness: tokens.link.underline,
  textUnderlineOffset: tokens.link.offset,
  textStyle: "body",
});

function DocumentPreview(): JSX.Element {
  return (
    <div role="group" aria-label="Long-form document preview" class={PREVIEW_FRAME}>
      <div class={PREVIEW_SHEET}>
        <prose class={prose()}>
          <h2>Give the text room to breathe</h2>
          <p>
            Long-form reading needs a stable measure. A line that runs too wide tires the eye; a
            column that breaks too often makes sentences feel choppy. Inline elements such as{" "}
            <a href="/docs/theme/long-form">a link</a>, <strong>strong emphasis</strong>, and{" "}
            <code>theme tokens</code> keep the paragraph’s size and rhythm.
          </p>
          <blockquote>
            A page is a conversation between what is written and the reader’s pace.
            <footer>Editorial note</footer>
          </blockquote>
          <h3>Lists and code</h3>
          <ul>
            <li>Markers return inside a document column.</li>
            <li>Spacing follows the theme’s scale.</li>
          </ul>
          <pre>
            <code>const measure = "65ch";</code>
          </pre>
        </prose>
      </div>
    </div>
  );
}

function ListPreview(): JSX.Element {
  return (
    <div
      role="group"
      aria-label="Lists inside and outside prose"
      class={PREVIEW_FRAME}
    >
      <div class={LIST_GRID}>
        <div class={LIST_COLUMN}>
          <span class={LIST_CAPTION}>Inside prose</span>
          <prose class={prose()}>
            <ul>
              <li>Field notes</li>
              <li>Interview transcript</li>
            </ul>
          </prose>
        </div>
        <div class={LIST_COLUMN}>
          <span class={LIST_CAPTION}>Navigation outside prose</span>
          <ul class={NAV_LIST}>
            <li>
              <span class={NAV_LINK}>Overview</span>
            </li>
            <li>
              <span class={NAV_LINK}>Guides</span>
            </li>
            <li>
              <span class={NAV_LINK}>Reference</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function ThemeLongForm(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Long-form content"
        lede="Style articles and documentation with semantic HTML, the prose column, and theme type styles."
      />
      <For each={longFormGuide}>
        {(section) => (
          <Section id={section.id} title={section.title}>
            <Markdown text={section.text} />
            <Show when={section.id === "document"}>
              <DocumentPreview />
            </Show>
            <Show when={section.id === "lists"}>
              <ListPreview />
            </Show>
          </Section>
        )}
      </For>
    </main>
  );
}
