import { PRIMITIVES_SNIPPETS } from "./primitives.snippets.ts";

export const primitiveGuide = [
  {
    id: "model",
    title: "What a primitive gives you",
    text: `A primitive is a typed function that returns class names for the markup you write. Where [ui()](/docs/utilities/overview) lets you choose individual properties, a primitive groups the decisions your design system has already made for a particular control or pattern.

For example, \`button({ tone: "secondary" })\` gives you the button’s typography, padding, colors and focus styles. You still write the \`<button>\`, give it a label and choose what it does.

> **Example:** Choose a different showtime, then press **Reset**. The browser restores the first option because the button has \`type="reset"\` and belongs to the same form as the select. The secondary tone only changes how the button looks.`,
  },
  {
    id: "form",
    title: "Read the calls in the form",
    text: `This example uses Solid’s JSX. Replace \`@<your-design-system>\` with your design system’s import name. The app loads its [stylesheet](/docs/getting-started/install#entry) once, outside the form.

\`\`\`tsx title="Showtime.tsx"
${PRIMITIVES_SNIPPETS.form}
\`\`\`

**One element.** \`field()\` returns a string of classes for the select. You can also use it on an input or a textarea. The wrapping \`<label>\` gives the select its accessible name. The field styles don’t create that association.

**Several parts.** \`card()\` returns an object of class strings called **slots**. Here \`frame.root\` styles the form itself, \`frame.title\` styles the label text and \`frame.footer\` arranges the button. You choose which parts to render. There’s no extra card element around the form.

In React, assign the same strings to \`className\`. In plain JavaScript, assign them to the element’s \`className\` property.`,
  },
  {
    id: "ship",
    title: "Variants and states",
    text: `A **variant** is a choice you pass to a primitive. The form uses \`padding: "compact"\` on the card and \`tone: "secondary"\` on the button. Those options belong to their respective definitions. The [build checks](/docs/tooling/lints) can catch a misspelled tone before you ship.

A **state** describes the element as someone uses it. Tab to the reset button to see its keyboard focus style. To disable it, set the native \`disabled\` attribute. The browser prevents activation and the primitive supplies the disabled appearance.

Browse [the component catalog](/components?kind=primitives) for the built-in options. If your team has customized a primitive, use your editor’s completions or ask your [coding agent](/docs/tooling/mcp) which options your project provides.`,
  },
  {
    id: "adoption",
    title: "When to change the definition",
    text: `If the button needs more space above it in one form, change the [layout](/docs/primitives/using). If the primary color should change across the product, change the [theme](/docs/theme/overview).

If every form needs access to a new button tone, [copy the button definition](/docs/primitives/custom-css) into your design system. Your definition takes precedence over the built-in one. Existing imports stay the same, so keep the variants your app already uses.

For a change in behavior, start with the HTML element. A native select handles a short list of showtimes. If users need to search a long list of venues by typing part of a name, a [component](/docs/components/overview) can handle filtering, keyboard navigation and selection together.`,
  },
];
