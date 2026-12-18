import { THEMES_SNIPPETS } from "./themes.snippets.ts";

export const typographyGuide = [
  {
    id: "styles",
    title: "Choose a style for the way people read",
    text: `A field label and a line of help text can be the same size and still need different typography. The label needs to stand out as you scan the form. The help text needs to be easy to read when it wraps.

A **type style** sets the font family, size, weight, letter spacing and line height together. Pass its name to [ui()](/docs/utilities/overview) with \`textStyle\`:

\`\`\`ts title="src/booking/delivery.ts"
import { ui } from "@spinjs/spin";

export const deliveryLabel = ui({ textStyle: "label" });
export const deliveryHint = ui({ textStyle: "body-sm" });
\`\`\`

Use a \`label\` element for the field name and associate the hint with the input using \`aria-describedby\`. The style only changes how the text looks. The same distinction applies to headings: choose the heading level for the document structure, then choose a style for its prominence.`,
  },
  {
    id: "compare",
    title: "Compare styles at the same size",
    text: `In the Minimal design language, three styles share the same size. Compare them using the same words so you can see what else changes.

- \`label\` uses a medium weight, wider letter spacing and a snug line height for short names.
- \`label-regular\` keeps the spacing of a label but uses the weight of body text.
- \`body-sm\` takes its family, weight, letter spacing and line height from \`body\`. It’s a good starting point for compact descriptions and lists of links that can wrap.

If a list feels heavy, try a reading style on the list before changing the weight of every label in the brand. If the two labels look identical, the browser may be using the same available weight for both.`,
  },
  {
    id: "customizing",
    title: "Decide how far a change should reach",
    text: `Open **Type** in [your project’s Studio](/docs/getting-started/design-systems#open-your-project-in-studio). Start with the text you want to change and follow its references:

- **One use.** Change the \`textStyle\` in that part of the template.
- **One kind of element.** In **Elements**, change the style an element uses by default. For example, point \`element.h1.type\` at \`{font.style.title}\` to use the title style for first-level headings without changing the display style elsewhere.
- **Every use of a style.** In **Styles**, edit the named style. Other styles can inherit parts of it. Changing the line height of \`body\` in Minimal also changes \`body-sm\`.
- **A whole family.** In **Faces**, change a family token. Check which styles refer to it first. In Minimal, \`font.style.heading\` uses \`font.family.sans\` directly, so changing \`font.family.heading\` alone won’t change that style.

See [Long-form content](/docs/theme/long-form) for headings and paragraphs together, or the [Token Reference](/docs/theme/reference) for individual style paths.`,
  },
  {
    id: "loading",
    title: "Make a font available to the browser",
    text: `A family token tells the browser which fonts to try, in order. A system stack such as \`system-ui, sans-serif\` uses fonts on the reader’s device. For a webfont, the browser also needs a source for the weights and styles you use.

In Studio’s **Faces** view, you can search the font catalogue and preview a face. Selecting a catalogue font into the library also assigns it to \`font.family.sans\`. That can change several styles at once, including body text if \`font.family.body\` points to \`sans\`.

To use your own file for reading text while keeping the existing interface labels, override \`font.family.body\` instead. This example assumes your app serves the normal, variable-weight Source Serif 4 file at \`/fonts/source-serif-4.woff2\`.

\`\`\`json title="spin/your-brand/tokens.json"
${THEMES_SNIPPETS.webFonts}
\`\`\`

Spin emits an \`@font-face\` rule from the declaration in \`$extensions.spin.fonts\`. The \`body\` family lists that face first, followed by two fallbacks. The weight range describes what the file supports. If you use separate files for regular, bold or italic, declare each with its own weight and style.`,
  },
  {
    id: "verify",
    title: "Check which font actually rendered",
    text: `Inspect a paragraph in the built app. In Chrome DevTools, open **Elements → Computed → Rendered Fonts**. The computed \`font-family\` shows the requested stack. Rendered Fonts shows the faces the browser used for the characters in that paragraph.

For the example above, compare a paragraph with a field label. The paragraph should use Source Serif 4 for Latin text. The label should still use the interface family. If you see a fallback, check the font request in **Network**, then check the file’s weight range, style and character coverage.`,
  },
];
