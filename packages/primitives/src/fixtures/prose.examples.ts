import { hr, kbd, prose } from "@spinjs/primitives";
import { ch, mul, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import type { ClassDoc, FixtureExample } from "./example.ts";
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
 * Every class used here resolves against the shipped catalog; the
 * self-resolution test fails the suite if an example demonstrates what the
 * package cannot do.
 *
 * Reading examples carry real running text on one start-aligned axis at a
 * readable measure (`65ch`): a gallery stage may center the column itself,
 * but the text inside it never drifts to the middle of the stage.
 */

export type ProseExample = FixtureExample;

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
  { name: "<h1>", kind: "Element", description: "Heading level 1: the display style, largest scale step." },
  { name: "<h2>", kind: "Element", description: "Heading level 2: the title style." },
  { name: "<h3>", kind: "Element", description: "Heading level 3: the heading style." },
  { name: "<h4>", kind: "Element", description: "Heading level 4: the subtitle style, one step below h3." },
  { name: "<h5>", kind: "Element", description: "Heading level 5: the label style, a small semibold step." },
  { name: "<h6>", kind: "Element", description: "Heading level 6: the overline style, uppercase and tracked wide." },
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
  "The theme's typography, everywhere: h1 through h6 step down one named style at a time — display, title, heading, subtitle, label, overline — and a paragraph, a list, a quotation and a code block read the same in a page as in a document.";

/**
 * The heading ladder, read down one start-aligned axis. Each row labels the
 * level and the named style it spends, beside a heading written for that
 * level, so the six steps can be compared like-for-like instead of guessed
 * from six unrelated lines. h5 and h6 are label-sized on purpose: they head
 * small things, and the semibold label step (h5) must not be mistaken for
 * the uppercase overline step (h6) beneath it.
 */
export const TYPOGRAPHY_EXAMPLES: readonly ProseExample[] = [
  {
    name: "Heading scale",
    html: `<div class="${ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3], maxWidth: ch(65), textAlign: "start" })}">
        <div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: tokens.spacing[4] })}"><span class="${ui({ textStyle: "caption", color: tokens.color.text_muted, minWidth: ch(14), textAlign: "start" })}">h1 · display</span><h1 class="${ui({ textStyle: "display", color: tokens.color.text })}">Rolling back a release</h1></div>
        <div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: tokens.spacing[4] })}"><span class="${ui({ textStyle: "caption", color: tokens.color.text_muted, minWidth: ch(14), textAlign: "start" })}">h2 · title</span><h2 class="${ui({ textStyle: "title", color: tokens.color.text })}">What to check before you start</h2></div>
        <div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: tokens.spacing[4] })}"><span class="${ui({ textStyle: "caption", color: tokens.color.text_muted, minWidth: ch(14), textAlign: "start" })}">h3 · heading</span><h3 class="${ui({ textStyle: "heading", color: tokens.color.text })}">Health checks in eu-west-1</h3></div>
        <div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: tokens.spacing[4] })}"><span class="${ui({ textStyle: "caption", color: tokens.color.text_muted, minWidth: ch(14), textAlign: "start" })}">h4 · subtitle</span><h4 class="${ui({ textStyle: "subtitle", color: tokens.color.text })}">Regional status</h4></div>
        <div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: tokens.spacing[4] })}"><span class="${ui({ textStyle: "caption", color: tokens.color.text_muted, minWidth: ch(14), textAlign: "start" })}">h5 · label</span><h5 class="${ui({ textStyle: "label", color: tokens.color.text })}">Eu-west-1</h5></div>
        <div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: tokens.spacing[4] })}"><span class="${ui({ textStyle: "caption", color: tokens.color.text_muted, minWidth: ch(14), textAlign: "start" })}">h6 · overline</span><h6 class="${ui({ textStyle: "overline", textTransform: "uppercase", color: tokens.color.text })}">Updated 09:14 UTC</h6></div>
      </div>`,
    source: `<div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3], maxWidth: ch(65), textAlign: "start" })}>
        <div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: tokens.spacing[4] })}><span class={ui({ textStyle: "caption", color: tokens.color.text_muted, minWidth: ch(14), textAlign: "start" })}>h1 · display</span><h1 class={ui({ textStyle: "display", color: tokens.color.text })}>Rolling back a release</h1></div>
        <div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: tokens.spacing[4] })}><span class={ui({ textStyle: "caption", color: tokens.color.text_muted, minWidth: ch(14), textAlign: "start" })}>h2 · title</span><h2 class={ui({ textStyle: "title", color: tokens.color.text })}>What to check before you start</h2></div>
        <div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: tokens.spacing[4] })}><span class={ui({ textStyle: "caption", color: tokens.color.text_muted, minWidth: ch(14), textAlign: "start" })}>h3 · heading</span><h3 class={ui({ textStyle: "heading", color: tokens.color.text })}>Health checks in eu-west-1</h3></div>
        <div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: tokens.spacing[4] })}><span class={ui({ textStyle: "caption", color: tokens.color.text_muted, minWidth: ch(14), textAlign: "start" })}>h4 · subtitle</span><h4 class={ui({ textStyle: "subtitle", color: tokens.color.text })}>Regional status</h4></div>
        <div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: tokens.spacing[4] })}><span class={ui({ textStyle: "caption", color: tokens.color.text_muted, minWidth: ch(14), textAlign: "start" })}>h5 · label</span><h5 class={ui({ textStyle: "label", color: tokens.color.text })}>Eu-west-1</h5></div>
        <div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: tokens.spacing[4] })}><span class={ui({ textStyle: "caption", color: tokens.color.text_muted, minWidth: ch(14), textAlign: "start" })}>h6 · overline</span><h6 class={ui({ textStyle: "overline", textTransform: "uppercase", color: tokens.color.text })}>Updated 09:14 UTC</h6></div>
      </div>`,
  },
  {
    name: "Body copy",
    html: `<h2 class="${ui({ textStyle: "title", color: tokens.color.text, maxWidth: ch(65), textAlign: "start" })}">Rolling back</h2>
        <p class="${ui({ textStyle: "body", maxWidth: ch(65), textAlign: "start" })}">A rollback sends every instance back to the previous release and keeps the failed one in the history, so a bad deploy never becomes a missing deploy. It takes under two minutes, and traffic moves only after each instance passes its health check.</p>
        <ul class="${ui({ textStyle: "body", width: "full", maxWidth: ch(65), textAlign: "start", marginBlockStart: 0, marginBlockEnd: tokens.spacing[4], listStyleType: "disc", paddingInlineStart: mul(tokens.spacing[4], 1.5) })}"><li>Every instance returns to the previous release</li><li>The failed one stays in the history for inspection</li><li>Traffic shifts back only after the health checks pass</li></ul>
        <p class="${ui({ textStyle: "body", maxWidth: ch(65), textAlign: "start" })}">If a rollback stalls, stop it and page the release manager before retrying: a second rollback over a half-moved fleet is how a small incident becomes an outage.</p>`,
    source: `<h2 class={ui({ textStyle: "title", maxWidth: ch(65), textAlign: "start" })}>Rolling back</h2>
        <p class={ui({ textStyle: "body", maxWidth: ch(65), textAlign: "start" })}>A rollback sends every instance back to the previous release and keeps the failed one in the history, so a bad deploy never becomes a missing deploy. It takes under two minutes, and traffic moves only after each instance passes its health check.</p>
        <ul class={ui({ textStyle: "body", width: "full", maxWidth: ch(65), textAlign: "start", marginBlockStart: 0, marginBlockEnd: tokens.spacing[4], listStyleType: "disc", paddingInlineStart: mul(tokens.spacing[4], 1.5) })}><li>Every instance returns to the previous release</li><li>The failed one stays in the history for inspection</li><li>Traffic shifts back only after the health checks pass</li></ul>
        <p class={ui({ textStyle: "body", maxWidth: ch(65), textAlign: "start" })}>If a rollback stalls, stop it and page the release manager before retrying: a second rollback over a half-moved fleet is how a small incident becomes an outage.</p>`,
  },
  {
    name: "Inline text",
    html:
      `<p class="${ui({ textStyle: "body", maxWidth: ch(65), textAlign: "start" })}">The <a href="#" class="${ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}">runbook</a> says a <strong>deployed</strong> rollback is <em>paused</em> at the canary, never cancelled outright, and the <code class="${ui({ textStyle: "code" })}">rollback</code> command prints each step as it lands. <small class="${ui({ textStyle: "caption" })}">Updated 09:14 UTC.</small></p>
        <p class="${ui({ textStyle: "body", maxWidth: ch(65), textAlign: "start" })}">From the keyboard, hold <kbd class="${kbd({})}">Ctrl</kbd> + <kbd class="${kbd({})}">Enter</kbd> to deploy now, or press <kbd class="${kbd({})}">Esc</kbd> to leave the palette and return to the page you were reading.</p>`,
    source:
      `<p class={ui({ textStyle: "body", maxWidth: ch(65), textAlign: "start" })}>The <a href="#" class={ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}>runbook</a> says a <strong>deployed</strong> rollback is <em>paused</em> at the canary, never cancelled outright, and the <code class={ui({ textStyle: "code" })}>rollback</code> command prints each step as it lands. <small class={ui({ textStyle: "caption" })}>Updated 09:14 UTC.</small></p>
        <p class={ui({ textStyle: "body", maxWidth: ch(65), textAlign: "start" })}>From the keyboard, hold <kbd class={kbd({})}>Ctrl</kbd> + <kbd class={kbd({})}>Enter</kbd> to deploy now, or press <kbd class={kbd({})}>Esc</kbd> to leave the palette and return to the page you were reading.</p>`,
  },
  {
    name: "A quotation in a page",
    html:
      `<blockquote class="${ui({ textStyle: "quote", width: "full", maxWidth: ch(65), textAlign: "start" })}">The canary looked clean for ten minutes, which is exactly how long the last failure took to show up in the graphs. Give it twenty before you call it healthy.<footer class="${ui({ textStyle: "caption", color: tokens.color.text_muted })}">Tomas Berg, release manager</footer></blockquote>`,
    source:
      `<blockquote class={ui({ textStyle: "quote", width: "full", maxWidth: ch(65), textAlign: "start" })}>The canary looked clean for ten minutes, which is exactly how long the last failure took to show up in the graphs. Give it twenty before you call it healthy.<footer class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>Tomas Berg, release manager</footer></blockquote>`,
  },
  {
    name: "A code block in a page",
    html: `<pre class="${ui({ textStyle: "code", width: "full", maxWidth: ch(65), textAlign: "start", marginBlock: tokens.spacing[4] })}"><code>deploy status --service checkout-api\n  eu-west-1   canary    healthy\n  us-east-2   waiting   \n0 errors, 2 regions pending</code></pre>`,
    source: `<pre class={ui({ textStyle: "code", width: "full", maxWidth: ch(65), textAlign: "start", marginBlock: tokens.spacing[4] })}><code>deploy status --service checkout-api\n  eu-west-1   canary    healthy\n  us-east-2   waiting   \n0 errors, 2 regions pending</code></pre>`,
  },
  {
    name: "A figure in a page",
    html: `<figure class="${ui({ width: "full", maxWidth: ch(65), textAlign: "start" })}">
            <pre class="${ui({ textStyle: "code", textAlign: "start", marginBlock: tokens.spacing[4] })}"><code>eu-west-1   p95: 42ms\nus-east-2   p95: 58ms</code></pre>
            <figcaption class="${ui({ textStyle: "caption", color: tokens.color.text_muted, textAlign: "start" })}">p95 latency by region, last 24 hours</figcaption>
          </figure>`,
    source: `<figure class={ui({ width: "full", maxWidth: ch(65), textAlign: "start" })}>
            <pre class={ui({ textStyle: "code", textAlign: "start", marginBlock: tokens.spacing[4] })}><code>eu-west-1   p95: 42ms\nus-east-2   p95: 58ms</code></pre>
            <figcaption class={ui({ textStyle: "caption", color: tokens.color.text_muted, textAlign: "start" })}>p95 latency by region, last 24 hours</figcaption>
          </figure>`,
  },
];

export const PROSE_DOC_EXAMPLES: readonly ProseExample[] = [
  {
    name: "A constrained measure",
    html: `<prose class="${prose({})}">
          <h2 class="${ui({ textStyle: "title", color: tokens.color.text })}">Rolling back</h2>
          <p class="${ui({ textStyle: "body" })}">A rollback sends every instance back to the previous release and keeps the failed one in the history, so the failed build stays available for inspection. It takes under two minutes when the fleet is idle, and a little longer while traffic is still draining out of the new version.</p>
          <h3>What to watch</h3>
          <p>Error rates should return to baseline within a minute of the first instances moving. If they do not, the problem is probably not the release, and rolling back further will only move the same fault to older code.</p>
        </prose>`,
    source: `<prose class={prose({})}>
          <h2 class={ui({ textStyle: "title", color: tokens.color.text })}>Rolling back</h2>
          <p class={ui({ textStyle: "body" })}>A rollback sends every instance back to the previous release and keeps the failed one in the history, so the failed build stays available for inspection. It takes under two minutes when the fleet is idle, and a little longer while traffic is still draining out of the new version.</p>
          <h3>What to watch</h3>
          <p>Error rates should return to baseline within a minute of the first instances moving. If they do not, the problem is probably not the release, and rolling back further will only move the same fault to older code.</p>
        </prose>`,
  },
  {
    name: "The furniture of a document",
    html: `<prose class="${prose({})}">
          <blockquote class="${ui({ textStyle: "quote" })}">The canary looked clean for ten minutes, which is exactly how long the last failure took to show up in the graphs. Give it twenty before you call it healthy.<footer>Tomas Berg, release manager</footer></blockquote>
          <figure>
            <pre><code class="${ui({ textStyle: "code" })}">eu-west-1   p95: 42ms\nus-east-2   p95: 58ms</code></pre>
            <figcaption>p95 latency by region, last 24 hours</figcaption>
          </figure>
          <pre><code class="${ui({ textStyle: "code" })}">deploy status --service checkout-api</code></pre>
        </prose>`,
    source: `<prose class={prose({})}>
          <blockquote class={ui({ textStyle: "quote" })}>The canary looked clean for ten minutes, which is exactly how long the last failure took to show up in the graphs. Give it twenty before you call it healthy.<footer>Tomas Berg, release manager</footer></blockquote>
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
          <p class="${ui({ textStyle: "body" })}">The <mark>canary</mark> stayed in <ins>eu-west-1</ins> for this deploy, and <del>us-east-2</del> joined only after the error budget was checked twice. Nothing else about the rollout changed.</p>
        </prose>`,
    source: `<prose class={prose({})}>
          <p class={ui({ textStyle: "body" })}>The <mark>canary</mark> stayed in <ins>eu-west-1</ins> for this deploy, and <del>us-east-2</del> joined only after the error budget was checked twice. Nothing else about the rollout changed.</p>
        </prose>`,
  },
  {
    name: "Paragraphs in a flex row",
    html: `<div class="${ui({ display: "flex", gap: tokens.spacing[4] })}">
          <p class="${ui({ textStyle: "body", textAlign: "start" })}">Every instance returns to the previous release, and the failed one stays in the history where the next deploy can be compared against it.</p>
          <p class="${ui({ textStyle: "body", textAlign: "start" })}">Traffic moves back only after the health checks pass, so a rollback that stalls halfway leaves the fleet exactly where it was.</p>
        </div>`,
    source: `<div class={ui({ display: "flex", gap: tokens.spacing[4] })}>
          <p class={ui({ textStyle: "body", textAlign: "start" })}>Every instance returns to the previous release, and the failed one stays in the history where the next deploy can be compared against it.</p>
          <p class={ui({ textStyle: "body", textAlign: "start" })}>Traffic moves back only after the health checks pass, so a rollback that stalls halfway leaves the fleet exactly where it was.</p>
        </div>`,
  },
  {
    name: "Paragraphs in a grid",
    html: `<div class="${ui({ display: "grid", gap: tokens.spacing[4] })}">
          <p class="${ui({ textStyle: "body", textAlign: "start" })}">Every instance returns to the previous release, and the failed one stays in the history where the next deploy can be compared against it.</p>
          <p class="${ui({ textStyle: "body", textAlign: "start" })}>Traffic moves back only after the health checks pass, so a rollback that stalls halfway leaves the fleet exactly where it was.</p>
        </div>`,
    source: `<div class={ui({ display: "grid", gap: tokens.spacing[4] })}>
          <p class={ui({ textStyle: "body", textAlign: "start" })}>Every instance returns to the previous release, and the failed one stays in the history where the next deploy can be compared against it.</p>
          <p class={ui({ textStyle: "body", textAlign: "start" })}>Traffic moves back only after the health checks pass, so a rollback that stalls halfway leaves the fleet exactly where it was.</p>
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
  <h1 class="${ui({ textStyle: "display", color: tokens.color.text })}">Rolling back a release</h1>
  <p class="${ui({ textStyle: "body" })}">A rollback sends every instance back to the previous release. It takes under two minutes.</p>
  <h2 class="${ui({ textStyle: "title", color: tokens.color.text })}">What changes</h2>
  <p class="${ui({ textStyle: "body" })}">Every instance returns to the previous release. The failed one stays in the history.</p>
  <hr class="${hr({})}">
  <dl><dt class="${ui({ textStyle: "body-emphasized" })}">Rollback</dt><dd>Return to the previous release.</dd><dd>Keep the failed one in the history.</dd></dl>
  <p class="${ui({ textStyle: "body" })}">The definitions above stacked flush before the fix: no block margin at all.</p>
</article>`;

export const BARE_DOCUMENT_AFTER_HTML = `<article>
  <h1 class="${ui({ textStyle: "display", color: tokens.color.text })}">Rolling back a release</h1>
  <p class="${ui({ textStyle: "body" })}">A rollback sends every instance back to the previous release. It takes under two minutes.</p>
  <h2 class="${ui({ textStyle: "title", color: tokens.color.text })}">What changes</h2>
  <p class="${ui({ textStyle: "body" })}">Every instance returns to the previous release. The failed one stays in the history.</p>
  <hr class="${hr({})}">
  <dl><dt class="${ui({ textStyle: "body-emphasized" })}">Rollback</dt><dd>Return to the previous release.</dd><dd>Keep the failed one in the history.</dd></dl>
  <p class="${ui({ textStyle: "body" })}">The definitions above breathe a step apart now: the same reach as <code class="${ui({ textStyle: "code" })}">li + li</code>.</p>
</article>`;

export const PROSE_EXAMPLES: readonly ProseExample[] = [
  ...TYPOGRAPHY_EXAMPLES,
  ...PROSE_DOC_EXAMPLES,
];
