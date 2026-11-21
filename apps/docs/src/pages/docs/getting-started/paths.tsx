/**
 * Incremental Adoption: adopt Spin layer by layer inside an existing codebase.
 */
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Code, PageHeader, PropList, Section, type PropEntry } from "../../../ui/index.ts";
import { GETTING_STARTED_SNIPPETS } from "./getting-started.snippets.ts";

const TOKENS_ONLY_CONFIG = `/* spin/styles.css — theme and utilities without restyling bare HTML tags */
@import "@spinjs/dev/reset.css";
@import "@spinjs/dev/theme.css";
@import "@spinjs/dev/utilities.css";`;

const SCOPED_PRIMITIVES_CONFIG = `/* spin/styles.css — opt into specific elements or class mode */
@import "@spinjs/dev/reset.css";
@import "@spinjs/dev/theme.css";
@import "@spinjs/dev/primitives/class/button.css";
@import "@spinjs/dev/primitives/badge.css";
@import "@spinjs/dev/utilities.css";`;

const COPY_SINGLE_COMPONENT = `npx spin component copy combobox basic`;

const ROLLOUT_STAGES: readonly PropEntry[] = [
  {
    name: "Stage 1 · Theme & layout utilities only",
    badge: "spin/styles.css",
    description:
      "Import reset, theme, and utilities in spin/styles.css while leaving existing global button, input, and table CSS untouched.",
  },
  {
    name: "Stage 2 · Enable HTML elements or class mode selectively",
    badge: "per-primitive @import",
    description:
      "Opt into Spin's styled elements gradually — import individual primitives or `@spinjs/dev/primitives/class.css` (<button class=\"button\">) as legacy CSS retires.",
  },
  {
    name: "Stage 3 · Add individual interactive components",
    badge: "on demand",
    description:
      "Copy a single accessible combobox, select, or date picker into your app without replacing the rest of your existing widget library.",
  },
  {
    name: "Stage 4 · Scope governance to migrated folders",
    badge: "spin.ts include",
    description:
      "Use include with ! negation globs in spin.ts to keep legacy folders out of builds and lints; omit include to govern every app file (design-system files are always governed).",
  },
];

export default function Paths(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Incremental Adoption"
        lede="Roll Spin into an existing product step by step without a big-bang rewrite."
      />

      <Section id="stages" title="Four independent stages">
        <p class="max-w-prose">
          Every layer of Spin can be enabled on its own, so you can adopt a
          shared theme and utilities today and migrate HTML elements or
          interactive widgets route by route:
        </p>
        <PropList items={ROLLOUT_STAGES} />
      </Section>

      <Section id="utilities-only" title="1. Start with your theme and utilities">
        <p class="max-w-prose">
          If your app already has global styles or an existing component library
          controlling bare HTML tags, omit <code>primitives.css</code> from{" "}
          <code>spin/styles.css</code>. Spin compiles your brand theme, light and
          dark modes, and utility classes without touching any native HTML
          elements:
        </p>
        <div class="my-3">
          <Code
            code={TOKENS_ONLY_CONFIG}
            lang="css"
            title="spin/styles.css"
          />
        </div>
      </Section>

      <Section id="elements" title="2. Turn on HTML elements selectively">
        <p class="max-w-prose">
          Import individual primitive stylesheets (or class-opt-in sheets like{" "}
          <code>@spinjs/dev/primitives/class/button.css</code>) to hand specific
          controls over to Spin as you retire old stylesheets:
        </p>
        <div class="my-3">
          <Code
            code={SCOPED_PRIMITIVES_CONFIG}
            lang="css"
            title="spin/styles.css"
          />
        </div>
      </Section>

      <Section id="components" title="3. Drop in single interactive components">
        <p class="max-w-prose">
          Interactive components copy into your repository one at a time — you
          never ship a monolithic widget bundle just to get one combobox or
          dialog. Copy what you need and bind it in{" "}
          <A href="/docs/components/overview">React, Solid, Vue, Svelte, or HTML</A>:
        </p>
        <div class="my-3">
          <Code
            code={COPY_SINGLE_COMPONENT}
            lang="bash"
            title="Terminal"
          />
        </div>
      </Section>

      <Section id="monorepo" title="4. Share one design system across a monorepo">
        <p class="max-w-prose">
          Publish a design system package built with{" "}
          <code>createDesignSystem</code> from a generated manifest. Each app
          imports it in its own root <code>spin.ts</code>, so every app stays
          visually aligned while Studio edits remain local to the current
          project — upstream design system packages are read-only from
          consumers:
        </p>
        <div class="my-3 grid gap-3 lg:grid-cols-2">
          <Code
            code={GETTING_STARTED_SNIPPETS.customDsManifest}
            lang="ts"
            title="packages/design/spin/index.ts"
          />
          <Code
            code={GETTING_STARTED_SNIPPETS.customDsIntegration}
            lang="ts"
            title="apps/web/spin.ts"
          />
        </div>
        <p class="max-w-prose">
          To layer one design system on another, extend it at creation time:
        </p>
        <div class="my-3">
          <Code
            code={GETTING_STARTED_SNIPPETS.dsExtends}
            lang="ts"
            title="spin/index.ts (extending package)"
          />
        </div>
      </Section>

      <Section id="scope" title="5. Scope governance to migrated folders">
        <p class="max-w-prose">
          Set <code>include</code> in <code>spin.ts</code> with <code>!</code>{" "}
          negation globs to leave legacy paths untouched. Omit it and every app
          file is governed; design-system files are always governed:
        </p>
        <div class="my-3">
          <Code
            code={GETTING_STARTED_SNIPPETS.includeNegation}
            lang="ts"
            title="spin.ts"
          />
        </div>
      </Section>
    </main>
  );
}
