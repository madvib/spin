/**
 * Custom CSS primitives: where sheets live, the sanctioned grammar, and the
 * difference between replacing a shipped primitive and adding a new one.
 */
import type { JSX } from "solid-js";
import { Code, PageHeader, PropList, Section } from "../../../ui/index.ts";
import { PRIMITIVES_SNIPPETS as SNIPS } from "./primitives.snippets.ts";

const GRAMMAR = [
  {
    name: "@apply",
    description:
      "The paint, type, spacing, corner, and elevation lane. Utilities are resolved against the active theme, so an off-palette value cannot enter the sheet.",
  },
  {
    name: "var(--token)",
    description:
      "The structural lane. Raw declarations may read a token the active theme declares, a consumer variable the primitive documents, or a local defined in the same sheet.",
  },
  {
    name: "@media, @supports, @keyframes, @starting-style",
    description:
      "The only at-rules allowed around blocks. Nested rules and arbitrary at-rules are rejected with a line and column.",
  },
  {
    name: "Rejected",
    description:
      "Raw lengths and colors, type atoms, unknown variables, !important, empty @apply, and declarations of properties the utility lane already owns.",
  },
] as const;

export default function PrimitivesCustomCss(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Custom CSS primitives"
        lede="Author a primitive as one sanctioned stylesheet in your project, then replace a shipped primitive or add a new one of your own."
      />

      <Section id="location" title="Where the file goes">
        <p class="max-w-prose">
          Put sanctioned sheets in <code>spin/primitives/</code>. The plugin
          reads every <code>.css</code> file in that directory and compiles it
          through the same pipeline as the shipped primitives. Change the
          directory with <code>primitivesDir</code> if your project needs one:
        </p>
        <div class="my-3">
          <Code code={SNIPS.configDir} lang="json" title="spin/config.json" />
        </div>
      </Section>

      <Section id="grammar" title="What the stylesheet may contain">
        <div class="my-3">
          <PropList items={GRAMMAR} />
        </div>
        <p class="max-w-prose">
          The two lanes exist so the theme keeps ownership of paint and rhythm
          while structural CSS — <code>appearance</code>, grid templates,
          gradient fills, focus outlines — can still read a theme variable
          directly. A declaration like this is rejected:
        </p>
        <div class="my-3">
          <Code code={SNIPS.rejected} lang="css" title="Rejected by spin/sanctioned-css" />
        </div>
      </Section>

      <Section id="replace" title="Replace a shipped primitive">
        <p class="max-w-prose">
          A file named after a shipped primitive replaces it entirely. The
          preset sees the root as already styled and drops the built-in sheet,
          so there is no cascade fight between two button definitions. Copy the
          shipped sheet as your starting point, then edit it:
        </p>
        <div class="my-3">
          <Code code={SNIPS.customSheet} lang="css" title="spin/primitives/button.css" />
        </div>
        <p class="max-w-prose">
          From this point your file is the source of truth for <code>button</code>.
          You keep the theme dials, but upstream changes to the shipped sheet no
          longer reach you automatically.
        </p>
      </Section>

      <Section id="add" title="Add a new primitive">
        <p class="max-w-prose">
          Any other filename declares a new primitive root. Its selectors become
          the rule triggers, so the class or tag you style must appear in your
          scanned markup for CSS to be emitted.
        </p>
        <div class="my-3">
          <Code code={SNIPS.customSheetNewRoot} lang="css" title="spin/primitives/callout.css" />
        </div>
      </Section>
    </main>
  );
}
