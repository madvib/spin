import { THEMES_SNIPPETS } from "./themes.snippets.ts";

export const themeOverview = [
  {
    id: "contract",
    title: "A token names a decision",
    text: `A **theme** is a set of named design decisions, or **tokens**. Some tokens describe a scale, like the third spacing step, \`spacing.3\`. Others describe a purpose, like the color of text on a primary button, \`color.on-primary\`.

Your code refers to the name. For example, Spin’s primary button reads \`color.primary\` for its background and \`color.on-primary\` for its text. Keeping those roles separate lets you put light text on a dark button in one mode and dark text on a light button in another.

When you write a style with [ui()](/docs/utilities/overview), you use the same tokens. The JSON path \`color.on-primary\` becomes \`tokens.color.on_primary\` in TypeScript and \`--color-on-primary\` in the generated CSS.`,
  },
  {
    id: "languages",
    title: "What a brand inherits",
    text: `A **design language** supplies a starting set of values for color, typography, spacing, shape and motion. A **brand** gives your choices a name in your [design system](/docs/getting-started/design-systems). Two brands can start from the same language and override different tokens.

The app selects a brand in \`spin.ts\`. Spin combines the inherited values with the brand’s changes to produce its theme. A **mode** is a variation within that theme, so you don’t need a second brand for dark mode.`,
  },
  {
    id: "authoring",
    title: "Read a brand’s token file",
    text: `When you [open your project in Studio](/docs/getting-started/design-systems#open-your-project-in-studio), you can save the brand’s token changes in \`spin/<brand>/tokens.json\`. You can also edit that file directly. Here’s a brand that starts from Minimal and changes just the link color:

\`\`\`json title="spin/your-brand/tokens.json"
${THEMES_SNIPPETS.linkOverride}
\`\`\`

\`$extends\` names the starting language. The brand inherits Minimal’s spacing, type and other colors. The braces in \`"{color.primary}"\` make it an **alias**: the link follows the primary color rather than storing a copy of its current value.

In light mode the link uses its base \`$value\`. In dark mode \`$modes.dark\` points to \`color.accent\`, so the link uses the **dark** accent. Changing the primary color now affects the link in light mode only.

An override with \`$value\` replaces the whole token, including any inherited mode values. If you leave out \`$modes\` here, the link follows \`color.primary\` in both modes. See [Light & Dark Modes](/docs/theme/modes) for how to switch modes.`,
  },
  {
    id: "axes",
    title: "Change one part of a page",
    text: `Suppose a sidebar needs tighter spacing than the rest of the page. You can keep the same brand and apply an alternate spacing scale to the sidebar. Spin calls a named alternative for spacing or color a **facet**.

- [Density](/docs/theme/density) changes spacing steps. With a compact scale, the same \`tokens.spacing[3]\` can produce a smaller gap.
- An [alternate palette](/docs/theme/facets) changes color roles. If it supplies \`color.primary\`, that value takes precedence over the brand’s primary color in that scope. The palette can have its own light and dark values.

For a design system that includes a spacing scale named \`compact\`, put the attribute on the container:

\`\`\`html
<aside data-spacing="compact">
  <nav>…</nav>
</aside>
\`\`\`

The browser inherits the new spacing values inside the sidebar. The rest of the page keeps its original spacing. The attribute selects values already in the stylesheet; it doesn’t create a scale or shrink arbitrary CSS lengths.

See [Theme Files](/docs/theme/customization) for where to define these choices and the [Token Reference](/docs/theme/reference) for the names available to your styles.`,
  },
];
