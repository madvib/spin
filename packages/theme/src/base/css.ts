/**
 * Document defaults — what a theme makes its pages look like before any
 * component or utility is written.
 *
 * Every declaration here spends a token the theme owns, which is what makes it
 * theme identity rather than house style: move `--font-family-sans` and the
 * document reads differently. These apply whether or not any primitive is
 * selected, which is the only thing that separates them from components.
 *
 * Reset and the reduced-motion clamp are deliberately absent. Neither spends a
 * token, so neither is a decision a theme makes; both are stage-setting that
 * every document needs, and they ship with the preset.
 */

/**
 * The document floor. `margin: 0` neutralizes user-agent margins that would
 * otherwise beat any component spacing; type and ink come from the theme so a
 * page reads correctly before a single utility is written.
 */
export function documentDefaults(): string {
  return [
    "body {",
    "  font-family: var(--font-style-body-family);",
    "  font-size: var(--font-style-body-size);",
    "  font-weight: var(--font-style-body-weight);",
    "  letter-spacing: var(--font-style-body-tracking);",
    "  line-height: var(--font-style-body-leading);",
    "  color: var(--color-text);",
    "  background-color: var(--color-surface);",
    "}",
    "",
    "[data-theme] {",
    "  font-family: var(--font-family-body, var(--font-family-sans));",
    "  color: var(--color-text);",
    "  background-color: var(--color-surface);",
    "}",
    "",
    "[popover] {",
    "  font-family: var(--font-family-body, var(--font-family-sans));",
    "  color: var(--color-text);",
    "}",
    "",
    "body, h1, h2, h3, h4, h5, h6, p, figure, blockquote {",
    "  margin: 0;",
    "}",
    "",
    "ul, ol {",
    "  margin: 0;",
    "  padding: 0;",
    "  list-style: none;",
    "}",
    "",
    "input, textarea, select, button {",
    "  font: inherit;",
    "}",
    "",
    ":focus-visible {",
    "  outline: var(--focus-width) solid var(--color-focus-ring);",
    "  outline-offset: var(--focus-offset);",
    "}",
    "",
    ":root { color-scheme: light; }",
    '[data-mode="dark"] { color-scheme: dark; }',
    "",
    "::selection {",
    "  background: var(--color-primary);",
    "  color: var(--color-on-primary);",
    "}",
    "",
    "* {",
    "  scrollbar-width: thin;",
    "  scrollbar-color: var(--color-border-strong) var(--color-surface-sunken);",
    "}",
    "::-webkit-scrollbar {",
    "  width: var(--spacing-2);",
    "  height: var(--spacing-2);",
    "}",
    "::-webkit-scrollbar-track {",
    "  background: var(--color-surface-sunken);",
    "}",
    "::-webkit-scrollbar-thumb {",
    "  background: var(--color-border-strong);",
    "  border-radius: var(--radius-md);",
    "}",
    "::-webkit-scrollbar-thumb:hover {",
    "  background: var(--color-primary);",
    "}",
  ].join("\n");
}
