import { hr, kbd, prose } from "@spinjs/primitives";
import { mul, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import type { ClassDoc } from "./example.ts";
/**
 * Prose examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * Two surfaces, and they are two different owners.
 *
 * The TYPOGRAPHY is spin's own for the whole application: a heading, a
 * paragraph, a list, a link, a code run, a bold run, a small label and a
 * caption each get their type and their spacing from the theme, wherever they
 * are written. Those examples are bare — no wrapper — because a page's
 * paragraphs are not waiting for a document column to look like typography.
 *
 * The DOCUMENT treatment is `<prose>>`'s: the quotation's inset, the figure
 * and its caption, the media's box, the code block's chrome, the highlight,
 * the inserted and deleted runs. Those are a long-form column's furniture,
 * and the examples that show them are wrapped in the column they belong to.
 *
 * Every class used here resolves against the preset's own catalog; the
 * self-resolution test fails the suite if an example demonstrates what the
 * package cannot do.
 */

export interface ProseExample {
  /** What this example is showing. Rendered as the row's label. */
  readonly name: string;
  /** The markup, exactly as a consumer would write it. */
  readonly html: string;
  /**
   * The authored snippet shown in the Code tab: the typed calls as a
   * consumer writes them, before compilation. `html` is the built output
   * the Preview renders; `source` is what a reader copies.
   */
  readonly source?: string;
}

export const PROSE_CLASSES: readonly ClassDoc[] = [
  {
    name: "prose({})",
    kind: "Base",
    description: "Long-form reading container: a 65ch measure with flush edges and document furniture.",
  },
  {
    name: ".prose > :first-child",
    kind: "Element",
    description: "Drops the leading block margin so the first block sits flush with the container.",
  },
  {
    name: ".prose > :last-child",
    kind: "Element",
    description: "Drops the trailing block margin so the last block sits flush with the container.",
  },
];

export const TYPOGRAPHY_CLASSES: readonly ClassDoc[] = [
  { name: "<a>", kind: "Element", description: "Link: themed ink and underline on hover." },
  { name: "<abbr>", kind: "Element", description: "Abbreviation: dotted underline signaling an expansion." },
  { name: "<b>", kind: "Element", description: "Bold run: heavier weight without semantic emphasis." },
  { name: "<blockquote>", kind: "Element", description: "Quotation: inset with a leading rule." },
  { name: "<code>", kind: "Element", description: "Inline code: monospace face at the code size." },
  { name: "<dd>", kind: "Element", description: "Description detail: indented under its term." },
  { name: "<del>", kind: "Element", description: "Deleted run: struck-through." },
  { name: "<dl>", kind: "Element", description: "Description list: term/detail pairs." },
  { name: "<dt>", kind: "Element", description: "Description term: bolded label." },
  { name: "<figcaption>", kind: "Element", description: "Figure caption: small muted line." },
  { name: "<figure>", kind: "Element", description: "Figure: spaced block with caption." },
  { name: "<h1>", kind: "Element", description: "Heading level 1: largest scale step." },
  { name: "<h2>", kind: "Element", description: "Heading level 2." },
  { name: "<h3>", kind: "Element", description: "Heading level 3." },
  { name: "<h4>", kind: "Element", description: "Heading level 4." },
  { name: "<h5>", kind: "Element", description: "Heading level 5." },
  { name: "<h6>", kind: "Element", description: "Heading level 6: smallest scale step." },
  { name: "<ins>", kind: "Element", description: "Inserted run: underlined." },
  { name: "<li>", kind: "Element", description: "List item: spaced row with marker." },
  { name: "<mark>", kind: "Element", description: "Highlighted run." },
  { name: "<ol>", kind: "Element", description: "Ordered list: numbered markers." },
  { name: "<p>", kind: "Element", description: "Paragraph: spaced block of body copy." },
  { name: "<pre>", kind: "Element", description: "Preformatted block: code chrome." },
  { name: "<samp>", kind: "Element", description: "Sample output: monospace." },
  { name: "<small>", kind: "Element", description: "Small text: smaller size, muted." },
  { name: "<strong>", kind: "Element", description: "Strong emphasis: heavier weight." },
  { name: "<sub>", kind: "Element", description: "Subscript: smaller, lowered." },
  { name: "<sup>", kind: "Element", description: "Superscript: smaller, raised." },
  { name: "<ul>", kind: "Element", description: "Unordered list: bulleted markers." },
];

export const proseFixtureNote =
  "The document column: a `<prose>` states nothing about type — it adds the furniture of a long-form read: the quotation's inset, the media's box, the code block's chrome, the marks.";

export const typographyFixtureNote =
  "The theme's typography, everywhere: h1 through h6 are one ladder of sizes and weights, and a paragraph, a list, a quotation and a code block read the same in a page as in a document.";

export const TYPOGRAPHY_EXAMPLES: readonly ProseExample[] = [
  {
    name: "Heading scale",
    html: `<h1 class="${ui({ textStyle: "display" })}">Release 4.12.0</h1>
        <h2 class="${ui({ textStyle: "title" })}">Rollout status</h2>
        <h3 class="${ui({ textStyle: "heading" })}">Health checks</h3>
        <h4 class="${ui({ textStyle: "label" })}">eu-west-1</h4>
        <h5 class="${ui({ textStyle: "overline" })}">09:14 UTC</h5>
        <h6 class="${ui({ textStyle: "overline" })}">12 of 12 passed</h6>`,
    source: `<h1 class={ui({ textStyle: "display" })}>Release 4.12.0</h1>
        <h2 class={ui({ textStyle: "title" })}>Rollout status</h2>
        <h3 class={ui({ textStyle: "heading" })}>Health checks</h3>
        <h4 class={ui({ textStyle: "label" })}>eu-west-1</h4>
        <h5 class={ui({ textStyle: "overline" })}>09:14 UTC</h5>
        <h6 class={ui({ textStyle: "overline" })}>12 of 12 passed</h6>`,
  },
  {
    name: "Body copy",
    html: `<h2 class="${ui({ textStyle: "title" })}">Rolling back</h2>
        <p class="${ui({ textStyle: "body" })}">A rollback sends every instance back to the previous release and keeps the failed one in the history. It takes under two minutes.</p>
        <ul class="${ui({ textStyle: "body", marginBlockStart: 0, marginBlockEnd: tokens.spacing[4], listStyleType: "disc", paddingInlineStart: mul(tokens.spacing[4], 1.5) })}"><li>Every instance returns to the previous release</li><li>The failed one stays in the history</li></ul>`,
    source: `<h2 class={ui({ textStyle: "title" })}>Rolling back</h2>
        <p class={ui({ textStyle: "body" })}>A rollback sends every instance back to the previous release and keeps the failed one in the history. It takes under two minutes.</p>
        <ul class={ui({ textStyle: "body", marginBlockStart: 0, marginBlockEnd: tokens.spacing[4], listStyleType: "disc", paddingInlineStart: mul(tokens.spacing[4], 1.5) })}><li>Every instance returns to the previous release</li><li>The failed one stays in the history</li></ul>`,
  },
  {
    name: "Inline text",
    html:
      `<p class="${ui({ textStyle: "body" })}">A <a href="#" class="${ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}">runbook</a>, <strong>deployed</strong>, <em>paused</em>, and <code class="${ui({ textStyle: "code" })}">rollback</code>. <small class="${ui({ textStyle: "caption" })}">Updated 09:14 UTC.</small></p>
        <p class="${ui({ textStyle: "body" })}"><kbd class="${kbd({})}">Ctrl</kbd> + <kbd class="${kbd({})}">Enter</kbd> to deploy.</p>`,
    source:
      `<p class={ui({ textStyle: "body" })}>A <a href="#" class={ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}>runbook</a>, <strong>deployed</strong>, <em>paused</em>, and <code class={ui({ textStyle: "code" })}>rollback</code>. <small class={ui({ textStyle: "caption" })}>Updated 09:14 UTC.</small></p>
        <p class={ui({ textStyle: "body" })}><kbd class={kbd({})}>Ctrl</kbd> + <kbd class={kbd({})}>Enter</kbd> to deploy.</p>`,
  },
  {
    name: "A quotation in a page",
    html:
      `<blockquote class="${ui({ textStyle: "quote" })}">The canary looked clean for ten minutes, which is exactly how long the last failure took.</blockquote>`,
    source:
      `<blockquote class={ui({ textStyle: "quote" })}>The canary looked clean for ten minutes, which is exactly how long the last failure took.</blockquote>`,
  },
  {
    name: "A code block in a page",
    html: `<pre><code class="${ui({ textStyle: "code" })}">deploy status --service checkout-api</code></pre>`,
    source: `<pre><code class={ui({ textStyle: "code" })}>deploy status --service checkout-api</code></pre>`,
  },
  {
    name: "A figure in a page",
    html: `<figure>
            <pre><code class="${ui({ textStyle: "code" })}">eu-west-1   p95: 42ms\nus-east-2   p95: 58ms</code></pre>
            <figcaption>p95 latency by region, last 24 hours</figcaption>
          </figure>`,
    source: `<figure>
            <pre><code class={ui({ textStyle: "code" })}>eu-west-1   p95: 42ms\nus-east-2   p95: 58ms</code></pre>
            <figcaption>p95 latency by region, last 24 hours</figcaption>
          </figure>`,
  },
];

export const PROSE_DOC_EXAMPLES: readonly ProseExample[] = [
  {
    name: "A constrained measure",
    html: `<prose class="${prose({})}">
          <h2 class="${ui({ textStyle: "title" })}">Rolling back</h2>
          <p class="${ui({ textStyle: "body" })}">A rollback sends every instance back to the previous release and keeps the failed one in the history. It takes under two minutes.</p>
        </prose>`,
    source: `<prose class={prose({})}>
          <h2 class={ui({ textStyle: "title" })}>Rolling back</h2>
          <p class={ui({ textStyle: "body" })}>A rollback sends every instance back to the previous release and keeps the failed one in the history. It takes under two minutes.</p>
        </prose>`,
  },
  {
    name: "The furniture of a document",
    html: `<prose class="${prose({})}">
          <blockquote class="${ui({ textStyle: "quote" })}">The canary looked clean for ten minutes, which is exactly how long the last failure took.<footer>Tomas Berg, release manager</footer></blockquote>
          <figure>
            <pre><code class="${ui({ textStyle: "code" })}">eu-west-1   p95: 42ms\nus-east-2   p95: 58ms</code></pre>
            <figcaption>p95 latency by region, last 24 hours</figcaption>
          </figure>
          <pre><code class="${ui({ textStyle: "code" })}">deploy status --service checkout-api</code></pre>
        </prose>`,
    source: `<prose class={prose({})}>
          <blockquote class={ui({ textStyle: "quote" })}>The canary looked clean for ten minutes, which is exactly how long the last failure took.<footer>Tomas Berg, release manager</footer></blockquote>
          <figure>
            <pre><code class={ui({ textStyle: "code" })}>eu-west-1   p95: 42ms\nus-east-2   p95: 58ms</code></pre>
            <figcaption>p95 latency by region, last 24 hours</figcaption>
          </figure>
          <pre><code class={ui({ textStyle: "code" })}>deploy status --service checkout-api</code></pre>
        </prose>`,
  },
  {
    name: "The marks of a document",
    html: `<prose class="${prose({})}">
          <p class="${ui({ textStyle: "body" })}"><mark>Canary</mark>, <ins>eu-west-1</ins>, and <del>us-east-2</del>.</p>
        </prose>`,
    source: `<prose class={prose({})}>
          <p class={ui({ textStyle: "body" })}><mark>Canary</mark>, <ins>eu-west-1</ins>, and <del>us-east-2</del>.</p>
        </prose>`,
  },
  {
    name: "Paragraphs in a flex row",
    html: `<div class="${ui({ display: "flex", gap: tokens.spacing[2] })}">
          <p class="${ui({ textStyle: "body" })}">Every instance returns to the previous release.</p>
          <p class="${ui({ textStyle: "body" })}">The failed one stays in the history.</p>
        </div>`,
    source: `<div class={ui({ display: "flex", gap: tokens.spacing[2] })}>
          <p class={ui({ textStyle: "body" })}>Every instance returns to the previous release.</p>
          <p class={ui({ textStyle: "body" })}>The failed one stays in the history.</p>
        </div>`,
  },
  {
    name: "Paragraphs in a grid",
    html: `<div class="${ui({ display: "grid", gap: tokens.spacing[2] })}">
          <p class="${ui({ textStyle: "body" })}">Every instance returns to the previous release.</p>
          <p class="${ui({ textStyle: "body" })}">The failed one stays in the history.</p>
        </div>`,
    source: `<div class={ui({ display: "grid", gap: tokens.spacing[2] })}>
          <p class={ui({ textStyle: "body" })}>Every instance returns to the previous release.</p>
          <p class={ui({ textStyle: "body" })}>The failed one stays in the history.</p>
        </div>`,
  },
];

/**
 * The bare-document rhythm pair (Stage DEF): the same unclassed article
 * rendered against the old double-sided rhythm and the fixed single-sided
 * one. Read the two side by side — the after document keeps one rhythm unit
 * between every block, the before one doubles it above every heading and at
 * every rule.
 */
export const BARE_DOCUMENT_BEFORE_HTML = `<article>
  <h1 class="${ui({ textStyle: "display" })}">Rolling back a release</h1>
  <p class="${ui({ textStyle: "body" })}">A rollback sends every instance back to the previous release. It takes under two minutes.</p>
  <h2 class="${ui({ textStyle: "title" })}">What changes</h2>
  <p class="${ui({ textStyle: "body" })}">Every instance returns to the previous release. The failed one stays in the history.</p>
  <hr class="${hr({})}">
  <dl><dt class="${ui({ textStyle: "body-emphasized" })}">Rollback</dt><dd>Return to the previous release.</dd><dd>Keep the failed one in the history.</dd></dl>
  <p class="${ui({ textStyle: "body" })}">The definitions above stacked flush before the fix: no block margin at all.</p>
</article>`;

export const BARE_DOCUMENT_AFTER_HTML = `<article>
  <h1 class="${ui({ textStyle: "display" })}">Rolling back a release</h1>
  <p class="${ui({ textStyle: "body" })}">A rollback sends every instance back to the previous release. It takes under two minutes.</p>
  <h2 class="${ui({ textStyle: "title" })}">What changes</h2>
  <p class="${ui({ textStyle: "body" })}">Every instance returns to the previous release. The failed one stays in the history.</p>
  <hr class="${hr({})}">
  <dl><dt class="${ui({ textStyle: "body-emphasized" })}">Rollback</dt><dd>Return to the previous release.</dd><dd>Keep the failed one in the history.</dd></dl>
  <p class="${ui({ textStyle: "body" })}">The definitions above breathe a step apart now: the same reach as <code class="${ui({ textStyle: "code" })}">li + li</code>.</p>
</article>`;

export const PROSE_EXAMPLES: readonly ProseExample[] = [
  ...TYPOGRAPHY_EXAMPLES,
  ...PROSE_DOC_EXAMPLES,
];
