import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { designLanguages, parseTokens } from "@spinjs/theme";
import { animationContract, describeCatalog, SECTIONS, utilitiesFor } from "@spinjs/preset";
import { readProjectShortcutsFile } from "../../../../packages/server/src/project/index.ts";
import { PRIMITIVES_SNIPPETS } from "../../src/pages/docs/primitives/primitives.snippets.ts";
import { LONGFORM_SNIPPETS } from "../../src/pages/docs/theme/long-form.snippets.ts";

const DOCS_ROOT = resolve(import.meta.dirname, "../..");
const docsShortcuts = readProjectShortcutsFile(resolve(DOCS_ROOT, "spin")).shortcuts;

export function buildStylingMarkdown(routePath: string): string | undefined {
  if (routePath === "/docs/utilities/overview") {
    return [
      "## Familiar to write. Constrained by design.",
      "",
      "Spin uses Tailwind-style utility syntax because it is one of the most familiar interfaces in coding-agent training data. Humans and agents can compose layouts, spacing, surfaces, and responsive behavior without learning a new API for every screen.",
      "",
      "The difference from raw CSS is the contract. Every utility resolves through the theme, and the production build rejects classes that cannot produce CSS.",
      "",
      "Utilities read values from the design system rather than defining a second one. Start with [Design systems](/docs/getting-started/design-systems) for the model.",
      "",
      "## Every class must resolve to CSS",
      "",
      "`p-4` uses `spacing.4`; `bg-surface-raised` uses `color.surface-raised`; `rounded-md` uses `radius.md`. A typo or off-theme value becomes a build finding with the file, class, and nearest valid replacement.",
      "",
      "## Decisions come from tokens. Measurements can be local.",
      "",
      "Use the scale first. Bracketed numbers such as `w-[13rem]` and `top-[3px]` exist for one-off geometry. Bracketed colors and font sizes do not resolve because they make a design decision without telling the theme.",
      "",
      "Continue with [Layout](/docs/utilities/layout), [Surfaces](/docs/utilities/surfaces), [Motion](/docs/utilities/motion), and [Shortcuts](/docs/utilities/shortcuts). The generated list of every utility lives in the [Utility Catalog](/docs/utilities/catalog).",
    ].join("\n");
  }
  if (routePath === "/docs/utilities/shortcuts") {
    return [
      "## A shortcut is still made of atoms",
      "",
      "Compose utilities directly while a layout is taking shape. When the same arrangement appears across screens, give it a project-owned name. The shortcut expands into the same theme-backed utilities.",
      "",
      "## Declare static shortcuts in spin/shortcuts.json",
      "",
      "```json",
      "{",
      '  "stack": "flex flex-col gap-4",',
      '  "row": "flex items-center gap-4",',
      '  "split": "flex items-center justify-between gap-4"',
      "}",
      "```",
      "",
      "The build and lints read this file, so the shortcut name and every utility inside it are validated together. The bundler `shortcuts` option is an overlay for function-based shortcuts that JSON cannot express.",
      "",
      "Spin ships no project layout shortcuts. Names such as `stack`, `row`, and `split` exist only because the project declares them.",
    ].join("\n");
  }
  if (routePath === "/docs/theme/long-form") {
    return [
      "## Write an article",
      "",
      "Wrap long-form content in `<prose>` to give it a readable width and space between blocks. Headings and paragraphs receive their type styles from the theme; the wrapper also styles document features such as quotations, figures, and code blocks.",
      "",
      "```html",
      LONGFORM_SNIPPETS.document,
      "```",
      "",
      "## Document lists and UI lists are different jobs",
      "",
      "Bare `<ul>` and `<ol>` carry document markers and prose spacing. When a list becomes navigation, tabs, breadcrumbs, or a card grid, add `flex`, `inline-flex`, `grid`, `inline-grid`, or `row-list` so the items align as UI instead.",
      "",
      "## Named type styles apply the whole set",
      "",
      "Each entry under `font.style.*` is a complete set of family, size, weight, tracking, and leading. One `type-<name>` class applies the whole set, and an element's `.type` alias chooses its default style. `<a>` and `<strong>` modify the text they wrap without resetting the surrounding hierarchy. The full list lives in [Token Reference](/docs/theme/reference#styles).",
      "",
      "```json",
      "{ \"element\": { \"h1\": { \"type\": { \"$type\": \"typography\", \"$value\": \"{font.style.title}\" } } } }",
      "```",
    ].join("\n");
  }
  if (routePath === "/docs/utilities/surfaces") {
    return [
      "## Surfaces create hierarchy",
      "",
      "Use `bg-surface` for the page canvas, `bg-surface-raised` for cards and floating panels, and `bg-surface-sunken` for wells and recessed tools. Body text inherits the default foreground; add `text-muted` for secondary labels.",
      "",
      "## Opacity modifies a role",
      "",
      "Add `/0` through `/100` to a color utility: `bg-surface/80` for a translucent header or `bg-primary/10` for a quiet highlight. The role still comes from the theme.",
      "",
      "## Modes change values, not markup",
      "",
      "Write each color role once. `data-mode=\"dark\"` resolves different token values without a second set of `dark:` classes. Set it on a container to scope the appearance to one subtree.",
      "",
      "Change the roles in [Colors](/docs/theme/palettes); browse every surface utility in the [Utility Catalog](/docs/utilities/catalog).",
    ].join("\n");
  }
  if (routePath === "/docs/utilities/layout") {
    return [
      "## Space comes from the scale",
      "",
      "`p-4`, `gap-2`, `m-0`, and step-sized widths and heights read the same `spacing.*` tokens. Change the scale in the theme and the layout follows. Use a declared step whenever the scale has a name.",
      "",
      "## Density is a subtree decision",
      "",
      "Set `data-spacing=\"compact\"` on a dense tool, table, or sidebar. It changes spacing without changing color, type, or shape. Author the scale in [Density](/docs/theme/density).",
      "",
      "## Responsive behavior reads the theme's breakpoints",
      "",
      "Prefix a utility with `sm:`, `md:`, `lg:`, or `xl:`; use `max-md:` for the range below it. Widths come from `breakpoint.*`. Cap a column explicitly with `mx-auto w-full max-w-screen-lg`.",
      "",
      "## Positioning and anchors",
      "",
      "Use `relative`, `absolute`, and `fixed` with spacing-scale offsets and named `z-*` layers. For a top-layer panel, name the trigger with `anchor-<name>` and pin the panel with `position-anchor-<name>` plus `position-area-*`.",
      "",
      "## Icons and bare controls",
      "",
      "Size `i-*` glyphs with `icon-sm`, `icon-md`, or `icon-lg`. Use `ghost` when a control needs less paint; use `bare` when a custom trigger needs native semantics without the primitive's visual chrome. A `bare` control that adds a fill must name its paired foreground role.",
      "",
      "Name repeated layouts in [Shortcuts](/docs/utilities/shortcuts). Browse the full vocabulary in the [Utility Catalog](/docs/utilities/catalog).",
    ].join("\n");
  }
  if (routePath === "/docs/utilities/motion") {
    return [
      "## Motion is part of the design contract",
      "",
      "Pair `transition-*`, `duration-*`, and `ease-*` for interactive state changes. Add `animate-*` when something enters the page. Duration and easing come from the theme, not one-off millisecond values.",
      "",
      "## Preview the shipped animations",
      "",
      "The animation set covers common entrances, loops, and status motion. Preview every variant on the Motion page.",
      "",
      "## Reduced motion is the default contract",
      "",
      "Spin's preflight collapses animations and transitions when the visitor asks for reduced motion. Looping motion is constrained by the theme's strobe-safety rules.",
      "",
      "Tune timing in [Studio](/studio) or `spin/<brand>/tokens.json`; browse every utility in the [Utility Catalog](/docs/utilities/catalog).",
    ].join("\n");
  }
  if (routePath === "/docs/primitives/overview") {
    return [
      "## Styled elements for ordinary tags",
      "A primitive is Spin's CSS for one HTML element. The `button` primitive styles `<button>` with the theme's height, padding, rounded corners, focus ring, and colors; the `field` primitive gives `<input>`, `<select>`, and `<textarea>` their box, typography, and validity states. There is no client runtime: write the tag, and the styles apply because `spin/styles.css` imports the primitive stylesheets.",
      "",
      "## A form built from plain tags",
      "",
      "Each label wraps its control, so clicking the text focuses the field. Fields render their own box and show validity through `aria-invalid`; buttons submit the form. The form stacks its rows with `flex flex-col gap-4`, and the inner `div` lines the buttons up with `flex flex-wrap gap-2`.",
      "",
      "```html",
      PRIMITIVES_SNIPPETS.form,
      "```",
      "",
      "## Getting them into your app",
      "",
      "`npx spin init` writes `spin/styles.css` and wires the plugin. That file is the manifest: each `@import` line decides which layer the build includes. Import that file once:",
      "",
      "```ts",
      PRIMITIVES_SNIPPETS.appImport,
      "```",
      "",
      "```css",
      PRIMITIVES_SNIPPETS.entry,
      "```",
      "",
      "What ships is exactly what `spin/styles.css` imports. For an existing app, omit `primitives.css` for utilities only, use class mode to opt elements in by hand, or stage one primitive at a time:",
      "",
      "```css",
      PRIMITIVES_SNIPPETS.allOff,
      "```",
      "",
      "```css",
      PRIMITIVES_SNIPPETS.classMode,
      "```",
      "",
      "```css",
      PRIMITIVES_SNIPPETS.staged,
      "```",
    ].join("\n");
  }
  if (routePath === "/docs/primitives/using") {
    return [
      "## Start with the tag",
      "",
      "Write `<button>` for a button, `<input>` for a field, and `<table>` for a table. A bare tag with no class is already the default treatment. Validity is an attribute, not a class: `aria-invalid=\"true\"` marks a failed field.",
      "",
      "```html",
      PRIMITIVES_SNIPPETS.markup,
      "```",
      "",
      "```html",
      PRIMITIVES_SNIPPETS.validity,
      "```",
      "",
      "## Choosing a different look",
      "",
      "Each stylesheet understands a small set of classes: tones such as `primary`, `secondary`, `contrast`, `danger`, `outline`, `ghost`, and `subtle`; sizes `s-xs`, `s-sm`, and `s-lg`; and modifiers like `icon` and `bare`. Fields accept `s-sm`, `s-lg`, and `bare`.",
      "",
      "## Finding the variants that exist",
      "",
      "Browse the live specimens in [the component catalog](/components?kind=primitives), or list the shipped set from the command line:",
      "",
      "```bash",
      PRIMITIVES_SNIPPETS.listCmd,
      "```",
      "",
      "## Changing the look everywhere",
      "",
      "Change the theme token rather than the class on every element. Studio shows the result as you edit.",
      "",
      "## Layout is still yours",
      "",
      "Theme tokens carry the shared design, utilities on the markup handle instance layout, and only a genuinely new visual design needs its own stylesheet.",
      "",
      "```html",
      PRIMITIVES_SNIPPETS.overrides,
      "```",
    ].join("\n");
  }
  if (routePath === "/docs/primitives/custom-css") {
    return [
      "## Decide the layer first",
      "",
      "Most changes never touch CSS: a token change repaints every instance, and a utility moves one instance. Only a genuinely new visual design needs its own stylesheet.",
      "",
      "## Copy one or write your own",
      "",
      "Run `npx spin primitive copy button` to copy a shipped stylesheet into `spin/primitives/button.css`. Spin tracks the upstream version so diff and update remain available.",
      "",
      "```bash",
      PRIMITIVES_SNIPPETS.copyCmd,
      "```",
      "",
      "## Writing the stylesheet",
      "",
      "Use standard CSS and `@apply` for theme-backed utilities. Colors, sizes, radii, and shadows come from the theme.",
      "",
      "```css",
      PRIMITIVES_SNIPPETS.customSheet,
      "```",
      "",
      "## Adding something new",
      "",
      "Keep the CSS file in `spin/primitives/` and import it as `./primitives/<name>.css` in `spin/styles.css`. Every match in a selector list, `:is()`, or `:where()` must stay within the primitive's root. Wrap the content in the primitive to style its children. Use layout utilities on the surrounding markup and set site-wide colors and typography in the theme.",
    ].join("\n");
  }
  if (routePath !== "/docs/utilities/catalog") return undefined;
  const parsed = parseTokens(
    designLanguages.editorial as unknown as Parameters<typeof parseTokens>[0],
  );
  if (!parsed.ok) return undefined;
  const catalog = describeCatalog(parsed.tree);
  const sections = SECTIONS.map((section) => {
    const utilities = utilitiesFor(section, catalog);
    return [
      `### ${section.title} (${utilities.length})`,
      "",
      section.blurb,
      "",
      utilities.map((utility) => `\`${utility}\``).join(", "),
    ].join("\n");
  }).join("\n\n");
  const animations = animationContract.variants.map((variant) => `\`${variant}\``).join(", ");
  return [
    "## Utility Catalog by Intent",
    "",
    sections,
    "",
    "## Project Shortcuts (Not Shipped)",
    "",
    "Spin ships no shortcuts of its own. Declare compositions in `spin/shortcuts.json`; the docs site declares:",
    "",
    ...Object.entries(docsShortcuts)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([name, classes]) => `- \`${name}\` → \`${classes.join(" ")}\``),
    "",
    "## Animation Utilities",
    "",
    animations,
  ].join("\n");
}
