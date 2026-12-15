import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { GETTING_STARTED_SNIPPETS as samples } from "./getting-started.snippets.ts";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

export default function Quickstart(): JSX.Element {
  const prose = ui({ maxWidth: tokens.prose.measure, textStyle: "body" });
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Quickstart"
        lede="Get Spin working in your project: run init, install two packages, import one stylesheet, and hand it to your coding agent."
      />
      <Section id="init" title="1. Start with spin init">
        <p class={prose}>
          <code>spin init</code> is the easy way in. Interactive init opens a Studio wizard that
          asks three things: which bundler you use (detected from your project), whether your
          design system lives in this app or in its own shared package, and which design language
          to start from. Design languages are starting brands — token files you can replace or
          extend anytime, not a brand you are locked into. The command below makes the same
          choices non-interactively:
        </p>
        <Code code={samples.initAcme} lang="bash" title="Initialize Spin" />
        <p class={prose}>
          The two names do different jobs: <code>--name acme</code> gives you imports like{" "}
          <code>acme-ui/tokens</code>; <code>--prefix acme</code> gives custom elements names like{" "}
          <code>&lt;acme-select-basic&gt;</code>. You don’t install <code>acme-ui</code> — Spin
          provides it from the files init creates.
        </p>
      </Section>
      <Section id="layout" title="2. Package or directory">
        <p class={prose}>
          <strong>Directory</strong> (the default) keeps the design system inside this app, in a{" "}
          <code>spin/</code> folder, imported as <code>acme-ui/…</code>. Choose it for a single
          app. <strong>Package</strong> publishes the design system as its own npm package shared
          across apps, imported by that package’s name. Choose it when several apps must share one
          brand. The generated modules are the same either way; switching later means moving the{" "}
          <code>spin/</code> folder into a package — no screen rewrites.
        </p>
      </Section>
      <Section id="install" title="3. Install the two packages">
        <p class={prose}>
          <strong><code>@spinjs/dev</code></strong> is build-time only: the bundler plugin, the{" "}
          <code>spin</code> CLI, and Studio. It belongs in devDependencies.{" "}
          <strong><code>@spinjs/runtime</code></strong> is the regular dependency your app imports —{" "}
          <code>ui()</code>, primitives, and the component runtime.
        </p>
        <Code code={samples.install} lang="bash" title="Install packages" />
      </Section>
      <Section id="wire" title="4. Wire your bundler and entry">
        <p class={prose}>
          Add the Spin plugin to your bundler config. With Vite it is one line:
        </p>
        <Code code={samples.vite} lang="ts" title="vite.config.ts" />
        <p class={prose}>
          Rollup, Rspack, Webpack, Rolldown, esbuild, and Bun each take the same{" "}
          <code>spin.&lt;bundler&gt;()</code> call —{" "}
          <A href="/docs/getting-started/install">every bundler’s wiring lives on the Install page</A>.
        </p>
        <p class={prose}>
          Init also leaves a <code>spin.ts</code> at the project root; it selects your brand and
          points at the design system. Your tokens live in{" "}
          <code>spin/acme/tokens.json</code> (edit visually in Studio; share the file with your
          team). Import the generated stylesheet once in your entry:
        </p>
        <Code code={'import "acme-ui/styles.css";'} lang="ts" title="App entry" />
        <p class={prose}>
          That one import loads your theme’s variables and layers. Everything else —{" "}
          <code>acme-ui/tokens</code>, <code>acme-ui/primitives</code>,{" "}
          <code>acme-ui/components</code> — resolves from the same generated design system.
        </p>
      </Section>
      <Section id="frameworks" title="5. Works with your framework">
        <p class={prose}>
          React, Vue, Solid, and Svelte have tested integrations — see them running side by side
          in the <A href="/playground">playground</A>. Anything else that renders HTML and custom
          elements (Lit, Marko, Riot, plain JavaScript) works the same way: Spin styles ordinary
          elements, and interactive components register as web components your framework renders
          like any other element. Framework-specific setup, where it differs, lives with each
          framework’s guide, not here.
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
        <p class={prose}>Or hand your agent this prompt and let it do the wiring:</p>
        <Code code={samples.agentPrompt} lang="text" title="Prompt for your coding agent" />
      </Section>
      <Section id="next" title="7. Next steps">
        <p class={prose}>
          With wiring in place, <A href="/docs/components/spin-tutorial">write your first screen and component</A>,
          explore <A href="/docs/theme/customization">theme files</A>, or{" "}
          <A href="/docs/getting-started/paths">adopt Spin on one route</A> if your app already
          has CSS you are not ready to replace.
        </p>
      </Section>
    </main>
  );
}
