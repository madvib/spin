/**
 * Long-form content: document typography, the <prose> element, and list behavior.
 */
import { A } from "@solidjs/router";
import { prose } from "minimal-ui/primitives";
import type { JSX } from "solid-js";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { Specimen } from "@docs/ui/specimen.tsx";
import { LONGFORM_SNIPPETS } from "./long-form.snippets.ts";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

const DISPLAY_SAMPLE = "Rolling back a release";
const HEADING_SAMPLE = "What to check before you start";
const BODY_SAMPLE =
  "A rollback sends every instance back to the previous release and keeps the failed one in the history, so a bad deploy never becomes a missing deploy.";
const DISPLAY_SNIPPET = `<div class={ui({ textStyle: "display" })}>Rolling back a release</div>`;
const HEADING_SNIPPET = `<div class={ui({ textStyle: "heading" })}>What to check before you start</div>`;
const BODY_SNIPPET = `<div class={ui({ textStyle: "body" })}>A rollback sends every instance back to the previous release and keeps the failed one in the history, so a bad deploy never becomes a missing deploy.</div>`;
const CODE_SNIPPET = `<div class={ui({ textStyle: "body" })}>Traffic shifted away from <span class={ui({ textStyle: "code" })}>us-east-1</span> within 40 seconds.</div>`;
const FONT_MAP_SNIPPET = `{
  "element": {
    "h1": {
      "type": { "$type": "typography", "$value": "{font.style.title}" }
    }
  }
}`;
const INLINE_SNIPPET = `<div class={ui({ textStyle: "body" })}>
  Read the <a href="/docs/theme/long-form" class={ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}>typography guide</a> before the
  release window, and pin the <strong>canary error budget</strong> first.
</div>`;

function TypeRow(props: {
  readonly title: string;
  readonly description: string;
  readonly code: string;
  readonly previewClass: string;
  readonly children: JSX.Element;
}): JSX.Element {
  return (
    <Specimen
      title={props.title}
      description={props.description}
      code={props.code}
      preview={<div class={props.previewClass}>{props.children}</div>}
    />
  );
}

export default function ThemeLongForm(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Long-form content"
        lede="Style articles and documentation with readable spacing and themed typography."
      />

      <Section id="document" title="Write an article">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Wrap long-form content in <code class={ui({ textStyle: "code" })}>&lt;prose&gt;</code> to give it a readable width and space
          between blocks. Headings and paragraphs receive their type styles from the theme; the
          wrapper also styles document features such as quotations, figures, and code blocks.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3], maxWidth: tokens.prose.measure })}>
          <Specimen
            title="An article with a quotation"
            code={LONGFORM_SNIPPETS.document}
            preview={
              <prose class={prose({})}>
                <h2 class={ui({ textStyle: "title" })}>Rolling back</h2>
                <p class={ui({ textStyle: "body" })}>
                  A rollback sends every instance back to the previous release and keeps the failed
                  one in the history.
                </p>
                <blockquote class={ui({ textStyle: "quote" })}>
                  The canary looked clean for ten minutes.<footer>Release manager</footer>
                </blockquote>
              </prose>
            }
          />
        </div>
      </Section>

      <Section id="elements" title="Use semantic HTML">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Headings, paragraphs, blockquotes, lists, and code receive their type styles from the
          theme. Choose the element that describes the content instead of rebuilding its typography
          with size and weight utilities.
        </p>
      </Section>

      <Section id="styles" title="Apply a named type style">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          One <code class={ui({ textStyle: "code" })}>type-&lt;name&gt;</code> class applies family, size, weight, tracking, and
          leading together. Use a named style when a custom element needs the same hierarchy as a
          document element.
        </p>
        <div
          class={ui({
            marginBlock: tokens.spacing[3],
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[4],
          })}
        >
          <TypeRow
            title="type-display — the loudest statement"
            description="from font.style.display"
            code={DISPLAY_SNIPPET}
            previewClass={ui({ textStyle: "display", maxWidth: tokens.prose.measure, textAlign: "start" })}
          >
            {DISPLAY_SAMPLE}
          </TypeRow>
          <TypeRow
            title="type-heading — a subsection head"
            description="from font.style.heading"
            code={HEADING_SNIPPET}
            previewClass={ui({ textStyle: "heading", maxWidth: tokens.prose.measure, textAlign: "start" })}
          >
            {HEADING_SAMPLE}
          </TypeRow>
          <TypeRow
            title="type-body — the reading style"
            description="from font.style.body"
            code={BODY_SNIPPET}
            previewClass={ui({ textStyle: "body", maxWidth: tokens.prose.measure, textAlign: "start" })}
          >
            {BODY_SAMPLE}
          </TypeRow>
          <Specimen
            title="type-code — machine text beside prose"
            description="from font.style.code"
            code={CODE_SNIPPET}
            preview={
              <div class={ui({ textStyle: "body" })}>
                Traffic shifted away from <span class={ui({ textStyle: "code" })}>us-east-1</span>{" "}
                within 40 seconds.
              </div>
            }
          />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          The complete style list lives in{" "}
          <A href="/docs/theme/reference#styles">Token Reference</A>.
        </p>
      </Section>

      <Section id="inline" title="Links and bold keep the surrounding style">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          An element's <code class={ui({ textStyle: "code" })}>.type</code> alias chooses its default style. Re-point the alias when a
          semantic element should use another role.
        </p>
        <Code code={FONT_MAP_SNIPPET} lang="json" title="Re-pointing an element's type" />
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          <code class={ui({ textStyle: "code" })}>&lt;a&gt;</code> and <code class={ui({ textStyle: "code" })}>&lt;strong&gt;</code> modify the text they wrap without
          resetting the surrounding hierarchy. A link changes color and underline; strong changes
          weight. Size, family, tracking, and leading stay inherited.
        </p>
        <Code
          code={INLINE_SNIPPET}
          lang="html"
          title="Inline modifiers keep the surrounding style"
        />
      </Section>

      <Section id="lists" title="Plain lists for documents, utilities for UI lists">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Bare <code class={ui({ textStyle: "code" })}>&lt;ul&gt;</code> and <code class={ui({ textStyle: "code" })}>&lt;ol&gt;</code> carry document markers and prose
          spacing. When a list becomes navigation, tabs, breadcrumbs, or a card grid, add{" "}
          <code class={ui({ textStyle: "code" })}>flex</code>, <code class={ui({ textStyle: "code" })}>inline-flex</code>, <code class={ui({ textStyle: "code" })}>grid</code>, <code class={ui({ textStyle: "code" })}>inline-grid</code>,
          or <code class={ui({ textStyle: "code" })}>row-list</code>. Spin clears the document-only marker, indentation, and sibling
          margin so the items align as UI.
        </p>
      </Section>

      <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
        Change the hierarchy in <A href="/docs/theme/fonts">Typography</A>. Compose page layout with{" "}
        <A href="/docs/utilities/layout">Layout</A>.
      </p>
    </main>
  );
}
