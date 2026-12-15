import { A } from "@solidjs/router";
import { createSignal, Show, type JSX } from "solid-js";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { GETTING_STARTED_SNIPPETS as samples } from "./getting-started.snippets.ts";
import { ui } from "@spinjs/spinnaret/runtime";
import { button } from "minimal-ui/primitives";
import { tokens } from "minimal-ui/tokens";

export default function Quickstart(): JSX.Element {
  const [react, setReact] = createSignal(false);
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Quickstart"
        lede="Build a fruit order form, add a working picker and try a change that Spin catches before it ships."
      />
      <Section id="install" title="1. Start with a Vite project">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Use Node.js 22.12 or newer and npm. Choose the version you want to build. For another
          framework or bundler, see <A href="/docs/getting-started/install">Bundler Setup</A>.
          Just looking? <A href="/playground">Try Spin in the browser</A>.
        </p>
        <div role="group" aria-label="Example project" class={ui({ display: "flex", gap: tokens.spacing[2], flexWrap: "wrap" })}>
          <button type="button" class={button({ tone: react() ? "secondary" : "primary" })} aria-pressed={!react()} onClick={() => setReact(false)}>Plain TypeScript</button>
          <button type="button" class={button({ tone: react() ? "primary" : "secondary" })} aria-pressed={react()} onClick={() => setReact(true)}>React 19</button>
        </div>
        <Show when={react()} fallback={<Code code={samples.setup} lang="bash" title="Create a new project" />}>
          <p class={ui({ maxWidth: tokens.prose.measure })}>
            Start in a fresh Vite React TypeScript app with a root element named <code>root</code>.
            The steps below replace the starter screen, so use a scratch project.
          </p>
          <Code code={'npm create vite@latest fruit-box -- --template react-ts\ncd fruit-box\nnpm install'} lang="bash" title="Create a React app" />
        </Show>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Install the build tools as a development dependency and the functions your app uses as a regular dependency.
        </p>
        <Code code={samples.install} lang="bash" title="Install packages" />
        <Code code={samples.initAcme} lang="bash" title="Initialize Spin" />
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          This adds the Vite plugin and creates your theme in <code>spin/acme/</code>. The two
          names do different jobs: <code>--name acme</code> gives you imports like <code>acme-ui/tokens</code>;
          <code> --prefix acme</code> gives your custom elements names like <code>&lt;acme-select-basic&gt;</code>.
          You don’t install <code>acme-ui</code>. Spin provides it when Vite runs.
        </p>
      </Section>
      <Section id="screen" title="2. Style a native form">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          {react() ? "Replace the two starter files below. " : "Create index.html in the project root and main.ts in a new src folder. "}
          Import the stylesheet once. <code>field()</code> and <code>button()</code> style ordinary HTML
          controls. <code>ui()</code> puts space between them using your theme’s spacing scale.
        </p>
        <Show when={react()} fallback={
          <>
            <Code code={samples.vanillaHtml} lang="html" title="index.html" />
            <Code code={samples.vanillaScreen} lang="ts" title="src/main.ts" />
          </>
        }>
          <Code code={samples.reactEntry} lang="ts" title="src/main.tsx" />
          <Code code={samples.reactScreen} lang="ts" title="src/App.tsx" />
        </Show>
        <Code code={samples.dev} lang="bash" title="Start Vite" />
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Open the URL Vite prints. Edit the order name and choose <strong>Reset name</strong>.
          The browser restores “Weekly fruit box”. You didn’t need a click handler for that.
        </p>
      </Section>
      <Section id="copy" title="3. Add a fruit picker">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A native select works for a simple list. Say you want to change how the options look
          without writing keyboard navigation yourself. Stop Vite and copy Spin’s select example:
        </p>
        <Code code={samples.selectCopy} lang="bash" title="Copy the select" />
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The markup is now yours to edit in <code>spin/components/select/basic.spin</code>. On
          the next start, Spin turns it into a web component and updates your editor’s types.
        </p>
      </Section>
      <Section id="interact" title="4. Show what the customer chose">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Import <code>acme-ui/components</code> before rendering. The picker takes a list of items
          and reports a <code>value-change</code> event. Its value is an array even for a single
          choice. Use the first entry to look up the label.
        </p>
        <Show when={react()} fallback={<Code code={samples.vanillaSelectScreen} lang="ts" title="Replace src/main.ts" />}>
          <Code code={samples.componentsEntry} lang="ts" title="Add at the top of src/main.tsx" />
          <Code code={samples.selectScreen} lang="ts" title="Replace src/App.tsx" />
        </Show>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Restart <code>npm run dev</code>. Open Fruit and choose Banana. “Current pick: Apple.”
          should change to “Current pick: Banana.” Try it again using the arrow keys and Enter.
          If the picker is missing, check the registration import and the tag prefix first.
        </p>
      </Section>
      <Section id="studio" title="5. Try a different color">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Open Studio from the page and change the primary color. Watch the reset button, then
          switch to dark mode. Save a change you like and look in <code>spin/acme/tokens.json</code>.
          That’s the file to share with your team. You can also run Studio on its own:
        </p>
        <Code code={samples.studioServe} lang="bash" title="Standalone Studio" />
      </Section>
      <Section id="build" title="6. Catch a typo before shipping">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          In the reset button, change <code>primary</code> to <code>primray</code>. Run the
          production build in another terminal.
        </p>
        <Code code={samples.build} lang="bash" title="Check the app" />
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The build should point you to the invalid button tone. Restore <code>primary</code> and
          run it again. You’ve now checked the same change a teammate or coding agent might make.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Next, <A href="/docs/components/spin-tutorial">write your own component</A>,
          explore <A href="/docs/theme/customization">theme files</A> or
          <A href="/docs/getting-started/paths"> try Spin on one route in your app</A>.
        </p>
      </Section>
    </main>
  );
}
