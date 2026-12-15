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
  const prose = ui({ maxWidth: tokens.prose.measure });
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Quickstart"
        lede="Wire Spin into your project, style one element from your theme, then change the theme and watch it follow."
      />
      <Section id="install" title="1. Create the project, install Spin, run init">
        <p class={prose}>
          <code>spin init</code> is the easy way in. Interactive init opens a Studio wizard that
          asks three things: which bundler you use (detected from your project), whether your
          design system lives in this app or in its own shared package, and which design language
          to start from. The command below makes the same choices non-interactively.
        </p>
        <p class={prose}>
          Your stack stays yours: this page shows Vite with TypeScript examples, with a React
          toggle where it matters. Spin works with every bundler and framework we ship wiring
          for — <A href="/docs/getting-started/install">bundler setup lives on its own page</A>.
        </p>
        <div
          role="group"
          aria-label="Example project"
          class={ui({ display: "flex", gap: tokens.spacing[2], flexWrap: "wrap" })}
        >
          <button
            type="button"
            aria-pressed={!react()}
            class={button({ tone: !react() ? "primary" : "secondary", size: "sm" })}
            onClick={() => setReact(false)}
          >
            Vanilla TypeScript
          </button>
          <button
            type="button"
            aria-pressed={react()}
            class={button({ tone: react() ? "primary" : "secondary", size: "sm" })}
            onClick={() => setReact(true)}
          >
            React + Vite
          </button>
        </div>
        <Show when={react()} fallback={<Code code={samples.setup} lang="bash" title="Create a new project" />}>
          <p class={prose}>
            Start in a fresh Vite React TypeScript app with a root element named <code>root</code>.
            The steps below replace the starter screen, so use a scratch project.
          </p>
          <Code
            code={"npm create vite@latest my-app -- --template react-ts\ncd my-app\nnpm install"}
            lang="bash"
            title="Create a React app"
          />
        </Show>
        <Code code={samples.install} lang="bash" title="Install packages" />
        <Code code={samples.initAcme} lang="bash" title="Initialize Spin" />
        <p class={prose}>
          Two layout choices, both giving you the same generated modules. <strong>Directory</strong>{" "}
          (the default here) keeps the design system inside this app, in a <code>spin/</code>{" "}
          folder, imported as <code>acme-ui/…</code>. <strong>Package</strong> publishes the design
          system as its own npm package shared across apps, imported by that package’s name. The
          names do different jobs: <code>--name acme</code> gives you imports like{" "}
          <code>acme-ui/tokens</code>; <code>--prefix acme</code> gives custom elements names like{" "}
          <code>&lt;acme-select-basic&gt;</code>. You don’t install <code>acme-ui</code> — Spin
          provides it from your <code>spin/</code> folder when your bundler runs.
        </p>
      </Section>
      <Section id="files" title="2. What init created">
        <p class={prose}>
          <strong><code>@spinjs/dev</code></strong> is build-time only: the bundler plugin, the{" "}
          <code>spin</code> CLI, and Studio. <strong><code>@spinjs/runtime</code></strong> is the
          regular dependency your app imports — <code>ui()</code>, primitives, and the component
          runtime.
        </p>
        <p class={prose}>
          Init leaves a <code>spin.ts</code> at the project root; it selects your brand and points
          at the design system. Your tokens live in <code>spin/acme/tokens.json</code> — the file
          to share with your team, edited visually in Studio. <code>spin/styles.css</code> is your
          global sheet: theme variables and layers are generated into it by the plugin, and your
          entry imports it once. <code>spin/primitives/</code> re-exports Spin’s shipped
          primitives; copy one there with <code>spin primitive copy</code> when you want to own
          and customize it.
        </p>
      </Section>
      <Section id="screen" title="3. Style one element">
        <p class={prose}>
          {react()
            ? "Replace the two starter files below. "
            : "Create index.html in the project root and main.ts in a new src folder. "}
          Import the stylesheet once in your entry. <code>field()</code> and <code>button()</code>{" "}
          style ordinary HTML controls; <code>ui()</code> puts space between them using your
          theme’s spacing scale.
        </p>
        <Show
          when={react()}
          fallback={
            <>
              <Code code={samples.vanillaHtml} lang="html" title="index.html" />
              <Code code={samples.vanillaScreen} lang="ts" title="src/main.ts" />
            </>
          }
        >
          <Code code={samples.reactEntry} lang="ts" title="src/main.tsx" />
          <Code code={samples.reactScreen} lang="ts" title="src/App.tsx" />
        </Show>
        <Code code={samples.dev} lang="bash" title="Start Vite" />
        <p class={prose}>
          Open the URL Vite prints. Edit the name and choose <strong>Reset name</strong>. The
          browser restores the starting value. You didn’t need a click handler for that.
        </p>
      </Section>
      <Section id="studio" title="4. Change the theme and watch it follow">
        <p class={prose}>
          Open Studio from the page and change the primary color. Watch the reset button, then
          switch to dark mode. Save a change you like and look in{" "}
          <code>spin/acme/tokens.json</code>. That’s the file to share with your team. You can
          also run Studio on its own:
        </p>
        <Code code={samples.studioServe} lang="bash" title="Standalone Studio" />
      </Section>
      <Section id="copy" title="5. Add an interactive component">
        <p class={prose}>
          A native select works for a simple list. Say you want richer options without writing
          keyboard navigation yourself: copy Spin’s select example. A <code>.spin</code> file is a
          text file — markup you can edit, plus a small script for behavior. Spin compiles it to a
          web component named with your prefix (<code>&lt;acme-select-basic&gt;</code>), and the
          plugin updates your editor’s types for the new tag.
        </p>
        <Code code={samples.selectCopy} lang="bash" title="Copy the select" />
        <p class={prose}>
          The copy lands in <code>spin/components/select/basic.spin</code> — yours to edit. Import{" "}
          <code>acme-ui/components</code> once in your entry so the tag registers before you
          render. The picker takes a list of items and reports a <code>value-change</code> event;
          its value is an array even for a single choice. Use the first entry to look up the label.
        </p>
        <Show
          when={react()}
          fallback={
            <Code code={samples.vanillaSelectScreen} lang="ts" title="Replace src/main.ts" />
          }
        >
          <Code code={samples.componentsEntry} lang="ts" title="Add at the top of src/main.tsx" />
          <Code code={samples.selectScreen} lang="ts" title="Replace src/App.tsx" />
        </Show>
        <p class={prose}>
          Restart <code>npm run dev</code>. Open the picker and choose Banana. “Current pick:
          Apple.” becomes “Current pick: Banana.” Try it again using the arrow keys and Enter. If
          the picker is missing, check the registration import and the tag prefix first.
        </p>
      </Section>
      <Section id="agent" title="6. Set up your coding agent">
        <p class={prose}>
          Install the project skill so your agent knows Spin’s vocabulary and rules instead of
          guessing:
        </p>
        <Code code={samples.skillInstall} lang="bash" title="Install the Spin skill" />
        <p class={prose}>
          Init also writes an <code>.mcp.json</code> wiring the Spin MCP server, so the agent can
          look up your brand’s real tokens, primitives, and components instead of inventing them:
        </p>
        <Code code={samples.mcpJson} lang="json" title=".mcp.json" />
        <p class={prose}>
          Or hand your agent this prompt and let it do the wiring:
        </p>
        <Code code={samples.agentPrompt} lang="text" title="Prompt for your coding agent" />
      </Section>
      <Section id="build" title="7. Catch a typo before shipping">
        <p class={prose}>
          In the reset button, change <code>primary</code> to <code>primray</code>. Run the
          production build in another terminal.
        </p>
        <Code code={samples.build} lang="bash" title="Check the app" />
        <p class={prose}>
          The build should point you to the invalid button tone. Restore <code>primary</code> and
          run it again. You’ve now checked the same change a teammate or coding agent might make.
        </p>
        <p class={prose}>
          Next, <A href="/docs/components/spin-tutorial">write your own component</A>, explore{" "}
          <A href="/docs/theme/customization">theme files</A> or{" "}
          <A href="/docs/getting-started/paths">try Spin on one route in your app</A>.
        </p>
      </Section>
    </main>
  );
}
