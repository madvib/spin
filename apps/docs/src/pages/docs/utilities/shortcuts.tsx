/**
 * Shortcuts: name the utility compositions a project repeats.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { Code, PageHeader, Section, Specimen } from "../../../ui/index.ts";

const BEFORE = `<div class="flex flex-col gap-4 rounded-lg border bg-surface p-4">
  <div class="flex items-center justify-between gap-4">
    <strong>Release pipeline</strong>
    <badge class="badge-success">Ready</badge>
  </div>
  <div class="flex items-center gap-4">
    <button type="button" class="primary">Promote build</button>
    <button type="button">Compare diff</button>
  </div>
</div>`;

const AFTER = `<div class="stack rounded-lg border bg-surface p-4">
  <div class="split">
    <strong>Release pipeline</strong>
    <badge class="badge-success">Ready</badge>
  </div>
  <div class="row">
    <button type="button" class="primary">Promote build</button>
    <button type="button">Compare diff</button>
  </div>
</div>`;

const SHORTCUTS_JSON = `{
  "stack": "flex flex-col gap-4",
  "row": "flex items-center gap-4",
  "split": "flex items-center justify-between gap-4"
}`;

export default function StylingShortcuts(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader
        title="Shortcuts"
        lede="Name the layouts your project repeats."
      />

      <Section id="model" title="A shortcut is still made of atoms">
        <p class="max-w-prose">
          Compose utilities directly while a layout is taking shape. When the
          same arrangement appears across screens, give it a project-owned name.
          The shortcut expands to the same theme-backed utilities; it does not
          create a second styling system.
        </p>
        <div class="my-3 flex flex-col gap-4">
          <Specimen
            title="Before — the arrangement is repeated in every template"
            code={BEFORE}
            preview={
              <div class="flex flex-col gap-4 rounded-lg border bg-surface p-4">
                <div class="flex items-center justify-between gap-4">
                  <strong>Release pipeline</strong>
                  <badge class="badge-success">Ready</badge>
                </div>
                <div class="flex flex-wrap items-center gap-4">
                  <button type="button" class="primary">Promote build</button>
                  <button type="button">Compare diff</button>
                </div>
              </div>
            }
          />
          <Specimen
            title="After — the project names the arrangement"
            code={AFTER}
            preview={
              <div class="stack rounded-lg border bg-surface p-4">
                <div class="split">
                  <strong>Release pipeline</strong>
                  <badge class="badge-success">Ready</badge>
                </div>
                <div class="row flex-wrap">
                  <button type="button" class="primary">Promote build</button>
                  <button type="button">Compare diff</button>
                </div>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="authoring" title="Declare static shortcuts in spin/shortcuts.json">
        <p class="max-w-prose">
          Static class lists belong in <code>spin/shortcuts.json</code>. The build
          and lints read the same file, so a shortcut and every utility inside it
          are checked together.
        </p>
        <div class="my-3">
          <Code
            code={SHORTCUTS_JSON}
            lang="json"
            title="spin/shortcuts.json"
          />
        </div>
        <p class="max-w-prose">
          The bundler <code>shortcuts</code> option is an overlay for
          function-based shortcuts that JSON cannot express. It wins on name
          collisions; ordinary static compositions stay in the JSON file.
        </p>
      </Section>

      <Section id="rules" title="Keep the vocabulary honest">
        <p class="max-w-prose">
          Spin ships no project layout shortcuts. Names such as{" "}
          <code>stack</code>, <code>row</code>, and <code>split</code> exist only
          because the project declares them. An undeclared composition is an
          unknown class, just like a typo.
        </p>
        <p class="max-w-prose">
          Every utility inside a shortcut still spends the theme. If{" "}
          <code>stack</code> contains <code>gap-4</code>, a density or theme change
          that updates <code>spacing.4</code> updates every use of the shortcut.
        </p>
      </Section>

      <p class="max-w-prose text-muted">
        For the atomic vocabulary itself, start with{" "}
        <A href="/docs/utilities/overview">Utility Classes</A>. The complete
        generated list lives in the <A href="/docs/utilities/catalog">Utility Catalog</A>.
      </p>
    </main>
  );
}
