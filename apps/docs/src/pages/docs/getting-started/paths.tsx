/**
 * Adopting Spin: bring one layer at a time into an existing product.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { PropList, type PropEntry } from "@docs/ui/prop-list.tsx";
import { GETTING_STARTED_SNIPPETS } from "./getting-started.snippets.ts";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";

const ROLLOUT_STAGES: readonly PropEntry[] = [
  {
    name: "1 · Theme and utilities",
    badge: "new screens first",
    description:
      "Use Spin's tokens and atomic classes where migration is cheapest, while your existing stylesheets keep styling native elements.",
  },
  {
    name: "2 · Selective primitives",
    badge: "one element at a time",
    description:
      "Let Spin style chosen buttons, inputs, or badges as you retire their old stylesheets. Choose tag mode or class mode to match the migration.",
  },
  {
    name: "3 · One interactive component",
    badge: "on demand",
    description:
      "Add a select, combobox, or date picker without replacing the rest of your widget library. Copy the component and let your brand decide its appearance.",
  },
  {
    name: "4 · Scoped checks",
    badge: "spin.ts include",
    description:
      "Point build checks and lints at the folders you have migrated, and leave legacy paths unchecked until they are ready.",
  },
];

export default function Paths(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Adopting Spin"
        lede="Add Spin to an existing app one layer at a time, without rewriting what works."
      />

      <Section id="stages" title="Migrate in four steps, smallest first">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          You do not need to replace everything at once. Each step below works on its own, so you
          can migrate one route at a time and widen the build checks as more files move over.
        </p>
        <div class={ui({ marginTop: tokens.spacing[3] })}>
          <PropList items={ROLLOUT_STAGES} />
        </div>
      </Section>

      <Section id="utilities" title="1. Start with tokens and atomic utilities">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          New screens are the easiest place to start. Keep your existing element CSS; Spin adds
          theme variables and <code class={ui({ textStyle: "code" })}>ui()</code> utilities without styling any native tag:
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code
            code={GETTING_STARTED_SNIPPETS.utilitiesOnlyStyles}
            lang="css"
            title="spin/styles.css"
          />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          New screens can use the same theme values for spacing, color, and type while your existing
          stylesheets keep styling every native tag.
        </p>
      </Section>

      <Section id="patterns" title="Name repeated layouts with patterns">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Put arrangements you reuse — card rows, page shells, form stacks — in pattern calls. The
          build checks every call, so a typo in a shared layout fails with a location:
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={GETTING_STARTED_SNIPPETS.sharedPatterns} lang="ts" title="layouts.ts" />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Four patterns cover the space: <code class={ui({ textStyle: "code" })}>Stack</code>, <code class={ui({ textStyle: "code" })}>Row</code>, <code class={ui({ textStyle: "code" })}>Box</code>, and{" "}
          <code class={ui({ textStyle: "code" })}>Grid</code>. Anything else composes <code class={ui({ textStyle: "code" })}>ui()</code> calls.
        </p>
      </Section>

      <Section id="primitives" title="2. Let Spin style selected elements">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          When an old stylesheet is ready to retire, call the matching primitive where the element
          is authored. The styles compile from the definition behind the call:
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code
            code={GETTING_STARTED_SNIPPETS.selectivePrimitiveStyles}
            lang="ts"
            title="Adopted elements"
          />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Adoption is per call site, so a page migrates element by element:
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={GETTING_STARTED_SNIPPETS.classPrimitiveMarkup} lang="ts" title="React" />
        </div>
      </Section>

      <Section id="components" title="3. Copy one interactive component">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Add behavior where you need it. Copy a single component into <code class={ui({ textStyle: "code" })}>spin/components/</code>
          :
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={GETTING_STARTED_SNIPPETS.copyComponent} lang="bash" title="Terminal" />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The next dev start or build compiles the copied files and refreshes the generated types.
          Render the custom element with props and events; a controller is only needed when outside
          code must call a command or read state. The component keeps its keyboard and ARIA behavior
          while your brand decides its colors and type.
        </p>
      </Section>

      <Section id="scope" title="4. Check only the folders you have migrated">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Set <code class={ui({ textStyle: "code" })}>include</code> in <code class={ui({ textStyle: "code" })}>spin.ts</code> when the build should check only part of
          the application. Positive globs opt folders in; <code class={ui({ textStyle: "code" })}>!</code> patterns exclude legacy
          paths inside them:
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={GETTING_STARTED_SNIPPETS.migrationScope} lang="ts" title="spin.ts" />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Omit <code class={ui({ textStyle: "code" })}>include</code> and the build checks every app file. The point is a check that
          is strict where the migration is done and silent where legacy code still rules, widening
          as you migrate.
        </p>
      </Section>

      <Section id="upgrade-0-2" title="Upgrading from 0.2 alpha">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Keep a copy of your existing project and update <code class={ui({ textStyle: "code" })}>@spinjs/dev</code> and{" "}
          <code class={ui({ textStyle: "code" })}>@spinjs/components</code> together. Review your bundler wiring and brand files
          against a newly initialized 0.3 project before changing an existing configuration. Run
          your application build and interaction tests after each component is migrated.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          In 0.2 alpha, copied component templates used <code class={ui({ textStyle: "code" })}>.html</code> files under{" "}
          <code class={ui({ textStyle: "code" })}>src/lib/components</code>. The 0.3 compiler defaults to <code class={ui({ textStyle: "code" })}>.spin</code> files
          under <code class={ui({ textStyle: "code" })}>spin/components</code>. Copy the current example with{" "}
          <code class={ui({ textStyle: "code" })}>spin component copy</code> and reapply your project changes; changing the extension
          alone is not sufficient.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The old template is not discovered by the new default. A production build can succeed
          while the old custom element is no longer registered, so check the rendered component and
          its interactions in a browser as well as running the build. Keep the configured element
          prefix when copying the replacement, and register <code class={ui({ textStyle: "code" })}>spin/components</code> before your
          framework renders.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Component part calls changed too: for example, a 0.2 select used{" "}
          <code class={ui({ textStyle: "code" })}>getTriggerProps()</code>, while a 0.3 template uses <code class={ui({ textStyle: "code" })}>Trigger()</code> with its
          optional style configuration. Compare each customized template with its current example
          and documented props and events. Check object props, events, keyboard behavior, and form
          submission in your application before removing the old component.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The old controller helpers are gone. Commands and state now come from the component
          itself: export the machine binding in the `.spin` script and consume its controller
          with <code class={ui({ textStyle: "code" })}>useSpinController</code> from your framework's
          adapter subpath. The{" "}
          <code class={ui({ textStyle: "code" })}>@spinjs/components/spin-element</code> entry is also removed; bind props and events
          on the custom element and use a controller when you need commands or state. Review the{" "}
          <A href="/docs/components/controllers">controller guide</A> and update each call for its
          new props and events, rather than renaming imports alone.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The 0.3 build reports icon classes that cannot generate CSS. Fix a misspelled glyph or
          enable a preset that provides it; this also applies when icons have been disabled in the
          bundler configuration.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          These steps cover the changes above; they are not an exhaustive list of every API or token
          change between alpha versions.
        </p>
      </Section>

      <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
        Need another bundler or a manual setup? See{" "}
        <A href="/docs/getting-started/install">Bundler Setup</A>. Ready to add interaction? See{" "}
        <A href="/docs/components/overview">Interactive Components</A>.
      </p>
    </main>
  );
}
