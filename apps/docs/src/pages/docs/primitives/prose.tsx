/**
 * Prose: document typography, inline modifiers, and list behavior.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { Code, PageHeader, Section, Specimen } from "../../../ui/index.ts";

const SAMPLE = "The quick brown fox jumps over the lazy dog";
const DISPLAY_SNIPPET = `<div class="type-display">The quick brown fox jumps over the lazy dog</div>`;
const HEADING_SNIPPET = `<div class="type-heading">The quick brown fox jumps over the lazy dog</div>`;
const BODY_SNIPPET = `<div class="type-body">The quick brown fox jumps over the lazy dog</div>`;
const CODE_SNIPPET = `<div class="type-body">Traffic shifted away from <span class="type-code">us-east-1</span> within 40 seconds.</div>`;
const FONT_MAP_SNIPPET = `{
  "element": {
    "h1": {
      "type": { "$type": "typography", "$value": "{font.style.title}" }
    }
  }
}`;
const INLINE_SNIPPET = `<div class="type-body">
  Read the <a href="/docs/primitives/prose">typography guide</a> before the
  release window, and pin the <strong>canary error budget</strong> first.
</div>`;

export default function StylingProse(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Prose"
        lede="Document typography that reads like one system."
      />

      <Section id="elements" title="Semantic elements already carry the hierarchy">
        <p class="max-w-prose">
          Headings, paragraphs, blockquotes, lists, and code arrive with a named
          type style from the theme. Write the document element you mean; do not
          rebuild its typography with a stack of size, weight, and leading
          utilities.
        </p>
        <p class="max-w-prose">
          The theme builds those named styles from font families, sizes, weights,
          tracking, and leading. Markup spends the finished role, not the
          individual scale steps.
        </p>
      </Section>

      <Section id="styles" title="Named styles apply the whole tuple">
        <p class="max-w-prose">
          One <code>type-&lt;name&gt;</code> class applies family, size, weight,
          tracking, and leading together. Use a named style when a custom element
          needs the same hierarchy as a document element.
        </p>
        <div class="my-3 flex flex-col gap-4">
          <Specimen
            title="type-display — the loudest statement"
            description="from font.style.display"
            code={DISPLAY_SNIPPET}
            preview={<div class="type-display">{SAMPLE}</div>}
          />
          <Specimen
            title="type-heading — a subsection head"
            description="from font.style.heading"
            code={HEADING_SNIPPET}
            preview={<div class="type-heading">{SAMPLE}</div>}
          />
          <Specimen
            title="type-body — the reading style"
            description="from font.style.body"
            code={BODY_SNIPPET}
            preview={<div class="type-body">{SAMPLE}</div>}
          />
          <Specimen
            title="type-code — machine text beside prose"
            description="from font.style.code"
            code={CODE_SNIPPET}
            preview={
              <div class="type-body">
                Traffic shifted away from <span class="type-code">us-east-1</span>{" "}
                within 40 seconds.
              </div>
            }
          />
        </div>
        <p class="max-w-prose text-muted">
          The complete style list lives in{" "}
          <A href="/docs/theme/reference#styles">Token Reference</A>.
        </p>
      </Section>

      <Section id="inline" title="Inline modifiers inherit their surroundings">
        <p class="max-w-prose">
          An element's <code>.type</code> alias chooses its default style. Re-point
          the alias when a semantic element should use another role.
        </p>
        <Code
          code={FONT_MAP_SNIPPET}
          lang="json"
          title="Re-pointing an element's type"
        />
        <p class="max-w-prose">
          <code>&lt;a&gt;</code> and <code>&lt;strong&gt;</code> modify the text
          they wrap without resetting the surrounding hierarchy. A link changes
          color and underline; strong changes weight. Size, family, tracking, and
          leading stay inherited.
        </p>
        <Code
          code={INLINE_SNIPPET}
          lang="html"
          title="Inline modifiers keep the surrounding style"
        />
      </Section>

      <Section id="lists" title="Document lists and UI lists are different jobs">
        <p class="max-w-prose">
          Bare <code>&lt;ul&gt;</code> and <code>&lt;ol&gt;</code> carry document
          markers and prose spacing. When a list becomes navigation, tabs,
          breadcrumbs, or a card grid, add <code>flex</code>,{" "}
          <code>inline-flex</code>, <code>grid</code>, <code>inline-grid</code>, or{" "}
          <code>row-list</code>. Spin clears the document-only marker, indentation,
          and sibling margin so the items align as UI.
        </p>
      </Section>

      <p class="max-w-prose text-muted">
        Change the hierarchy in <A href="/docs/theme/fonts">Typography</A>. Compose
        page layout with <A href="/docs/utilities/layout">Layout</A>.
      </p>
    </main>
  );
}
