import { GETTING_STARTED_SNIPPETS } from "../getting-started/getting-started.snippets.ts";
import { THEMES_SNIPPETS } from "./themes.snippets.ts";

export const customizationGuide = [
  {
    id: "layout",
    title: "One brand directory, focused layers",
    text: `The theme files for a local design system live under \`spin/\`. A **brand** is a directory under \`spin/\` and loads when its \`tokens.json\` exists. That file names the starting design language in \`$extends\` and holds the brand’s token overrides and mode values. \`brand.json\` holds brand metadata such as the name, description and icon settings; setup and Studio create it for you.

\`\`\`bash title="Local design system files"
${THEMES_SNIPPETS.brandLayers}
\`\`\`

Optional files sit beside the brand where they belong: a palette or spacing facet under \`themes/\`, a semantic icon map in the brand’s \`icons.json\`, saved glyphs in \`spin/icons/\`, and any local primitives or components under \`spin/primitives/\` and \`spin/components/\`. A \`spin/reference.json\` layer applies to every brand, and each brand’s \`tokens.json\` can override it.

Spin generates \`spin/index.ts\` and \`spin/manifest.gen.ts\` from these source files; don’t edit generated declarations or entries. The app’s \`spin.ts\` imports the local design system and selects one brand. Replace \`your-brand\` with the directory name under \`spin/\`:

\`\`\`ts title="spin.ts"
${GETTING_STARTED_SNIPPETS.baseIntegration}
\`\`\`

If the design system is a [shared package](/docs/getting-started/design-systems#share-the-system-across-apps), the package exposes the generated entry and its own build output; the app imports the package name instead of \`./spin/index.ts\`.`,
  },
  {
    id: "overrides",
    title: "Override only what changes",
    text: `A brand file is a sparse layer over its design language. \`$extends\` names the language; include only the tokens that differ from it. Here a brand extending Minimal changes the link color to follow the brand’s primary color in light mode and its accent color in dark mode:

\`\`\`json title="spin/your-brand/tokens.json"
${THEMES_SNIPPETS.linkOverride}
\`\`\`

A base \`$value\` is used unless a \`$modes\` override for the active mode supplies another value. A value in braces, such as \`"{color.primary}"\`, is an alias: the link follows changes to the primary token instead of holding a copy of its current color. Omitting a token inherits the design language’s value, so a small file stays easy to maintain.

After editing, run \`npx spin brand analyze\` or check the theme in [your project’s Studio](/docs/getting-started/design-systems#open-your-project-in-studio). [Theme Validation](/docs/theme/validation) lists the contrast, scale and mode checks.`,
  },
  {
    id: "mapping",
    title: "Tokens become variables and utilities",
    text: `Import \`tokens\` from your design system’s tokens entry, for example \`@<your-design-system>/tokens\`, replacing \`@<your-design-system>\` with your design system’s import name. The JSON path becomes a TypeScript property and a CSS custom property:

Each token is emitted as a CSS custom property by prefixing \`--\` to its path: \`color.surface-raised\` appears as \`--color-surface-raised\` and \`spacing.4\` as \`--spacing-4\`. In TypeScript, dots stay as property access and hyphens become underscores:

- \`color.primary\` → \`tokens.color.primary\`
- \`color.surface-raised\` → \`tokens.color.surface_raised\`
- \`spacing.4\` → \`tokens.spacing[4]\`
- \`radius.md\` → \`tokens.radius.md\`
- \`shadow.md\` → \`tokens.shadow.md\`

Because every use reads the emitted variable, a theme, brand or mode change updates the page without touching component code. Named type styles are composite groups; apply one with \`textStyle: "heading"\` and browse the [Token Reference](/docs/theme/reference) for every path.`,
  },
  {
    id: "elements",
    title: "Change an element without changing the scale",
    text: `Global scales keep the product coherent. Per-element tokens handle exceptions without changing those scales: a card that needs more padding, a badge with a sharper edge, or a checkbox with a different depth. The code cards below show complete brand files extending Minimal; add only the blocks you need to your own \`tokens.json\`, keeping its \`$extends\` and other overrides.

\`\`\`json title="spin/your-brand/tokens.json"
${THEMES_SNIPPETS.elementOverride}
\`\`\`

Typography follows the same rule. An element’s \`.type\` points at a named type style by default; re-point it when that element should wear another style. Here first-level headings use the title style instead of display, and quotations use the body style:

\`\`\`json title="spin/your-brand/tokens.json"
${THEMES_SNIPPETS.typeAlias}
\`\`\`

The [Typography](/docs/theme/fonts) guide compares the named styles, and [Token Reference](/docs/theme/reference#element-tokens) lists the per-element paths.`,
  },
  {
    id: "facets",
    title: "Keep variations in their own files",
    text: `A **facet** changes one axis and inherits the rest. Put palette facets at \`spin/<brand>/themes/*.palette.json\` and spacing facets at \`spin/<brand>/themes/*.spacing.json\`. A facet placed directly in \`spin/\` is shared by every brand. Palette and spacing files retain their own light and dark values and apply through the matching \`data-palette\` or \`data-spacing\` attribute.

See [Alternate Palettes](/docs/theme/facets) and [Density](/docs/theme/density) for the file shapes and usage. The full token and per-element catalog lives in [Token Reference](/docs/theme/reference).`,
  },
];
