/**
 * Primitives overview: what a primitive owns, how it reaches the page, and
 * where its contract is recorded.
 */
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Code, PageHeader, Section, Specimen } from "../../../ui/index.ts";
import { PRIMITIVES_SNIPPETS as SNIPS } from "./primitives.snippets.ts";

export default function PrimitivesOverview(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Primitives"
        lede="Styled native HTML elements whose appearance is decided by your theme, not by a utility list in every component."
      />

      <Section id="what" title="What a primitive is">
        <p class="max-w-prose">
          A primitive claims one or more native tags — <code>button</code>,{" "}
          <code>input</code>, <code>table</code>, <code>h1</code> — and decides
          the properties those tags own: padding, corners, typography, edge,
          elevation, and theme-driven colors. You write the tag, add a variant
          when you need one, and let the theme supply the values. Layout is
          still yours.
        </p>
        <div class="my-4">
          <Specimen
            title="A button needs no styling classes"
            code={`<button type="button" class="primary">Save change</button>
<button type="button">Cancel</button>`}
            preview={
              <div class="flex flex-wrap items-center gap-3">
                <button type="button" class="primary">Save change</button>
                <button type="button">Cancel</button>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="install" title="How primitives reach your page">
        <p class="max-w-prose">
          They ship with the Spin bundler plugin, not as a stylesheet you copy.
          Import the generated sheet once in your app entry; the plugin compiles
          the shipped primitives, your project sheets, and the <code>&lt;style&gt;</code>{" "}
          blocks of your components into one CSS file.
        </p>
        <div class="my-3">
          <Code code={SNIPS.entry} lang="ts" title="src/main.ts" />
        </div>
        <p class="max-w-prose">
          All primitives are on by default. During a migration, turn them off
          or enable only the tags you have converted:
        </p>
        <div class="my-3 grid min-w-0 gap-3">
          <Code code={SNIPS.allOff} lang="ts" title="Stage 1 · utilities only" />
          <Code code={SNIPS.staged} lang="ts" title="Stage 2 · tag by tag" />
        </div>
        <p class="max-w-prose">
          See <A href="/docs/getting-started/paths">Migration paths</A> for the
          full rollout sequence, and <A href="/docs/primitives/reference">the
          reference</A> for the exact tag and variant list.
        </p>
      </Section>

      <Section id="contract" title="Where the contract lives">
        <p class="max-w-prose">
          Each primitive is authored as a sanctioned CSS sheet under{" "}
          <code>@spinjs/preset</code>. Its <code>@apply</code> calls spend theme
          utilities; raw declarations may only read declared variables for
          structural properties. Codegen derives a manifest of tags, variants,
          and token reads from the compiled result, and a test fails when that
          checked-in manifest drifts. LSP, Studio, the agent skill, and this
          site all read the same manifest.
        </p>
      </Section>
    </main>
  );
}
