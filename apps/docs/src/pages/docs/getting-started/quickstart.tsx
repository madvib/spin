/**
 * Quickstart: from an existing Vite + React app to themed, verified UI.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { Code, PageHeader, Section } from "../../../ui/index.ts";
import { GETTING_STARTED_SNIPPETS } from "./getting-started.snippets.ts";
import { ch, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";

export default function Quickstart(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Quickstart"
        lede="Add Spin to a React app and build a form with an interactive select."
      />

      <Section id="install" title="1. Install and initialize">
        <p class={ui({ maxWidth: ch(65) })}>
          You will need an existing Vite + React project on React 19 with TypeScript: the screens
          below are TSX, and the element props and <code class={ui({ textStyle: "code" })}>onvalue-change</code> listener rely on
          React 19 custom-element support. Starting from nothing? Scaffold that baseline first — see{" "}
          <A href="https://vite.dev/guide/">Vite's getting-started guide</A>:
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code
            code={GETTING_STARTED_SNIPPETS.scaffold}
            lang="bash"
            title="Terminal — scaffold a React 19 + TypeScript baseline"
          />
        </div>
        <p class={ui({ maxWidth: ch(65) })}>
          Run the initializer at the root of an existing Vite + React project. It creates your first
          brand folder with tokens, registers the brand, and adds the Vite plugin so theme CSS and
          copied components compile.
        </p>
        <div
          class={ui({
            marginBlock: tokens.spacing[3],
            display: "grid",
            gap: tokens.spacing[3],
            gridTemplateColumns: { sm: 2 },
          })}
        >
          <Code code={GETTING_STARTED_SNIPPETS.install} lang="bash" title="Install packages" />
          <Code
            code={GETTING_STARTED_SNIPPETS.initAcme}
            lang="bash"
            title="Initialize the project"
          />
        </div>
        <p class={ui({ maxWidth: ch(65) })}>
          Choose a brand name and starting design language. Choose your linter, then decide whether
          the initializer should write the optional agent skill. <code class={ui({ textStyle: "code" })}>--prefix acme</code> pins the
          custom-element prefix so the select example below renders as{" "}
          <code class={ui({ textStyle: "code" })}>&lt;acme-select-basic&gt;</code> in any project, regardless of package name (the
          default prefix is derived from the package name, fallback <code class={ui({ textStyle: "code" })}>app</code>).
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code
            code={GETTING_STARTED_SNIPPETS.projectTree}
            lang="md"
            title="Generated project files"
          />
        </div>
        <p class={ui({ maxWidth: ch(65) })}>
          <code class={ui({ textStyle: "code" })}>spin.ts</code> selects your brand and the files Spin checks. Your theme values live
          in <code class={ui({ textStyle: "code" })}>spin/&lt;brand&gt;/tokens.json</code>, and <code class={ui({ textStyle: "code" })}>spin/styles.css</code> selects
          the styles to include. Spin generates <code class={ui({ textStyle: "code" })}>spin/manifest.gen.ts</code> and{" "}
          <code class={ui({ textStyle: "code" })}>src/spin-components.d.ts</code>; do not edit those files.
        </p>
      </Section>

      <Section id="screen" title="2. Build a native screen">
        <p class={ui({ maxWidth: ch(65) })}>
          Import Spin's stylesheet in <code class={ui({ textStyle: "code" })}>src/main.tsx</code>, then add the form in{" "}
          <code class={ui({ textStyle: "code" })}>src/App.tsx</code>. Spin styles the input and buttons; the <code class={ui({ textStyle: "code" })}>flex</code> and{" "}
          <code class={ui({ textStyle: "code" })}>gap</code> classes arrange the layout.
        </p>
        <div
          class={ui({
            marginBlock: tokens.spacing[3],
            display: "grid",
            gap: tokens.spacing[3],
            gridTemplateColumns: { sm: 2 },
          })}
        >
          <Code code={GETTING_STARTED_SNIPPETS.reactEntry} lang="ts" title="src/main.tsx" />
          <Code code={GETTING_STARTED_SNIPPETS.reactScreen} lang="ts" title="src/App.tsx" />
        </div>
        <p class={ui({ maxWidth: ch(65) })}>
          You should see a styled form with an order-name field and two buttons. The buttons do not
          submit anything in this example.
        </p>
      </Section>

      <Section id="copy" title="3. Copy the select example">
        <p class={ui({ maxWidth: ch(65) })}>
          A native <code class={ui({ textStyle: "code" })}>&lt;select&gt;</code> is often enough. For this form, use Spin's select to
          customize the options and their appearance while keeping keyboard and focus handling. Copy
          the example:
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={GETTING_STARTED_SNIPPETS.selectCopy} lang="bash" title="Terminal" />
        </div>
        <p class={ui({ maxWidth: ch(65) })}>
          The file lands at <code class={ui({ textStyle: "code" })}>spin/components/select/basic.spin</code>. With the{" "}
          <code class={ui({ textStyle: "code" })}>acme</code> prefix, the next dev start or build compiles it to{" "}
          <code class={ui({ textStyle: "code" })}>&lt;acme-select-basic&gt;</code> and refreshes <code class={ui({ textStyle: "code" })}>src/spin-components.d.ts</code>{" "}
          with its tag, props, and events.
        </p>
      </Section>

      <Section id="interact" title="4. Render it with real options and events">
        <p class={ui({ maxWidth: ch(65) })}>
          Add the import to <code class={ui({ textStyle: "code" })}>src/main.tsx</code> before React renders, then replace{" "}
          <code class={ui({ textStyle: "code" })}>src/App.tsx</code> with the updated form. Pass the options and selected value to the
          select; it sends a <code class={ui({ textStyle: "code" })}>value-change</code> event when the selection changes. The event's{" "}
          <code class={ui({ textStyle: "code" })}>detail.value</code> is a <code class={ui({ textStyle: "code" })}>string[]</code>:
        </p>
        <div
          class={ui({
            marginBlock: tokens.spacing[3],
            display: "grid",
            gap: tokens.spacing[3],
            gridTemplateColumns: { sm: 2 },
          })}
        >
          <Code
            code={GETTING_STARTED_SNIPPETS.componentsEntry}
            lang="ts"
            title="src/main.tsx — add this line"
          />
          <Code code={GETTING_STARTED_SNIPPETS.selectScreen} lang="ts" title="src/App.tsx" />
        </div>
        <p class={ui({ maxWidth: ch(65) })}>
          Expect the same delivery form, now with a working fruit picker between the input and the
          buttons: opening the trigger shows Apple, Banana, and Cherry; picking one updates the{" "}
          <code class={ui({ textStyle: "code" })}>Current pick</code> line through React state. Try Banana after Apple and watch the
          line follow. Keyboard interaction and ARIA relationships travel with the component. Most
          screens need no controller — reach for one only when surrounding code must call a command
          or read state outside the element (see{" "}
          <A href="/docs/components/controllers">Controllers</A>).
        </p>
      </Section>

      <Section id="studio" title="5. Tune the theme in Studio">
        <p class={ui({ maxWidth: ch(65) })}>
          Run the dev server, then open your app in the browser and click the floating Studio
          launcher. Pick a starting design language, adjust color and type against your real form
          and select, and save when the brand feels right — Studio writes the same{" "}
          <code class={ui({ textStyle: "code" })}>spin/&lt;brand&gt;/tokens.json</code> the build compiles.
        </p>
        <div
          class={ui({
            marginBlock: tokens.spacing[3],
            display: "grid",
            gap: tokens.spacing[3],
            gridTemplateColumns: { sm: 2 },
          })}
        >
          <Code code={GETTING_STARTED_SNIPPETS.dev} lang="bash" title="Terminal — develop" />
          <Code
            code={GETTING_STARTED_SNIPPETS.studioServe}
            lang="bash"
            title="Standalone workbench"
          />
        </div>
        <p class={ui({ maxWidth: ch(65), color: tokens.color.text_muted })}>
          Expect the whole screen — primitives and select alike — to restyle without touching
          component code. Prefer the standalone workbench with <code class={ui({ textStyle: "code" })}>npx spin studio</code> when no
          dev server is running. The visual language behind these tokens is documented in{" "}
          <A href="/docs/theme/customization">Theme Files</A>.
        </p>
      </Section>
      <Section id="build" title="6. Verify the production build">
        <p class={ui({ maxWidth: ch(65) })}>
          Keep <code class={ui({ textStyle: "code" })}>npm run dev</code> running while you work: development reports classes the
          theme cannot produce and keeps serving. To verify, open a second terminal and run the
          production build — it fails on those classes instead of shipping dead ones.
        </p>
        <div
          class={ui({
            marginBlock: tokens.spacing[3],
            display: "grid",
            gap: tokens.spacing[3],
            gridTemplateColumns: { sm: 2 },
          })}
        >
          <Code code={GETTING_STARTED_SNIPPETS.dev} lang="bash" title="Terminal 1 — develop" />
          <Code code={GETTING_STARTED_SNIPPETS.build} lang="bash" title="Terminal 2 — verify" />
        </div>
        <p class={ui({ maxWidth: ch(65), color: tokens.color.text_muted })}>
          The build checks class names it can read in your source files, not names assembled at
          runtime. See <A href="/docs/tooling/lints">Build gate &amp; lints</A> for the files and
          errors it checks.
        </p>
        <p class={ui({ maxWidth: ch(65) })}>
          To add another interactive control, browse{" "}
          <A href="/docs/components/overview">Interactive components</A>.
        </p>
      </Section>
    </main>
  );
}
