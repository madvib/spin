import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { Specimen } from "@docs/ui/specimen.tsx";
import { rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

const columns = `<div class={ui({
  display: "grid",
  gridTemplateColumns: { base: 1, md: 2 },
  gap: tokens.spacing[3],
})}>
  <div class={panel}>Delivery address</div>
  <div class={panel}>Billing address</div>
</div>`;

export default function StylingUtilities(): JSX.Element {
  const panel = ui({
    padding: tokens.spacing[4],
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.surface_raised,
  });
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Styling with ui()"
        lede="Arrange a page with familiar CSS properties and choose colors, spacing and type from your theme."
      />
      <Section id="language" title="Give two panels the same style">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Suppose you have delivery and billing addresses on the same page. You want both panels
          to have matching padding, corners and backgrounds. With the quickstart brand, start here:
        </p>
        <Code code={`import { ui } from "@spinjs/runtime";
import { tokens } from "acme-ui/tokens";

const panel = ui({
  padding: tokens.spacing[4],
  borderRadius: tokens.radius.md,
  backgroundColor: tokens.color.surface_raised,
});`} lang="ts" title="Shared panel style" />
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The result is a class name. Use it on both panels with <code>class</code> or, in React,
          <code> className</code>. Spin generates the CSS when it builds the app. You don’t need
          to maintain a separate stylesheet for the panels.
        </p>
        <Specimen
          title="One column on a phone, two when there’s room"
          code={columns}
          preview={
            <div class={ui({ display: "grid", gridTemplateColumns: { base: 1, md: 2 }, gap: tokens.spacing[3] })}>
              <div class={panel}>Delivery address</div>
              <div class={panel}>Billing address</div>
            </div>
          }
        />
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Narrow the window. The grid starts with one column and switches to two at the theme’s
          <code> md</code> breakpoint. The gap stays the same. To make both panels roomier, change
          the padding in one place.
        </p>
      </Section>
      <Section id="contract" title="What if the style depends on data?">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Write out the choices and let the app pick one. This gives the build both styles to
          check, even when the user hasn’t made a selection yet.
        </p>
        <Code code={`const selected = ui({
  backgroundColor: tokens.color.primary,
  color: tokens.color.on_primary,
});
const available = ui({
  backgroundColor: tokens.color.surface,
  color: tokens.color.text,
});

const option = isSelected ? selected : available;`} lang="ts" title="Choose between complete styles" />
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A string like <code>bg-primary</code> doesn’t generate a style. If you need to combine
          results, import <code>cx</code> from <code>@spinjs/runtime</code> and pass it the class
          names, for example <code>{'cx(button(), ui({ marginTop: tokens.spacing[3] }))'}</code>.
        </p>
      </Section>
      <Section id="measurements" title="When should I use a number?">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Use the theme’s scale for repeated choices. <code>tokens.spacing[4]</code> means step
          four, not four pixels. For an exact measurement, such as the width of a preview, use a
          number where the property accepts it or import <code>rem</code> from <code>@spinjs/runtime</code>.
        </p>
        <Specimen
          title="A preview that fits its container"
          code={`<div class={ui({
  width: rem(13),
  maxWidth: "full",
  padding: tokens.spacing[3],
  backgroundColor: tokens.color.surface_raised,
})}>Address preview</div>`}
          preview={
            <div class={ui({ width: rem(13), maxWidth: "full", padding: tokens.spacing[3], backgroundColor: tokens.color.surface_raised })}>
              Address preview
            </div>
          }
        />
      </Section>
      <Section id="guides" title="Find the property you need">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Search the <A href="/docs/utilities/catalog">Utility Catalog</A> or try the worked
          examples for <A href="/docs/utilities/layout">layout</A>,{" "}
          <A href="/docs/utilities/surfaces">surfaces</A> and <A href="/docs/utilities/motion">motion</A>.
          For arrangements you repeat across pages, try <A href="/docs/utilities/patterns">patterns</A>.
        </p>
      </Section>
    </main>
  );
}
