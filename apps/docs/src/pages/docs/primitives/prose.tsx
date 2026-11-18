/**
 * Typography: the scales the theme builds from, the named styles applied
 * with `type-<name>`, and `.type` style assignment — with `a` and
 * `strong` as inline adjustments to inherited text.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import {
  Code,
  PageHeader,
  Section,
  Specimen,
} from "../../../ui/index.ts";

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
        lede="Readable headings, paragraphs, lists, blockquotes, and code blocks for articles and docs."
      />

      <Section id="scales" title="Scales are the building blocks">
        <p class="max-w-prose">
          Your theme&apos;s <code>font.size</code>,{" "}
          <code>font.family</code>, <code>font.weight</code>,{" "}
          <code>font.tracking</code>, and <code>font.leading</code> scales
          are building blocks, not utilities. A theme combines steps from
          these scales into named styles under <code>font.style.*</code>;
          your markup never names a scale step directly. Setting a size or
          weight by hand skips the theme&apos;s style, so the build fails and
          tells you which style to use. Move a scale step in{" "}
          <code>spin/&lt;brand&gt;/tokens.json</code> (or the{" "}
          <A href="/studio">Studio</A> Fonts section) and every style built on
          it moves with it.
        </p>
      </Section>

      <Section id="styles" title="Named styles, applied all at once">
        <p class="max-w-prose">
          Each entry under <code>font.style.*</code> sets the family, size,
          weight, tracking, and leading in one{" "}
          <code>$type: &quot;typography&quot;</code> token. One{" "}
          <code>type-&lt;name&gt;</code> class applies that whole set at once.
          Use any declared style on any element (for example,{" "}
          <code>&lt;span class=&quot;type-caption&quot;&gt;</code> inside a
          paragraph). Four representative styles render live below from your
          active theme; the full style table is in the{" "}
          <A href="/docs/theme/reference#styles">Reference</A>.
        </p>
        <div class="my-2 flex flex-col gap-4">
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
                Traffic shifted away from{" "}
                <span class="type-code">us-east-1</span> within 40 seconds.
              </div>
            }
          />
        </div>
      </Section>

      <Section id="map" title="Elements get a style from .type; links and strong adjust it">
        <p class="max-w-prose">
          Every element gets a style from its <code>.type</code> token:{" "}
          <code>element.h1.type</code> reads <code>display</code>,{" "}
          <code>element.p.type</code> reads <code>body</code>,{" "}
          <code>element.blockquote.type</code> reads <code>quote</code>, and so
          on. To use a different style, point the alias at another one —{" "}
          <code>&quot;{`{font.style.title}`}&quot;</code> on{" "}
          <code>element.h1.type</code> moves first-level headings to the title
          style without changing the display style:
        </p>
        <Code
          code={FONT_MAP_SNIPPET}
          lang="json"
          title="Re-pointing an element's type in spin/<brand>/tokens.json"
        />
        <p class="max-w-prose">
          Elements carry a style, but <code>&lt;a&gt;</code> and{" "}
          <code>&lt;strong&gt;</code> only adjust the text they wrap. A link
          inherits the surrounding family, size, weight, tracking, and
          leading, and changes only its color and underline: the{" "}
          <code>link</code> color, an underline of{" "}
          <code>link.underline</code> thickness at{" "}
          <code>link.offset</code> distance, with transition and hover/focus
          states. <code>&lt;strong&gt;</code> changes only weight (
          <code>font.weight.bold</code>), so bolding inside a caption or a
          heading keeps the size, family, and leading around it:
        </p>
        <Code
          code={INLINE_SNIPPET}
          lang="html"
          title="Inline modifiers inherit their surroundings"
        />
      </Section>

      <Section id="lists" title="Document lists vs. UI lists">
        <p class="max-w-prose">
          Bare <code>&lt;ul&gt;</code> and <code>&lt;ol&gt;</code> tags carry
          document list markers, inline indentation, and{" "}
          <code>li + li</code> block spacing so prose lists read naturally. When
          a list is used for UI — a navigation bar, tab strip, breadcrumb
          trail, or card grid — adding <code>flex</code>,{" "}
          <code>inline-flex</code>, <code>grid</code>, <code>inline-grid</code>,
          or <code>row-list</code> clears <code>list-style-type</code>, inline
          padding, and the <code>li + li</code> top margin so every item lines
          up on the same row.
        </p>
      </Section>
    </main>
  );
}
