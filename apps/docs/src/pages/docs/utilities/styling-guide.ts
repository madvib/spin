export const stylingGuide = [
  {
    id: "language",
    title: "Style an element",
    text: `Use \`ui()\` for styles that belong to a page or layout. It takes an object of CSS properties and returns a string of class names. Put that string on the element’s \`class\` attribute or, in React, its \`className\` prop.

For example, give the delivery and billing addresses in a form the same padding, corners and background. Replace \`@<your-design-system>\` with your design system’s import name:

\`\`\`ts title="src/addresses.ts"
import { ui } from "@spinjs/spin";
import { tokens } from "@<your-design-system>/tokens";

export const panel = ui({
  padding: tokens.spacing[4],
  borderRadius: tokens.radius.md,
  backgroundColor: tokens.color.surface_raised,
});
\`\`\`

Apply \`panel\` to both address sections. The [build plugin](/docs/getting-started/install) generates a CSS rule for each declaration. If another layout uses the same padding, it shares that rule. The browser gets the value of spacing step four from the [theme](/docs/theme/overview).`,
  },
  {
    id: "contract",
    title: "What can change at runtime?",
    text: `The browser can respond to the viewport, and your app can respond to user choices. Spin needs to know the possible styles at build time, but it doesn’t need to know which one will be active.

Use \`addressGrid(compact)\` on the container around the two panels. Resize the window to change the number of columns. Toggle **Compact spacing** to change the gap.`,
    example: {
      title: "Address layout",
      code: `export function addressGrid(compact: boolean) {
  return ui({
    display: "grid",
    gridTemplateColumns: { base: 1, md: 2 },
    gap: compact ? tokens.spacing[2] : tokens.spacing[6],
  });
}`,
    },
  },
  {
    id: "conditions",
    title: "Choose the right condition",
    text: `**Viewport width.** The grid starts with one column. At the theme’s \`md\` breakpoint and above, a media query switches it to two. The browser handles resizing without calling \`addressGrid\` again.

**Browser state.** For a condition like hover or keyboard focus, use \`states\`. For example, \`ui({ states: { hover: { textDecorationLine: "underline" } } })\` underlines a link on hover without a pointer event handler.

**Application state.** When the spacing preference changes, call \`addressGrid\` with the new boolean. Both spacing steps appear in the source, so Spin can generate both rules. If several properties change together, choose between two complete \`ui()\` calls instead.

Passing an arbitrary value from a server response, such as \`ui({ gap: settings.gap })\`, gives the build no list of possible gaps. The default production build [reports a dynamic value](/docs/tooling/lints). Map the setting to a choice your design system supports.`,
  },
  {
    id: "measurements",
    title: "Choose a token, a keyword or a measurement",
    text: `The property determines what a value means. In the grid, \`2\` counts columns, while \`tokens.spacing[2]\` selects a spacing step. For a specific width, import \`rem\` from \`@spinjs/spin\`. Here the preview is 13rem wide unless its container is narrower. The keyword \`"full"\` sets the maximum width to 100%.`,
    example: {
      title: "Width limited by the container",
      code: `const preview = ui({
  width: rem(13),
  maxWidth: "full",
  padding: tokens.spacing[3],
  backgroundColor: tokens.color.surface_raised,
});`,
    },
  },
  {
    id: "guides",
    title: "Combine styles without competing rules",
    text: `Use a [primitive](/docs/primitives/overview) for the control itself and \`ui()\` for its placement. For example, add space above a button on this form without changing other buttons:

\`\`\`ts
import { cx, ui } from "@spinjs/spin";
import { button } from "@<your-design-system>/primitives";
import { tokens } from "@<your-design-system>/tokens";

const saveButton = cx(
  button({ tone: "primary" }),
  ui({ marginTop: tokens.spacing[3] }),
);
\`\`\`

\`cx()\` joins class names. It doesn’t merge style objects or make the last argument win. If two calls set the same property under the same conditions, the CSS cascade decides which applies. Choose the value in one place instead.

For recurring layouts, see [Patterns](/docs/utilities/patterns). Look up a property in the [Utility Catalog](/docs/utilities/catalog) or explore [Layout](/docs/utilities/layout), [Surfaces](/docs/utilities/surfaces) and [Motion](/docs/utilities/motion).`,
  },
  {
    id: "live-preview",
    title: "Inspect a complete example",
    text: `In the [Playground](/playground) example, the app supplies the rollout count. The native progress element displays it. Look for \`ui()\` on the surrounding layout and \`progress()\` on the control. The example imports its design system as \`playground-ui\`; use your own import name in your app.`,
  },
];
