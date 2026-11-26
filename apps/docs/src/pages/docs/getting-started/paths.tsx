/**
 * Adopting Spin: bring one layer at a time into an existing product.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import {
  Code,
  PageHeader,
  PropList,
  Section,
  type PropEntry,
} from "../../../ui/index.ts";
import { GETTING_STARTED_SNIPPETS } from "./getting-started.snippets.ts";

const ROLLOUT_STAGES: readonly PropEntry[] = [
  {
    name: "1 · Theme and utilities",
    badge: "new screens first",
    description:
      "Use Spin's tokens and atomic classes where migration is cheapest, while your existing CSS keeps ownership of native elements.",
  },
  {
    name: "2 · Selective primitives",
    badge: "one element at a time",
    description:
      "Hand chosen buttons, inputs, or badges to Spin as you retire their old stylesheets. Choose tag mode or class mode to match the migration.",
  },
  {
    name: "3 · One interactive component",
    badge: "on demand",
    description:
      "Add a select, combobox, or date picker without replacing the rest of your widget library. Copy the behavior and keep the design in your theme.",
  },
  {
    name: "4 · Scoped enforcement",
    badge: "spin.ts include",
    description:
      "Point build checks and lints at the folders you have migrated, and keep legacy paths out of the contract until they are ready.",
  },
];

export default function Paths(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Adopting Spin"
        lede="Bring one layer at a time into an existing product, without a rewrite."
      />

      <Section id="stages" title="A migration that keeps every layer useful">
        <p class="max-w-prose">
          Spin does not require a big-bang replacement. Each layer can stand on
          its own, so you can move route by route and let the build contract
          expand with the code you have actually migrated.
        </p>
        <div class="mt-3">
          <PropList items={ROLLOUT_STAGES} />
        </div>
      </Section>

      <Section id="utilities" title="1. Start with tokens and atomic utilities">
        <p class="max-w-prose">
          New screens are the easiest place to start. Keep your existing element
          CSS and remove only the primitives import from{" "}
          <code>spin/styles.css</code>:
        </p>
        <div class="my-3">
          <Code
            code={GETTING_STARTED_SNIPPETS.utilitiesOnlyStyles}
            lang="css"
            title="spin/styles.css"
          />
        </div>
        <p class="max-w-prose">
          You can now compose new UI from the same theme values without taking
          ownership of every native tag in the product.
        </p>
      </Section>

      <Section id="shortcuts" title="Name the layouts you repeat">
        <p class="max-w-prose">
          Static compositions belong in <code>spin/shortcuts.json</code>. That
          gives the build and lints one table to validate:
        </p>
        <div class="my-3">
          <Code
            code={GETTING_STARTED_SNIPPETS.staticShortcuts}
            lang="json"
            title="spin/shortcuts.json"
          />
        </div>
        <p class="max-w-prose">
          The bundler <code>shortcuts</code> option is an overlay for
          function-based shortcuts. Keep ordinary class lists in the JSON file.
        </p>
      </Section>

      <Section id="primitives" title="2. Hand selected elements to Spin">
        <p class="max-w-prose">
          When an old stylesheet is ready to retire, import that primitive. Tag
          mode lets the element own its appearance:
        </p>
        <div class="my-3">
          <Code
            code={GETTING_STARTED_SNIPPETS.selectivePrimitiveStyles}
            lang="css"
            title="spin/styles.css"
          />
        </div>
        <p class="max-w-prose">
          If legacy selectors still own the tag, use class mode and opt in on
          each element instead:
        </p>
        <div class="my-3">
          <Code
            code={GETTING_STARTED_SNIPPETS.classPrimitiveMarkup}
            lang="ts"
            title="React"
          />
        </div>
      </Section>

      <Section id="components" title="3. Copy one interactive component">
        <p class="max-w-prose">
          Add behavior where you need it. Copy a single component into{" "}
          <code>spin/components/</code>:
        </p>
        <div class="my-3">
          <Code
            code={GETTING_STARTED_SNIPPETS.copyComponent}
            lang="bash"
            title="Terminal"
          />
        </div>
        <p class="max-w-prose">
          The next dev start or build compiles the recipe and refreshes the
          generated types. Render the custom element with props and events; a
          controller is optional. The component keeps its interaction while your
          theme keeps its appearance.
        </p>
      </Section>

      <Section id="scope" title="4. Match enforcement to the migration">
        <p class="max-w-prose">
          Set <code>include</code> in <code>spin.ts</code> when Spin should govern
          only part of the application. Positive globs opt folders in;{" "}
          <code>!</code> patterns exclude legacy paths inside them:
        </p>
        <div class="my-3">
          <Code
            code={GETTING_STARTED_SNIPPETS.migrationScope}
            lang="ts"
            title="spin.ts"
          />
        </div>
        <p class="max-w-prose">
          Omit <code>include</code> and every app file is governed. The goal is
          not silence; it is a contract that is strict where the migration is
          real and expandable when you are ready.
        </p>
      </Section>

      <p class="max-w-prose text-muted">
        Need another bundler or a manual setup? See{" "}
        <A href="/docs/getting-started/install">Bundler Setup</A>. Ready to add
        interaction? See <A href="/docs/components/overview">Interactive Components</A>.
      </p>
    </main>
  );
}
