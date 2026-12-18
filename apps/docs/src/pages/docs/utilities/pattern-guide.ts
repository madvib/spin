export const patternGuide = [
  {
    id: "model",
    title: "Four patterns cover repeated layouts",
    text: `Spin provides four **layout patterns**. Each is a function that takes layout props and returns one class name:

| Pattern | Default layout | Use it for |
| --- | --- | --- |
| \`Stack\` | flex column | Vertical groups |
| \`Row\` | flex row | Horizontal controls; add \`wrap: "wrap"\` to wrap |
| \`Grid\` | grid | Columns and tracks; \`columns: 3\` creates equal tracks |
| \`Box\` | no forced display | A plain container with only the props you pass |

\`Row\`, \`Stack\` and \`Grid\` set \`min-width: 0\` on the container and its direct children so long content can shrink instead of overflowing; \`Stack\` also sets \`min-height: 0\`. Pass \`minWidth\` or \`minHeight\` to override the default.

Patterns return class strings. Apply them with \`class\` or \`className\`, or combine them with \`ui()\` and each other using \`cx()\`:

\`\`\`ts title="src/panel-layout.ts"
import { Box, cx, Grid, Row, Stack, ui } from "@spinjs/spin";
import { tokens } from "@<your-design-system>/tokens";

export const panel = cx(
  Stack({ gap: tokens.spacing[4] }),
  ui({
    padding: tokens.spacing[4],
    borderRadius: tokens.radius.lg,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface,
  }),
);

export const header = Row({
  align: "center",
  justify: "between",
  gap: tokens.spacing[3],
  wrap: "wrap",
});

export const blocks = Grid({
  columns: { base: 1, sm: 2, lg: 3 },
  gap: tokens.spacing[3],
});

export const block = Box({ padding: tokens.spacing[3] });

export const buttonRow = Row({
  align: "center",
  gap: tokens.spacing[2],
  wrap: "wrap",
});
\`\`\`

Replace \`@<your-design-system>\` with your design system’s import name. The preview below uses these classes; the block tiles add their own border and background.`,
  },
  {
    id: "authoring",
    title: "Size and respond with pattern props",
    text: `Props use the same values as \`ui()\`. Spacing and size props take theme tokens such as \`spacing.4\`, helpers such as \`rem()\` or \`pct()\`, or lengths. \`width\` also accepts \`"full"\` and \`"fit"\`, \`maxWidth\` accepts \`"full"\` and \`"none"\`, and \`marginInline\` accepts \`"auto"\`. Numbers in length props are raw pixels; numbers in \`columns\` and \`rows\` count tracks, and track lists accept \`"auto"\`.

Any prop also accepts a responsive map with the same keys as \`ui()\`: \`base\`, a breakpoint such as \`sm\` or \`lg\`, \`max-md\` for below a breakpoint, and \`@md\` or \`@sidebar.lg\` for container queries. [Layout](/docs/utilities/layout) explains how those keys resolve.

\`\`\`ts title="src/grid-layout.ts"
import { Grid, Row, autoFit, rem } from "@spinjs/spin";
import { tokens } from "@<your-design-system>/tokens";

export const buttonRow = Row({
  align: "center",
  gap: { base: tokens.spacing[2], md: tokens.spacing[3] },
  wrap: "wrap",
});

export const cards = Grid({
  columns: autoFit(rem(16)),
  gap: tokens.spacing[3],
});
\`\`\`

\`autoFit(rem(16))\` emits \`repeat(auto-fit, minmax(16rem, 1fr))\`, so the grid fits as many 16rem tracks as the row allows and stretches them to fill it. \`autoFill\` keeps empty tracks in place. A responsive map can change \`gap\`, \`columns\` or \`wrap\` as the viewport or a container crosses a theme breakpoint.`,
  },
  {
    id: "rules",
    title: "One compiled class per arrangement",
    text: `Pattern calls are compiled at build time. The same call in two files—\`Row({ align: "center", gap: tokens.spacing[2] })\`—produces the same class and one shared CSS rule in the \`patterns\` layer. Because token props compile to the theme’s custom properties, a theme edit or a [density](/docs/theme/density) facet updates every use together.

Pattern props must be known at build time, as with \`ui()\`. Use literal objects with tokens, responsive maps or static alternatives; the build reports a dynamic runtime value such as a server-provided \`gap\`. For app-state changes, choose between complete pattern calls.

To name a repeated composite in your project, wrap literal pattern calls in a helper:

\`\`\`ts title="src/layouts.ts"
import { cx, Stack, ui } from "@spinjs/spin";
import { tokens } from "@<your-design-system>/tokens";

export function panelStack() {
  return cx(
    Stack({ gap: tokens.spacing[4] }),
    ui({
      padding: tokens.spacing[4],
      backgroundColor: tokens.color.surface,
    }),
  );
}
\`\`\`

Patterns return ordinary class strings, so they compose with \`cx()\` and \`ui()\`. The \`patterns\` layer sits below \`utilities\`, so when both a pattern and a \`ui()\` class set the same property, the \`ui()\` value wins. For properties a pattern does not cover, add a \`ui()\` class or look one up in the [Utility Catalog](/docs/utilities/catalog). See [Styling with ui()](/docs/utilities/overview) for the full styling model.`,
  },
];
