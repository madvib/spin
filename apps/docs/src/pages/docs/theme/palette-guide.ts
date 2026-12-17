import { THEMES_SNIPPETS } from "./themes.snippets.ts";

export const paletteGuide = [
  {
    id: "model",
    title: "When to use a palette",
    text: `Use an alternate palette when part of your app needs its own colors but should still feel like the rest of the product. Spin calls this a **palette facet**: a named set of overrides for your brand’s [color roles](/docs/theme/palettes).

> **Example:** A theater gives each festival its own ticket color. The seat number, showtime and admission details stay in the same places. Staff can recognize a festival at a glance and still read its name on the ticket.

The ticket background uses \`color.primary\` and the lettering uses \`color.on-primary\`. Switching from Terracotta to Botanical changes what those names mean inside the ticket. The controls outside it keep the page’s colors.`,
  },
  {
    id: "authoring",
    title: "Define the colors that change",
    text: `In a local design system, add a file under \`spin/<brand>/themes/\`. The filename gives the palette its name: \`terracotta.palette.json\` becomes \`terracotta\`. Use your brand’s directory in place of \`your-brand\`.

Here are the two roles the ticket uses from Terracotta:

\`\`\`json title="spin/your-brand/themes/terracotta.palette.json"
${THEMES_SNIPPETS.paletteFacet}
\`\`\`

In light mode the ticket has white lettering on a deep red background. In dark mode the lettering is dark and the background is lighter.

A palette can also change shadows, opacity and focus rings. Leave out any tokens you want to inherit, and keep typography and spacing out of the palette file.`,
  },
  {
    id: "contrast",
    title: "How Spin checks inherited colors",
    text: `When the build loads a palette, Spin combines it with the brand that owns the file and checks the required [contrast pairs](/docs/theme/validation) in each of that brand’s modes. The brand’s own overrides count, even when they came from a different file.

Suppose you set only \`color.primary\` in the ticket palette. Spin checks that background against the brand’s \`color.on-primary\`. A deep red can work with white lettering in light mode and fail with dark lettering in dark mode.

If the build reports \`color.on-primary\` but you can’t find it in the palette, that’s the inherited foreground. You can change the palette’s dark background or give the palette its own foreground, as Terracotta does above. Either fix leaves the rest of the brand alone.`,
  },
  {
    id: "scope",
    title: "Apply the palette to a container",
    text: `The build includes the palette in your design system’s stylesheet. Set \`data-palette\` on the element that should use it. For a ticket that already uses the primary pair, the only change to the markup is the attribute:

\`\`\`html title="src/booking/ticket.html"
<article data-palette="terracotta">
  <h3>Autumn Festival</h3>
  <p>Friday at 8:00 pm · Row C · Seat 12</p>
</article>
\`\`\`

The attribute selects token values. It doesn’t set a background or text color on its own. For a custom ticket, apply this class to the article using your framework’s usual class binding. Replace \`@<your-design-system>\` with your import name.

\`\`\`ts title="src/booking/ticket.ts"
import { ui } from "@spinjs/spin";
import { tokens } from "@<your-design-system>/tokens";

export const ticket = ui({
  backgroundColor: tokens.color.primary,
  color: tokens.color.on_primary,
});
\`\`\`

To switch the whole page, put \`data-palette\` on \`<html>\` instead. Remove the attribute to inherit the surrounding colors again. The name must match a palette in the stylesheet; the browser doesn’t fetch a JSON file when you switch.`,
  },
  {
    id: "modes",
    title: "Keep the reader’s mode",
    text: `A palette and a [mode](/docs/theme/modes) answer different questions. The festival determines which colors to use. The reader’s preference determines whether to use their light or dark values. Leave \`data-mode\` off the ticket to follow the page, or put \`data-mode="dark"\` alongside \`data-palette="terracotta"\` to preview the dark version.

For tighter spacing without changing color, use [Density](/docs/theme/density). If the design needs its own typography, shape and component defaults too, consider a separate [brand](/docs/getting-started/design-systems).`,
  },
];
