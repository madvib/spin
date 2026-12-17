export const longFormGuide = [
  {
    id: "document",
    title: "Start a document with prose",
    text: `The \`prose\` primitive packages the rules for a long read: reading measure, type, ink, block rhythm, quotations, code, links and media. Import it from your design system’s primitives and apply \`prose()\` to a \`<prose>\` wrapper:

\`\`\`tsx title="src/article.tsx"
import { prose } from "@<your-design-system>/primitives";

export function Article() {
  return (
    <prose class={prose()}>
      <h2>Give the text room to breathe</h2>
      <p>Long-form reading needs a stable measure.</p>
      <blockquote>
        A page is a conversation between what is written and the reader’s
        pace.
        <footer>Editorial note</footer>
      </blockquote>
    </prose>
  );
}
\`\`\`

Replace \`@<your-design-system>\` with your design system’s import name. The wrapper limits its width to 65ch, aligns text to the start edge and sets the body style and ink. Long words wrap inside the measure instead of widening the page. Adjacent top-level blocks sit one spacing step apart, with larger space above headings, and the first and last children sit flush with the wrapper’s edges.`,
  },
  {
    id: "elements",
    title: "Write semantic elements",
    text: `Write headings, paragraphs, lists, quotations, figures and code with their native tags. Inside \`prose\`, each element reads a role from the theme. \`h1\` through \`h6\` step down from display to overline; \`p\` uses body; \`ul\`, \`ol\` and \`li\` use body with markers, indentation and item spacing; \`blockquote\` takes the quote style with muted ink, a leading rule and an optional footer; \`pre\` adds padding, a raised background and horizontal scrolling for long lines; \`figure\` and \`figcaption\` pair a block with its caption; \`dt\` emphasizes its term and \`dd\` indents the detail.

Images, video and canvas/SVG are constrained to the column with automatic height; \`iframe\`, \`embed\` and \`object\` get a bordered, rounded frame. Use the tag that names the content; the theme supplies the visual hierarchy, so heading size follows the heading level you choose.`,
  },
  {
    id: "inline",
    title: "Inline elements keep the surrounding style",
    text: `Inline tags keep the size, family, tracking and line height of the text around them while changing just their role. Inside \`prose\`, \`<a>\` takes \`color.link\` and the theme’s underline thickness and offset, and keeps a focus outline; \`<strong>\` and \`<b>\` use the emphasized weight; \`<code>\` uses the code face and size on a raised chip; \`<small>\`, \`<sub>\` and \`<sup>\` use caption styling; \`<abbr title>\` adds a dotted underline; \`<mark>\` pairs accent and \`color.on-accent\`; \`<ins>\` and \`<del>\` use semantic success and error colors with underline or line-through.

Avoid font-size and weight overrides inside a paragraph. Choose the element that carries the meaning and let the inline role change only what it should.`,
  },
  {
    id: "styles",
    title: "Use named type styles outside prose",
    text: `The \`prose\` column covers long-form reading. For interface text outside it, apply a named **type style** through \`textStyle\` in \`ui()\`. A named style sets family, size, weight, letter spacing and line height together:

\`\`\`ts title="src/section-header.ts"
import { ui } from "@spinjs/spin";

export const pageTitle = ui({ textStyle: "display" });
export const sectionTitle = ui({ textStyle: "title" });
export const bodyCopy = ui({ textStyle: "body" });
export const caption = ui({ textStyle: "caption" });
\`\`\`

Inside \`prose\`, element roles point at those names: \`h1\` uses \`element.h1.type\` (display), \`h2\` uses \`element.h2.type\` (title), down through \`h6\` (overline), while paragraphs, quotations and code use the body, quote and code element roles. Re-point an element’s \`.type\` in Studio or the brand token file when a semantic element should wear another style; see [Typography](/docs/theme/fonts) for comparing styles and [Theme Files](/docs/theme/customization#elements) for the file syntax. [Token Reference](/docs/theme/reference#styles) lists every named style.`,
  },
  {
    id: "lists",
    title: "Keep list markers in documents",
    text: `Inside \`prose\`, \`<ul>\` and \`<ol>\` restore markers, indentation from the spacing scale and space between items; keep them for articles, documentation and steps. Outside a document column, the theme defaults remove list markers, padding and margin. That starting point keeps navigation and controls free of browser bullets.

Lay out a navigation list explicitly and remove markers in \`ui()\`:

\`\`\`ts title="src/nav-list.ts"
import { ui } from "@spinjs/spin";
import { tokens } from "@<your-design-system>/tokens";

export const navList = ui({
  display: "flex",
  flexWrap: "wrap",
  gap: tokens.spacing[4],
  listStyleType: "none",
  margin: 0,
  padding: 0,
});
\`\`\`

For a repeated navigation arrangement, combine the list styling with a [layout pattern](/docs/utilities/patterns) such as \`Row\`. The preview below shows an article list inside \`prose\` beside a navigation row outside it.`,
  },
];
