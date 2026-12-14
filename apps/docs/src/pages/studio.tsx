/**
 * Studio: the visual workbench for shaping a Spin design system.
 */
import { onCleanup, type JSX } from "solid-js";
import { A } from "@solidjs/router";
import { theme } from "@spinjs/kit";
import { attachStudioSandbox } from "../shell/studio-sandbox.ts";
import { Code } from "@docs/ui/code-frame.tsx";
import { Section } from "@docs/ui/page-header.tsx";
import { GETTING_STARTED_SNIPPETS } from "./docs/getting-started/getting-started.snippets.ts";
import { dvh, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

export default function Studio(): JSX.Element {
  let frame: HTMLIFrameElement | undefined;
  const sandbox = attachStudioSandbox(() => frame, theme);
  onCleanup(() => sandbox.dispose());

  return (
    <main
      class={ui({
        display: "flex",
        height: "full",
        minHeight: 0,
        flexDirection: "column",
        overflowY: "auto",
      })}
    >
      <div
        class={ui({
          marginInline: "auto",
          width: "full",
          maxWidth: tokens.breakpoint.lg,
          paddingInline: tokens.spacing[6],
          paddingTop: tokens.spacing[10],
        })}
      >
        <h1 class={ui({ textStyle: "display" })}>Studio</h1>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          The visual workbench for your design system. Choose a starting design language, shape it
          against real interfaces, validate every decision, and save a contract that developers and
          coding agents can use.
        </p>
        <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
          Studio is the intended surface for designers. You do not need to edit DTCG JSON to begin.
        </p>
      </div>

      <div
        class={ui({
          marginInline: "auto",
          marginTop: tokens.spacing[6],
          width: "full",
          maxWidth: tokens.breakpoint.lg,
          flexShrink: 0,
          paddingInline: tokens.spacing[6],
          paddingBottom: tokens.spacing[6],
        })}
      >
        <iframe
          ref={(node) => {
            frame = node;
          }}
          onLoad={() => sandbox.onLoad()}
          title="Spin Studio interactive sandbox"
          src={`${import.meta.env.BASE_URL}__spin/studio/`}
          class={ui({
            width: "full",
            height: dvh(72),
            borderRadius: tokens.radius.md,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface_raised,
            boxShadow: tokens.shadow.md,
          })}
        />
      </div>

      <div
        class={ui({
          marginInline: "auto",
          width: "full",
          maxWidth: tokens.breakpoint.lg,
          paddingInline: tokens.spacing[6],
          paddingBottom: { base: tokens.spacing[10], md: tokens.spacing[16] },
        })}
      >
        <Section id="workflow" title="Shape the design against real UI">
          <p class={ui({ textStyle: "body" })}>
            Start with a complete design language, then make it yours. Studio renders the actual
            primitives and components that spend the theme, so a color, type, spacing, or motion
            change is visible in context.
          </p>
          <ol class={ui({ maxWidth: tokens.prose.measure })}>
            <li>
              <strong>Create a brand.</strong> Choose a name, a design language, a palette, and
              type.
            </li>
            <li>
              <strong>Edit a concern.</strong> Work in Color, Type, Spacing, Style, Motion, or
              Icons.
            </li>
            <li>
              <strong>Watch the preview.</strong> Edits repaint immediately without touching disk.
            </li>
            <li>
              <strong>Resolve findings.</strong> Contrast, scale, mode, and structure checks explain
              what needs to change.
            </li>
            <li>
              <strong>Save.</strong> The design becomes the token contract your app compiles.
            </li>
          </ol>
        </Section>

        <Section id="launch" title="Open Studio where you work">
          <p class={ui({ textStyle: "body" })}>
            During Vite development, Spin mounts Studio beside your app and injects the launcher
            automatically. Other bundlers—or no bundler at all—can run it standalone:
          </p>
          <Code
            class={ui({ marginTop: tokens.spacing[3] })}
            code={GETTING_STARTED_SNIPPETS.studioServe}
            lang="bash"
          />
          <p class={ui({ textStyle: "body" })}>
            Set <code class={ui({ textStyle: "code" })}>studio: false</code> in <code class={ui({ textStyle: "code" })}>spin.vite(&#123; studio: false &#125;)</code>{" "}
            when you want to disable both the mount and the launcher.
          </p>
        </Section>

        <Section id="map" title="The workbench at a glance">
          <p class={ui({ textStyle: "body" })}>The rail is organized around the project's concerns, not around file formats:</p>
          <ul class={ui({ maxWidth: tokens.prose.measure })}>
            <li>
              <strong>Overview</strong> — the active brand, token groups, component library, and
              diagnostics.
            </li>
            <li>
              <strong>Brand</strong> — identity, parent design language, authored layers, and
              runtime facets.
            </li>
            <li>
              <strong>Tokens</strong> — Color, Type, Spacing, Style, Motion, and Icons.
            </li>
            <li>
              <strong>Components</strong> — live primitives and machine recipes, with project copy
              actions.
            </li>
            <li>
              <strong>Diagnostics</strong> — theme checks and source findings.
            </li>
            <li>
              <strong>Inbox</strong> — annotated UI issues queued for coding agents.
            </li>
            <li>
              <strong>Preferences</strong> — project wiring and Studio behavior.
            </li>
          </ul>
          <p class={ui({ textStyle: "body" })}>
            <strong>Create your brand</strong> lives at <code class={ui({ textStyle: "code" })}>/init</code>. The command palette
            searches routes, themes, modes, components, and tokens behind <kbd>⌘K</kbd>.
          </p>
        </Section>

        <Section id="editing" title="Preview first. Save explicitly.">
          <p class={ui({ textStyle: "body" })}>
            Studio edits an in-memory overlay. The preview repaints immediately; the file on disk
            does not move until you save.
          </p>
          <p class={ui({ textStyle: "body" })}>
            The top bar carries undo, redo, discard, reload, and save. Reload matters when another
            person or process changes the file: Studio refuses to overwrite a document it has not
            re-read.
          </p>
          <p class={ui({ textStyle: "body" })}>
            The underlying files remain ordinary, reviewable project data. For an embedded brand,
            saves land in <code class={ui({ textStyle: "code" })}>spin/&lt;brand&gt;/tokens.json</code> and focused facet files. The{" "}
            <A href="/docs/getting-started/design-systems">Design systems</A> guide explains the
            contract those files form.
          </p>
        </Section>

        <Section id="tokens" title="The token workbenches">
          <p class={ui({ textStyle: "body" })}>Each workbench owns one design concern and shows the result in real components:</p>
          <ul class={ui({ maxWidth: tokens.prose.measure })}>
            <li>
              <strong>Color</strong> — semantic surfaces, action fills, status colors, paired inks,
              modes, and contrast.
            </li>
            <li>
              <strong>Type</strong> — named styles, font faces, and the size, weight, tracking, and
              leading ramps.
            </li>
            <li>
              <strong>Spacing</strong> — the spatial scale and responsive breakpoints.
            </li>
            <li>
              <strong>Style</strong> — radius, elevation, borders, focus, opacity, stacking, and
              gradients.
            </li>
            <li>
              <strong>Motion</strong> — durations, easing curves, and the transitions they produce.
            </li>
            <li>
              <strong>Icons</strong> — the installed collections and the glyphs your project keeps.
            </li>
          </ul>
          <p class={ui({ textStyle: "body" })}>
            The underlying token model is documented in{" "}
            <A href="/docs/theme/overview">Themes &amp; Tokens</A>. Studio is the visual path
            through that same model.
          </p>
        </Section>

        <Section id="components" title="Components are part of the preview">
          <p class={ui({ textStyle: "body" })}>
            The Components area shows primitives and machine components against the active brand. A
            primitive exposes its editable tokens; a machine exposes its recipes and a{" "}
            <strong>Copy to project</strong> action.
          </p>
          <p class={ui({ textStyle: "body" })}>
            The copy is the same <code class={ui({ textStyle: "code" })}>.spin</code> file written by{" "}
            <code class={ui({ textStyle: "code" })}>npx spin component copy</code>. Per-component contracts and examples live in the{" "}
            <A href="/components">component catalog</A>.
          </p>
        </Section>

        <Section id="diagnostics" title="Diagnostics explain the next edit">
          <p class={ui({ textStyle: "body" })}>
            Diagnostics brings theme validation and source lints into one place. Findings are
            grouped by the rule that produced them, so one problem across five files is one problem
            with five instances.
          </p>
          <p class={ui({ textStyle: "body" })}>
            Fixes are applied on demand. The daemon re-reads before it writes, and the page reads
            the project again afterwards. The same page also shows repeated class compositions and
            class lists that can be put in order.
          </p>
        </Section>

        <Section id="agents" title="A growing surface for coding agents">
          <p class={ui({ textStyle: "body" })}>
            Studio already reviews agent-authored brand drafts. When an agent stages a change, the
            top bar shows the affected token paths and the before-and-after values. You can reject
            the draft or approve and save it.
          </p>
          <p class={ui({ textStyle: "body" })}>
            The Inbox carries annotated UI issues into the same workbench. Agent workflows will grow
            here, with the same preview, validation, and explicit-save model as human edits.
          </p>
        </Section>

        <Section id="shared" title="Shared design systems and local forks">
          <p class={ui({ textStyle: "body" })}>
            When an app consumes a design-system package, Studio shows the upstream relationship in
            the top bar. Upstream themes are read-only in the consuming app.
          </p>
          <p class={ui({ textStyle: "body" })}>
            <strong>Save as project theme</strong> creates an explicit local fork. That fork belongs
            to the app and can be edited without changing the shared package. The single{" "}
            <A href="/docs/getting-started/design-systems">Design systems</A> guide covers
            authoring, sharing, extending, and forking.
          </p>
        </Section>
      </div>
    </main>
  );
}
