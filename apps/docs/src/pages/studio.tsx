/**
 * Studio: the visual workbench for shaping a Spin design system.
 */
import { onCleanup, type JSX } from "solid-js";
import { A } from "@solidjs/router";
import { theme } from "@spinjs/kit";
import { attachStudioSandbox } from "../shell/studio-sandbox.ts";
import { Code, Section } from "../ui/index.ts";
import { GETTING_STARTED_SNIPPETS } from "./docs/getting-started/getting-started.snippets.ts";

export default function Studio(): JSX.Element {
  let frame: HTMLIFrameElement | undefined;
  const sandbox = attachStudioSandbox(() => frame, theme);
  onCleanup(() => sandbox.dispose());

  return (
    <main class="flex h-full min-h-0 flex-col overflow-y-auto">
      <div class="mx-auto w-full max-w-screen-lg px-6 pt-10">
        <h1>Studio</h1>
        <p class="max-w-prose text-muted">
          The visual workbench for your design system. Choose a starting design
          language, shape it against real interfaces, validate every decision,
          and save a contract that developers and coding agents can use.
        </p>
        <p class="max-w-prose text-muted">
          Studio is the intended surface for designers. You do not need to edit
          DTCG JSON to begin.
        </p>
      </div>

      <div class="mx-auto mt-6 w-full max-w-screen-lg shrink-0 px-6 pb-6">
        <iframe
          ref={(node) => { frame = node; }}
          onLoad={() => sandbox.onLoad()}
          title="Spin Studio interactive sandbox"
          src={`${import.meta.env.BASE_URL}__spin/studio/`}
          class="h-[72dvh] w-full rounded-md border bg-surface-raised shadow-md"
        />
      </div>

      <div class="mx-auto w-full max-w-screen-lg px-6 pb-10 md:pb-16">
        <Section id="workflow" title="Shape the design against real UI">
          <p>
            Start with a complete design language, then make it yours. Studio
            renders the actual primitives and components that spend the theme, so
            a color, type, spacing, or motion change is visible in context.
          </p>
          <ol class="max-w-prose">
            <li><strong>Create a brand.</strong> Choose a name, a design language, a palette, and type.</li>
            <li><strong>Edit a concern.</strong> Work in Color, Type, Spacing, Style, Motion, or Icons.</li>
            <li><strong>Watch the preview.</strong> Edits repaint immediately without touching disk.</li>
            <li><strong>Resolve findings.</strong> Contrast, scale, mode, and structure checks explain what needs to change.</li>
            <li><strong>Save.</strong> The design becomes the token contract your app compiles.</li>
          </ol>
        </Section>

        <Section id="launch" title="Open Studio where you work">
          <p>
            During Vite development, Spin mounts Studio beside your app and
            injects the launcher automatically. Other bundlers—or no bundler at
            all—can run it standalone:
          </p>
          <Code class="mt-3" code={GETTING_STARTED_SNIPPETS.studioServe} lang="bash" />
          <p>
            Set <code>studio: false</code> in <code>spin.vite(&#123; studio: false &#125;)</code>{" "}
            when you want to disable both the mount and the launcher.
          </p>
        </Section>

        <Section id="map" title="The workbench at a glance">
          <p>
            The rail is organized around the project's concerns, not around file
            formats:
          </p>
          <ul class="max-w-prose">
            <li><strong>Overview</strong> — the active brand, token groups, component library, and diagnostics.</li>
            <li><strong>Brand</strong> — identity, parent design language, authored layers, and runtime facets.</li>
            <li><strong>Tokens</strong> — Color, Type, Spacing, Style, Motion, and Icons.</li>
            <li><strong>Components</strong> — live primitives and machine recipes, with project copy actions.</li>
            <li><strong>Diagnostics</strong> — theme checks, source findings, repeated compositions, and class order.</li>
            <li><strong>Inbox</strong> — annotated UI issues queued for coding agents.</li>
            <li><strong>Preferences</strong> — project wiring and Studio behavior.</li>
          </ul>
          <p>
            <strong>Create your brand</strong> lives at <code>/init</code>. The
            command palette searches routes, themes, modes, components, and
            tokens behind <kbd>⌘K</kbd>.
          </p>
        </Section>

        <Section id="editing" title="Preview first. Save explicitly.">
          <p>
            Studio edits an in-memory overlay. The preview repaints immediately;
            the file on disk does not move until you save.
          </p>
          <p>
            The top bar carries undo, redo, discard, reload, and save. Reload
            matters when another person or process changes the file: Studio
            refuses to overwrite a document it has not re-read.
          </p>
          <p>
            The underlying files remain ordinary, reviewable project data. For an
            embedded brand, saves land in{" "}
            <code>spin/&lt;brand&gt;/tokens.json</code> and focused facet files. The{" "}
            <A href="/docs/getting-started/design-systems">Design systems</A>{" "}
            guide explains the contract those files form.
          </p>
        </Section>

        <Section id="tokens" title="The token workbenches">
          <p>
            Each workbench owns one design concern and shows the result in real
            components:
          </p>
          <ul class="max-w-prose">
            <li><strong>Color</strong> — semantic surfaces, action fills, status colors, paired inks, modes, and contrast.</li>
            <li><strong>Type</strong> — named styles, font faces, and the size, weight, tracking, and leading ramps.</li>
            <li><strong>Spacing</strong> — the spatial scale and responsive breakpoints.</li>
            <li><strong>Style</strong> — radius, elevation, borders, focus, opacity, stacking, and gradients.</li>
            <li><strong>Motion</strong> — durations, easing curves, and the transitions they produce.</li>
            <li><strong>Icons</strong> — the installed collections and the glyphs your project keeps.</li>
          </ul>
          <p>
            The underlying token model is documented in{" "}
            <A href="/docs/theme/overview">Themes &amp; Tokens</A>. Studio is the
            visual path through that same model.
          </p>
        </Section>

        <Section id="components" title="Components are part of the preview">
          <p>
            The Components area shows primitives and machine components against
            the active brand. A primitive exposes its editable tokens; a machine
            exposes its recipes and a <strong>Copy to project</strong> action.
          </p>
          <p>
            The copy is the same <code>.spin</code> file written by{" "}
            <code>npx spin component copy</code>. Per-component contracts and
            examples live in the <A href="/components">component catalog</A>.
          </p>
        </Section>

        <Section id="diagnostics" title="Diagnostics explain the next edit">
          <p>
            Diagnostics brings theme validation and source lints into one place.
            Findings are grouped by the rule that produced them, so one problem
            across five files is one problem with five instances.
          </p>
          <p>
            Fixes are applied on demand. The daemon re-reads before it writes, and
            the page reads the project again afterwards. The same page also shows
            repeated class compositions and class lists that can be put in order.
          </p>
        </Section>

        <Section id="agents" title="A growing surface for coding agents">
          <p>
            Studio already reviews agent-authored brand drafts. When an agent
            stages a change, the top bar shows the affected token paths and the
            before-and-after values. You can reject the draft or approve and save
            it.
          </p>
          <p>
            The Inbox carries annotated UI issues into the same workbench. Agent
            workflows will grow here, with the same preview, validation, and
            explicit-save model as human edits.
          </p>
        </Section>

        <Section id="shared" title="Shared design systems and local forks">
          <p>
            When an app consumes a design-system package, Studio shows the
            upstream relationship in the top bar. Upstream themes are read-only in
            the consuming app.
          </p>
          <p>
            <strong>Save as project theme</strong> creates an explicit local fork.
            That fork belongs to the app and can be edited without changing the
            shared package. The single{" "}
            <A href="/docs/getting-started/design-systems">Design systems</A>{" "}
            guide covers authoring, sharing, extending, and forking.
          </p>
        </Section>
      </div>
    </main>
  );
}
