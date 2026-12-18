const SCALE_SNIPPET = `import { ui } from "@spinjs/spin";
import { tokens } from "@<your-design-system>/tokens";

export const panel = ui({
  display: "grid",
  gap: tokens.spacing[3],
  padding: tokens.spacing[4],
  maxWidth: tokens.breakpoint.lg,
});`;

const RESPONSIVE_SNIPPET = `import { ui } from "@spinjs/spin";
import { tokens } from "@<your-design-system>/tokens";

export const shell = ui({
  width: "full",
  maxWidth: tokens.breakpoint.lg,
  marginInline: "auto",
  padding: tokens.spacing[4],
});

export const regions = ui({
  display: "grid",
  gridTemplateColumns: { base: 1, sm: 2, lg: 3 },
  gap: tokens.spacing[3],
});`;

const ANCHOR_SNIPPET = `import { cx, ui } from "@spinjs/spin";
import { button } from "@<your-design-system>/primitives";
import { tokens } from "@<your-design-system>/tokens";

const trigger = cx(
  button({ tone: "secondary", size: "sm" }),
  ui({ position: "relative", anchorName: "--release-menu" }),
);

const panel = ui({
  position: "absolute",
  positionAnchor: "--release-menu",
  positionArea: "bottom span-right",
  zIndex: tokens.z_index.dropdown,
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  padding: tokens.spacing[3],
  boxShadow: tokens.shadow.lg,
});

export function ReleaseMenu() {
  return (
    <div class={ui({ position: "relative", isolation: "isolate" })}>
      <button type="button" class={trigger}>Release targets</button>
      <div class={panel}>Menu</div>
    </div>
  );
}`;

const ICON_SNIPPET = `import { icon } from "@<your-design-system>/icons";

export function CalendarMark() {
  return (
    <span class={icon("calendar", { size: "sm" })} aria-hidden="true" />
  );
}`;

const BARE_SNIPPET = `import { cx, ui } from "@spinjs/spin";
import { button } from "@<your-design-system>/primitives";
import { tokens } from "@<your-design-system>/tokens";

export const paletteTrigger = cx(
  button({ tone: "bare" }),
  ui({
    display: "inline-flex",
    alignItems: "center",
    gap: tokens.spacing[2],
    borderRadius: tokens.radius.md,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface,
    color: tokens.color.text,
    paddingInline: tokens.spacing[3],
    paddingBlock: tokens.spacing[1],
  }),
);`;

export const layoutGuide = [
  {
    id: "scale",
    title: "Start with the spacing scale",
    text: `Spacing tokens are the vocabulary for layout. Padding, gaps, margins, sizes and insets all read the same steps, so panels align with each other and follow a theme or density change together. Replace \`@<your-design-system>\` with your design system's import name.

\`\`\`ts title="src/layout.ts"
${SCALE_SNIPPET}
\`\`\`

A number in a layout property means what that property defines: \`gridTemplateColumns\` counts columns while \`gap\` reads a length. For a size outside the token scale use a helper from \`@spinjs/spin\` such as \`rem()\` or \`pct()\`, or a keyword such as \`"full"\`. A [density facet](/docs/theme/density) swaps the spacing steps for a region without changing color, type or shape.`,
  },
  {
    id: "responsive",
    title: "Respond at breakpoints",
    text: `Responsive maps choose a value by width. \`base\` applies at every width; a breakpoint key such as \`sm\` or \`lg\` adds a rule at that width, and \`max-md\` applies below \`md\`. The widths come from your theme's \`breakpoint\` tokens.

\`\`\`ts title="src/edge-layout.ts"
${RESPONSIVE_SNIPPET}
\`\`\`

The regions grid starts with one column, becomes two at \`sm\`, and three at \`lg\`. The shell caps its width at the large breakpoint and centers with \`marginInline: "auto"\`. Resize the browser window to see it change.

A component can respond to its own container instead of the viewport. Set \`containerType: "inline-size"\` on a parent and prefix the responsive keys with \`@\`: \`"@sm"\` queries the nearest container, and \`"@sidebar.lg"\` queries a container named \`sidebar\` with \`containerName\`.`,
  },
  {
    id: "anchors",
    title: "Anchor a panel to its trigger",
    text: `CSS anchor positioning keeps a panel attached to the control that opens it. Give the trigger an \`anchorName\` and point the panel at it with \`positionAnchor\`. The panel must be positioned—\`position: "absolute"\` or \`"fixed"\`—for the anchor placement to apply. \`positionArea\` chooses a side, and \`zIndex\` uses the theme's stacking steps. Replace \`@<your-design-system>\` with your design system's import name.

\`\`\`tsx title="src/release-menu.tsx"
${ANCHOR_SNIPPET}
\`\`\`

The wrapper creates a local stacking context with \`isolation: "isolate"\`. \`positionArea: "bottom span-right"\` puts the panel below the trigger and lets it span right; \`"top"\` puts it above. Anchor positioning is a CSS feature, not a JavaScript overlay: if a browser does not support it, the absolute panel falls back to its static position. Mount the panel only while it is open.`,
  },
  {
    id: "icons",
    title: "Size icons from the icon scale",
    text: `Icons come from your design system's \`/icons\` module. A semantic name maps to the brand's icon set and \`size\` selects a step from the theme's \`icon\` scale: \`sm\`, \`md\` (the default) or \`lg\`. Glyphs use \`currentColor\`, so they take the text color around them.

\`\`\`tsx title="src/calendar-icon.tsx"
${ICON_SNIPPET}
\`\`\`

Replace \`@<your-design-system>\` and choose a name mapped in your brand's \`icons.json\`; generated types in your editor list the valid names. Add \`aria-hidden="true"\` to decorative icons. For an icon-only control, put an accessible label on the button instead.`,
  },
  {
    id: "bare",
    title: "Use ghost or bare controls for custom chrome",
    text: `\`button({ tone: "ghost" })\` keeps the button's layout, minimum height, padding and focus ring, while clearing its resting fill, visible border and shadow. Use it for a quiet action that still belongs to the button family.

\`button({ tone: "bare" })\` strips the button's paint and spacing as well, for a trigger whose shape you supply. Replace \`@<your-design-system>\` with your design system's import name.

\`\`\`ts title="src/palette-trigger.ts"
${BARE_SNIPPET}
\`\`\`

\`cx\` joins class names; it does not merge declarations, so keep your \`ui()\` properties from fighting the primitive unless you intend the replacement. Pair any custom background with its matching text token and keep keyboard focus visible. If the trigger has no visible label, give it an \`aria-label\`.

For repeated arrangements, see [Patterns](/docs/utilities/patterns). Look up individual properties in the [Utility Catalog](/docs/utilities/catalog).`,
  },
];
