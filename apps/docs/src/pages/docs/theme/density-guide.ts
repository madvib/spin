import { THEMES_SNIPPETS } from "./themes.snippets.ts";

export const densityGuide = [
  {
    id: "model",
    title: "Change the rhythm without changing the design",
    text: `Dense dashboards, inspector panels and tables often need tighter spacing than marketing pages or forms. A **density facet** is a named set of spacing overrides that you can apply to a container.

The markup stays the same. Padding and gaps that read [spacing tokens](/docs/theme/overview) take their values from the nearest element carrying \`data-spacing\`. Colors, type styles, radii, shadows and motion keep their values.`,
  },
  {
    id: "authoring",
    title: "Define a density facet",
    text: `In a local design system, add a facet file under \`spin/<brand>/themes/\`. The filename before \`.spacing.json\` becomes the attribute value: \`compact.spacing.json\` defines \`data-spacing="compact"\`.

This example tightens several spacing steps and gives cards less padding. Steps you leave out keep the surrounding brand's values.

\`\`\`json title="spin/your-brand/themes/compact.spacing.json"
${THEMES_SNIPPETS.spacingFacet}
\`\`\`

A spacing facet can set spacing steps and padding tokens such as \`card.padding\` and \`alert.padding\`. It cannot set color, type or \`$modes\`. Spin checks the combined scale against the brand that owns the facet, so each step must still increase in order.`,
  },
  {
    id: "apply",
    title: "Apply it where the space should change",
    text: `Put \`data-spacing="compact"\` on a container to tighten that region, or on \`<html>\` to set the density for the page. Remove the attribute to inherit the surrounding scale again. The browser does not fetch another file when you change it; the values are already in the stylesheet.

Density is independent of color and mode. A compact dark panel sets \`data-spacing="compact"\` and \`data-mode="dark"\` on the same element, and a [palette](/docs/theme/facets) attribute composes there too.

Only styles that read spacing tokens or component padding tokens respond to the facet. A fixed width or literal padding value stays the same.`,
  },
];
