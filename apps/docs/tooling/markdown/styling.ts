import { PRIMITIVES_SNIPPETS as primitives } from "../../src/pages/docs/primitives/primitives.snippets.ts";
import { LONGFORM_SNIPPETS } from "../../src/pages/docs/theme/long-form.snippets.ts";
import { propertyGroups } from "../../src/pages/docs/utilities/property-groups.ts";

const example = (lang: string, code: string) => `\`\`\`${lang}\n${code}\n\`\`\``;
const imports = `import { ui } from "@spinjs/runtime";
import { tokens } from "acme-ui/tokens";`;

export function buildStylingMarkdown(routePath: string): string | undefined {
  switch (routePath) {
    case "/docs/utilities/overview":
      return [
        "## Give two panels the same style",
        "Use `ui()` from `@spinjs/runtime` and the tokens from your brand. For the quickstart project:",
        example("ts", `${imports}

const panel = ui({
  padding: tokens.spacing[4],
  borderRadius: tokens.radius.md,
  backgroundColor: tokens.color.surface_raised,
});`),
        "Apply `panel` with `class` or `className`. Spin generates CSS from the calls you write. For a style that depends on data, choose between complete calls rather than building a class name from strings.",
        "Combine styles with `cx()` from `@spinjs/runtime`. Use numbers or `rem()` for exact measurements when the property allows them. Use named text styles and theme colors for typography and color.",
        "See [Layout](/docs/utilities/layout), [Surfaces](/docs/utilities/surfaces), [Motion](/docs/utilities/motion), [Patterns](/docs/utilities/patterns) and the [Utility Catalog](/docs/utilities/catalog).",
      ].join("\n\n");
    case "/docs/utilities/layout":
      return [
        "## Start with one column",
        example("ts", `${imports}

const cards = ui({
  display: "grid",
  gap: tokens.spacing[3],
  gridTemplateColumns: { base: 1, sm: 2, lg: 3 },
  maxWidth: tokens.breakpoint.lg,
  marginInline: "auto",
});`),
        "This grid switches to two columns at the small breakpoint and three at the large one. Padding, gaps and margins use the same spacing scale. Apply `data-spacing=\"compact\"` to a container to use its compact spacing scale if your brand has one.",
        "For an anchored menu, give the trigger an `anchorName` and match it with `positionAnchor` on the menu. Set `positionArea` to choose a side. For icons, use `icon` from your brand’s icons module with the appropriate size.",
      ].join("\n\n");
    case "/docs/utilities/surfaces":
      return [
        "## Pair each background with a readable text color",
        example("ts", `${imports}

const selected = ui({
  backgroundColor: tokens.color.primary,
  color: tokens.color.on_primary,
});`),
        "Use `tokens.color.surface` for the page, `tokens.color.surface_raised` for floating panels and `tokens.color.surface_sunken` for recessed areas. Apply `data-mode=\"dark\"` to a container to switch it to dark mode. Opacity affects the entire element; use `mix` with a transparent color to change only the background.",
      ].join("\n\n");
    case "/docs/utilities/motion":
      return [
        "## Use the theme’s timing",
        example("ts", `${imports}

const interactive = ui({
  transitionProperty: "colors",
  transitionDuration: tokens.motion.duration.fast,
  transitionTimingFunction: tokens.motion.easing.standard,
  states: { hover: { backgroundColor: tokens.color.surface_raised } },
});`),
        "Use `animationName` for entrances or ongoing animation. Try the [motion examples](/docs/utilities/motion) and check your screen with reduced motion enabled.",
      ].join("\n\n");
    case "/docs/utilities/catalog":
      return [
        "Use these property names in `ui()` from `@spinjs/runtime`, for example `ui({ padding: tokens.spacing[4] })`.",
        ...propertyGroups.map(({ title, blurb, properties }) =>
          `## ${title}\n\n${blurb}\n\n${properties.map((name) => `\`${name}\``).join(", ")}`,
        ),
      ].join("\n\n");
    case "/docs/theme/long-form":
      return [
        "## Write an article",
        "Import `prose` from `acme-ui/primitives` for the quickstart brand. Apply `prose()` to a `<prose>` wrapper for readable line lengths, spacing, headings, quotations and code blocks.",
        example("html", LONGFORM_SNIPPETS.document),
        "Use the appropriate heading levels for document structure. For a specific text style, use `ui({ textStyle: \"heading\" })`. For lists of navigation links, choose a layout with `ui()` and set `listStyleType` to `none`.",
      ].join("\n\n");
    case "/docs/primitives/overview":
      return [
        "## Give native HTML your theme’s styles",
        "Import your generated stylesheet once in the app entry. Import the primitives where you use them. These examples assume the `acme` brand:",
        example("ts", primitives.appImport),
        example("ts", primitives.typed),
        "Use `button()` for native buttons and `field()` for inputs, selects and textareas. The browser keeps its normal form behavior. Use `ui()` from `@spinjs/runtime` for the layout.",
        example("tsx", primitives.form),
      ].join("\n\n");
    case "/docs/primitives/using":
      return [
        "## Choose an option on a native element",
        "Import `button` and `field` from `acme-ui/primitives` and `icon` from `acme-ui/icons` for the quickstart brand.",
        example("tsx", primitives.markup),
        "For an invalid field, use `aria-invalid` rather than a variant:",
        example("tsx", primitives.validity),
        "Browse [the component catalog](/components?kind=primitives) or list the available primitives:",
        example("bash", primitives.listCmd),
        "To move one button, combine its style with `ui()` using `cx()` from `@spinjs/runtime`.",
        example("tsx", primitives.overrides),
      ].join("\n\n");
    case "/docs/primitives/custom-css":
      return [
        "## Customize one control",
        "If you need a new option on the button itself, copy its definition. Your copy in `spin/primitives/button.primitive.ts` takes precedence over the built-in version.",
        example("bash", primitives.copyCmd),
        "## Write your own primitive",
        "Use `definePrimitive` and write out the styles and variants so the compiler can read them without running your code. Use your theme’s tokens for colors and spacing.",
        example("ts", primitives.customTyped),
      ].join("\n\n");
  }
}
