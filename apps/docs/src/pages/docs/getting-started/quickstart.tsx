/**
 * Quickstart: go from an empty screen to themed, verified UI.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { Code, PageHeader, Section } from "../../../ui/index.ts";
import { GETTING_STARTED_SNIPPETS } from "./getting-started.snippets.ts";

export default function Quickstart(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Quickstart"
        lede="Go from an empty screen to themed, verified UI with Vite and React."
      />

      <Section id="install" title="1. Install and initialize">
        <p class="max-w-prose">
          Run the initializer at the root of an existing Vite + React project. It
          installs the build contract, seeds your first brand, and wires Vite so
          the theme and component compiler are ready to use.
        </p>
        <div class="my-3 grid gap-3 sm:grid-cols-2">
          <Code
            code={GETTING_STARTED_SNIPPETS.install}
            lang="bash"
            title="Install packages"
          />
          <Code
            code={GETTING_STARTED_SNIPPETS.init}
            lang="bash"
            title="Initialize the project"
          />
        </div>
        <p class="max-w-prose">
          Choose a brand name and starting design language. Choose your linter,
          then decide whether the initializer should write the optional agent
          skill.
        </p>
      </Section>

      <Section id="generated" title="2. Keep the generated wiring">
        <p class="max-w-prose">
          The initializer creates a small, explicit project surface:
        </p>
        <div class="my-3">
          <Code
            code={GETTING_STARTED_SNIPPETS.projectTree}
            lang="md"
            title="Generated project files"
          />
        </div>
        <p class="max-w-prose">
          Edit your application and the token overrides in{" "}
          <code>spin/&lt;brand&gt;/tokens.json</code>. Leave the bundler wiring,
          design-system entry, generated manifest, and declarations alone. When
          you want to change which primitive stylesheets ship, edit{" "}
          <code>spin/styles.css</code>.
        </p>
      </Section>

      <Section id="studio" title="3. Open Studio">
        <p class="max-w-prose">
          Start the dev server and open the Studio launcher. Pick a starting
          design language, adjust color and type against real components, and
          save when the brand feels right. You can keep the generated defaults and
          continue without editing JSON.
        </p>
        <p class="max-w-prose text-muted">
          Studio is the visual surface for the design system. The files it saves
          are the same contract the build compiles.
        </p>
      </Section>

      <Section id="styles" title="4. Import the stylesheet once">
        <p class="max-w-prose">
          Add Spin's virtual stylesheet to your existing React entry. It carries
          the reset, theme, primitives, and utilities into the browser as CSS.
        </p>
        <div class="my-3">
          <Code
            code={GETTING_STARTED_SNIPPETS.reactEntry}
            lang="ts"
            title="src/main.tsx"
          />
        </div>
      </Section>

      <Section id="screen" title="5. Build the first screen">
        <p class="max-w-prose">
          Semantic HTML is already styled from your brand. Use{" "}
          <code>className</code> in React to compose the layout with atomic
          utilities:
        </p>
        <div class="my-3">
          <Code
            code={GETTING_STARTED_SNIPPETS.reactScreen}
            lang="ts"
            title="src/App.tsx"
          />
        </div>
        <p class="max-w-prose text-muted">
          Change the design in <A href="/docs/theme/customization">Theme Files</A>.
          When you need interactive behavior, copy a component from{" "}
          <A href="/docs/components/overview">Interactive Components</A>.
        </p>
      </Section>

      <Section id="build" title="6. Run the contract">
        <p class="max-w-prose">
          Use your normal Vite commands. Development reports classes the theme
          cannot produce; the production build fails on them.
        </p>
        <div class="my-3">
          <Code
            code={GETTING_STARTED_SNIPPETS.devBuild}
            lang="bash"
            title="Terminal"
          />
        </div>
        <p class="max-w-prose">
          That is the core loop: compose with a familiar atomic language, keep
          the design in tokens, and let the build prove that every class belongs.
        </p>
      </Section>
    </main>
  );
}
