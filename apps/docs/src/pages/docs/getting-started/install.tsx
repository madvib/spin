/**
 * Bundler Setup: add the Spin plugin, then choose brand and checked folders in spin.ts.
 */
import { createSignal, For } from "solid-js";
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Code, CodeFrame } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { PropList, type PropEntry } from "@docs/ui/prop-list.tsx";
import { GETTING_STARTED_SNIPPETS } from "./getting-started.snippets.ts";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";

interface BundlerTab {
  readonly id: string;
  readonly name: string;
  readonly file: string;
  readonly code: string;
  readonly note: JSX.Element;
}

const BUNDLERS: readonly BundlerTab[] = [
  {
    id: "vite",
    name: "Vite",
    file: "vite.config.ts",
    code: GETTING_STARTED_SNIPPETS.vite,
    note: (
      <>
        Compiles the theme and utility CSS, builds project components, and mounts Studio during
        local development.
      </>
    ),
  },
  {
    id: "rspack",
    name: "Rspack",
    file: "rspack.config.ts",
    code: GETTING_STARTED_SNIPPETS.rspack,
    note: (
      <>
        Compiles theme styles and project components during Rspack development and production
        builds.
      </>
    ),
  },
  {
    id: "webpack",
    name: "webpack",
    file: "webpack.config.mjs",
    code: GETTING_STARTED_SNIPPETS.webpack,
    note: <>Compiles theme styles and project components during webpack builds.</>,
  },
  {
    id: "rollup",
    name: "Rollup",
    file: "rollup.config.mjs",
    code: GETTING_STARTED_SNIPPETS.rollup,
    note: <>Compiles theme styles and project components in Rollup bundles.</>,
  },
  {
    id: "rolldown",
    name: "Rolldown",
    file: "rolldown.config.ts",
    code: GETTING_STARTED_SNIPPETS.rolldown,
    note: <>Compiles theme styles and project components in Rolldown bundles.</>,
  },
  {
    id: "esbuild",
    name: "esbuild",
    file: "spin.config.ts",
    code: GETTING_STARTED_SNIPPETS.esbuild,
    note: <>Compiles theme styles and project components for esbuild pipelines.</>,
  },
  {
    id: "bun",
    name: "Bun",
    file: "spin.config.ts",
    code: GETTING_STARTED_SNIPPETS.bun,
    note: <>Compiles theme styles and project components for Bun bundler builds.</>,
  },
];

function BundlerPicker(): JSX.Element {
  const list = BUNDLERS;
  const [selectedId, setSelectedId] = createSignal("vite");
  const current = (): BundlerTab => list.find((item) => item.id === selectedId()) ?? list[0]!;
  const buttons: HTMLButtonElement[] = [];

  function onKeyDown(event: KeyboardEvent): void {
    const index = list.findIndex((item) => item.id === selectedId());
    let next: number;
    switch (event.key) {
      case "ArrowRight":
        next = (index + 1) % list.length;
        break;
      case "ArrowLeft":
        next = (index - 1 + list.length) % list.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = list.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    setSelectedId(list[next]!.id);
    buttons[next]?.focus();
  }

  return (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] })}>
      <div
        role="tablist"
        aria-label="Bundler"
        onKeyDown={onKeyDown}
        class={ui({
          display: "flex",
          flexWrap: "wrap",
          gap: tokens.spacing[1],
          borderRadius: tokens.radius.lg,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface_sunken,
          padding: tokens.spacing[1],
        })}
      >
        <For each={list}>
          {(tab, index) => {
            const active = () => selectedId() === tab.id;
            return (
              <button
                type="button"
                role="tab"
                ref={(element) => {
                  buttons[index()] = element;
                }}
                id={`bundler-tab-${tab.id}`}
                aria-controls="bundler-panel"
                aria-selected={active()}
                tabIndex={active() ? 0 : -1}
                onClick={() => setSelectedId(tab.id)}
                class={
                  active()
                    ? cx(
                        button({ tone: "bare" }),
                        ui({
                          borderRadius: tokens.radius.md,
                          paddingInline: tokens.spacing[3],
                          paddingBlock: tokens.spacing[1],
                          textStyle: "caption-emphasized",
                          backgroundColor: tokens.color.surface,
                          color: tokens.color.primary,
                          boxShadow: tokens.shadow.sm,
                          transitionProperty: "colors",
                          transitionDuration: tokens.motion.duration.fast,
                        }),
                      )
                    : cx(
                        button({ tone: "bare" }),
                        ui({
                          borderRadius: tokens.radius.md,
                          paddingInline: tokens.spacing[3],
                          paddingBlock: tokens.spacing[1],
                          textStyle: "caption-emphasized",
                          color: tokens.color.text_muted,
                          transitionProperty: "colors",
                          transitionDuration: tokens.motion.duration.fast,
                          states: { hover: { color: tokens.color.primary } },
                        }),
                      )
                }
              >
                {tab.name}
              </button>
            );
          }}
        </For>
      </div>
      <div id="bundler-panel" role="tabpanel" aria-labelledby={`bundler-tab-${current().id}`}>
        <CodeFrame code={current().code} lang="ts" title={current().file} />
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>{current().note}</p>
      </div>
    </div>
  );
}

const PACKAGE_ITEMS: readonly PropEntry[] = [
  {
    name: "@spinjs/dev",
    badge: "devDependency",
    description:
      "Bundler plugins, theme compiler, visual Studio, CLI, editor LSP, lints, and MCP server.",
  },
  {
    name: "@spinjs/runtime",
    badge: "dependency",
    description:
      "Style functions and interactive controls for React, Solid, Vue, Svelte and plain JavaScript.",
  },
];

export default function Install(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Bundler Setup"
        lede="Set up Spin with your bundler. The initializer normally does this for you."
      />

      <Section id="packages" title="1. Install the two packages">
        <div class={ui({ marginBottom: tokens.spacing[4] })}>
          <Code code={GETTING_STARTED_SNIPPETS.install} lang="bash" title="Terminal" />
        </div>
        <PropList items={PACKAGE_ITEMS} />
      </Section>

      <Section id="wire" title="2. Add Spin to your bundler">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Run <code class={ui({ textStyle: "code" })}>npx spin init</code> in the directory with your
          package.json. If the initializer has already added the plugin, skip the manual config
          below. Otherwise, add the plugin to your existing list and keep your other plugins.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          For Bun or esbuild, init writes <code class={ui({ textStyle: "code" })}>spin.config.ts</code> exporting a{" "}
          <code class={ui({ textStyle: "code" })}>plugins</code> array. Import that array into your build script and pass it to{" "}
          <code class={ui({ textStyle: "code" })}>Bun.build</code> or esbuild's <code class={ui({ textStyle: "code" })}>build</code>, with your own entry points and
          output directory. Init does not create the build script or connect the array to an
          existing one.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The examples below show the Spin plugin, not a complete host build. Your bundler must also
          handle the app's module resolution, TypeScript, and CSS. For example, Rollup needs those
          integrations supplied by the project; Rolldown needs CSS handling and a module type
          configuration appropriate to that handler.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[4] })}>
          <BundlerPicker />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The bundler config only loads the plugin. The choices that change your output — which
          brand is active, which app folders get checked, and where copied components live — are set
          in <code class={ui({ textStyle: "code" })}>spin.ts</code> at the project root.
        </p>
      </Section>

      <Section id="integration" title="3. Choose the brand and checked folders in spin.ts">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A generated project already has this file. <code class={ui({ textStyle: "code" })}>spin.ts</code> sits at the project root
          and names the active brand plus which app files the build checks. For a manual setup,
          select the built-in design system directly:
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={GETTING_STARTED_SNIPPETS.baseIntegration} lang="ts" title="spin.ts" />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Vite, oxlint, ESLint, the language server, Studio, and MCP all read this same{" "}
          <code class={ui({ textStyle: "code" })}>spin.ts</code> file, so you set the brand and folder scope once instead of repeating
          it per tool.
        </p>
      </Section>

      <Section id="entry" title="4. Load the stylesheet">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Add this import once in your app entry for the manual setup above:
        </p>
        <Code code={'import "minimal-ui/styles.css";'} lang="ts" title="App entry" />
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          If you used the initializer, substitute your brand name for <code>minimal</code>. The
          default is <code>default-ui/styles.css</code>. If you supplied <code>--specifier-prefix</code>,
          use that instead of <code>minimal-ui</code>. Start your dev server to generate types for
          these imports. If the editor can’t find them, check that it includes <code>src/spin-components.d.ts</code>.
        </p>
      </Section>
      <Section id="lifecycle" title="Which files should I edit?">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Edit the files that hold your design choices and your app code. Spin rewrites the
          generated files itself, so leave those alone.
        </p>
        <PropList
          items={[
            {
              name: "spin.ts",
              badge: "edit",
              description:
                "Selects the design system and brand, and scopes which app files the build checks.",
            },
            {
              name: "spin/<brand>/tokens.json",
              badge: "edit",
              description:
                "Holds your token overrides. Change design decisions here or use Studio; both write the same source of truth.",
            },
            {
              name: "spin/primitives/",
              badge: "created on copy",
              description:
                "Holds your own definitions for native controls, including any you customize with spin primitive copy.",
            },
            {
              name: "spin/index.ts + manifest.gen.ts",
              badge: "generated",
              description:
                "Assemble the design system and register brand files. Spin refreshes the manifest when the project changes.",
            },
            {
              name: "src/spin-components.d.ts",
              badge: "generated",
              description:
                "Type declarations for the virtual stylesheet and copied project components. Dev and build refresh it.",
            },
            {
              name: ".mcp.json",
              badge: "optional",
              description:
                "Connects coding agents to the project. It does not affect the build or the browser output.",
            },
            {
              name: "spin/components/",
              badge: "created on copy",
              description:
                "Holds copied .spin components. Nothing is added until you ask for a component.",
            },
          ]}
        />
      </Section>

      <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
        See <A href="/docs/tooling/cli">CLI Reference</A> for every flag and plugin option, or{" "}
        <A href="/docs/getting-started/paths">Adopting Spin</A> to bring Spin into an existing
        codebase one layer at a time.
      </p>
    </main>
  );
}
