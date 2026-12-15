/**
 * Patterns: name the layouts a project repeats.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { Specimen } from "@docs/ui/specimen.tsx";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { badge, button } from "minimal-ui/primitives";
import { Row, Stack } from "@spinjs/runtime";

const BEFORE = `<div class={ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[4],
})}>
  <div class={ui({
    display: "flex",
    alignItems: "center",
    justifyContent: "between",
    gap: tokens.spacing[4],
  })}>
    <strong>Release pipeline</strong>
    <badge class={badge({ tone: "success" })}>Ready</badge>
  </div>
  <div class={ui({
    display: "flex",
    alignItems: "center",
    gap: tokens.spacing[4],
  })}>
    <button type="button" class={button({ tone: "primary" })}>Promote build</button>
    <button type="button" class={button({})}>Compare diff</button>
  </div>
</div>`;

const AFTER = `<div class={cx(Stack({ gap: tokens.spacing[4] }), ui({
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  padding: tokens.spacing[4],
}))}>
  <div class={Row({ align: "center", justify: "between", gap: tokens.spacing[4] })}>
    <strong>Release pipeline</strong>
    <badge class={badge({ tone: "success" })}>Ready</badge>
  </div>
  <div class={Row({ align: "center", gap: tokens.spacing[4] })}>
    <button type="button" class={button({ tone: "primary" })}>Promote build</button>
    <button type="button" class={button({})}>Compare diff</button>
  </div>
</div>`;

const PATTERNS_TABLE = `Stack({ gap })          column of items with a gap
Row({ align, gap })    centered row with a gap (wrap: "wrap" for clusters)
Box({ display, ... })  one box: display, alignment, gap, padding, width
Grid({ columns, gap }) columns of items with a gap`;

export default function StylingPatterns(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Patterns"
        lede="Four named layouts for the arrangements a project repeats."
      />

      <Section id="model" title="Put actions side by side">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          You can arrange a panel with <code>ui()</code> alone. When several panels have the same
          layout, try <code>Stack</code> for the vertical arrangement and <code>Row</code> for the
          buttons. Compare the two examples below.
        </p>
        <div
          class={ui({
            marginBlock: tokens.spacing[3],
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[4],
          })}
        >
          <Specimen
            title="Before — the arrangement is repeated in every template"
            code={BEFORE}
            preview={
              <div
                class={ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[4],
                  borderRadius: tokens.radius.lg,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface,
                  padding: tokens.spacing[4],
                })}
              >
                <div
                  class={ui({
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "between",
                    gap: tokens.spacing[4],
                  })}
                >
                  <strong>Release pipeline</strong>
                  <badge class={badge({ tone: "success" })}>Ready</badge>
                </div>
                <div
                  class={ui({
                    display: "flex",
                    alignItems: "center",
                    gap: tokens.spacing[4],
                    flexWrap: "wrap",
                  })}
                >
                  <button type="button" class={button({ tone: "primary" })}>
                    Promote build
                  </button>
                  <button type="button" class={button({})}>Compare diff</button>
                </div>
              </div>
            }
          />
          <Specimen
            title="After — the project names the arrangement"
            code={AFTER}
            preview={
              <div
                class={cx(
                  Stack({ gap: tokens.spacing[4] }),
                  ui({
                    borderRadius: tokens.radius.lg,
                    borderWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                    backgroundColor: tokens.color.surface,
                    padding: tokens.spacing[4],
                  }),
                )}
              >
                <div class={Row({ align: "center", justify: "between", gap: tokens.spacing[4] })}>
                  <strong>Release pipeline</strong>
                  <badge class={badge({ tone: "success" })}>Ready</badge>
                </div>
                <div class={Row({ align: "center", gap: tokens.spacing[4] })}>
                  <button type="button" class={button({ tone: "primary" })}>
                    Promote build
                  </button>
                  <button type="button" class={button({})}>Compare diff</button>
                </div>
              </div>
            }
          />
        </div>
      </Section>

      <Section id="authoring" title="Choose a layout">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Import <code>Stack</code>, <code>Row</code>, <code>Box</code> and <code>Grid</code> from
          <code> @spinjs/runtime</code>. To add another style, combine the pattern with a
          <code> ui()</code> call using <code>cx()</code>.
        </p>
        <div class={ui({ marginBlock: tokens.spacing[3] })}>
          <Code code={PATTERNS_TABLE} lang="text" title="patterns" />
        </div>
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Props take theme tokens, responsive maps, and the same keywords the utilities spell. A{" "}
          <code class={ui({ textStyle: "code" })}>gap</code> of <code class={ui({ textStyle: "code" })}>tokens.spacing[4]</code> is the theme's fourth spacing step, not
          four pixels.
        </p>
      </Section>

      <Section id="rules" title="Adjust spacing across panels">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          If a <code>Stack</code> uses{" "}
          <code class={ui({ textStyle: "code" })}>tokens.spacing[4]</code>, a density or theme change that updates{" "}
          <code class={ui({ textStyle: "code" })}>spacing.4</code> updates every use of the pattern.
        </p>
      </Section>

      <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>
        For individual styles, start with{" "}
        <A href="/docs/utilities/overview">Styling with ui()</A>. Look up a property in
        the <A href="/docs/utilities/catalog">Utility Catalog</A>.
      </p>
    </main>
  );
}
