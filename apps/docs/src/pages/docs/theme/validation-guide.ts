import { validateTheme } from "@spinjs/theme";
import { THEMES_SNIPPETS } from "./themes.snippets.ts";

const SAMPLE_ISSUES = validateTheme(
  JSON.stringify({
    $extends: "minimal",
    color: {
      "on-primary": {
        $type: "color",
        $value: "#a6c8ff",
        $modes: { dark: "#111923" },
      },
    },
    spacing: {
      $type: "dimension",
      4: { $value: "0.5rem" },
    },
  }),
)
  .issues.map((issue) => `${issue.path ? `${issue.path}: ` : ""}${issue.message}`)
  .join("\n");

export const validationGuide = [
  {
    id: "checks",
    title: "What Spin checks",
    text: `Theme validation reads a theme document, composed over its design language when it names one, and reports every issue it finds with the token path to change.

- **Completeness.** Values and types follow DTCG, aliases resolve without cycles, CSS variable names do not collide, and every required role is present.
- **Legibility.** Required foreground-and-background pairs clear their contrast floor in the base theme and in every served mode that overrides them. This includes interactive states on buttons, inputs, checkboxes and switches.
- **Scales.** Spacing and radius steps do not shrink as they advance. Shadow steps do not get lighter as they rise, or share one weight under two names unless one is \`none\`.
- **Motion.** The loop duration (or the slowest transition when no loop step is declared) must be at least 250ms, so an endless animation does not strobe. One-shot transitions are not held to this floor.
- **Modes.** A mode declared by the theme must change the result, or the base theme must already read as that mode. A \`$modes\` value for a mode the theme does not serve is reported because it never displays.
- **Invariance.** Only color values, color-carrying shadows and focus tokens may vary by mode. Spacing, typography, radius and motion stay fixed, so changing modes does not move the layout.

> **Example:** A brand extending Minimal sets \`color.on-primary\` to \`#a6c8ff\` in light mode and lowers \`spacing.4\` to \`0.5rem\`. One run reports both:

\`\`\`text title="Validation report"
${SAMPLE_ISSUES}
\`\`\`

Exact contrast floors and required token paths are listed in the [Token Reference](/docs/theme/reference).`,
  },
  {
    id: "workflow",
    title: "Where to see the report",
    text: `Studio validates the theme you are editing against these checks and lists its issues on the theme. In a terminal or CI, run \`npx spin brand analyze\` to check every brand in the project, or name one brand to check it alone:

\`\`\`bash title="Check brands"
${THEMES_SNIPPETS.cliAnalyze}
\`\`\`

A valid brand prints \`<brand>: valid\` and exits 0. A brand with issues prints each finding and exits 1, so the same command works in CI. [Build checks and lints](/docs/tooling/lints) cover source files; they are separate from theme validation.`,
  },
  {
    id: "programmatic",
    title: "Validate from code",
    text: `When your own tests, scripts or agent workflows need to check a theme before saving it, call \`validateTheme\` from \`@spinjs/dev/theme\`. It returns \`valid\`, any parse \`error\`, and the list of \`issues\`. Replace \`spin/your-brand/tokens.json\` with the document you want to check.

\`\`\`ts title="Programmatic validation"
${THEMES_SNIPPETS.validateTheme}
\`\`\`

For palette and spacing facets, use \`validatePaletteFacet\` and \`validateSpacingFacet\` from the same module.`,
  },
  {
    id: "runtime",
    title: "Read resolved values when CSS is not enough",
    text: `In the browser, read the active custom property from the page rather than duplicating a palette in JavaScript:

\`\`\`ts title="Reading a computed token"
const primary = getComputedStyle(document.documentElement)
  .getPropertyValue("--color-primary")
  .trim();
\`\`\`

When a script, test or build step has a theme document and needs final values without a browser, call \`resolveTheme\` from \`@spinjs/dev/theme\`:

\`\`\`ts title="Reading resolved token values"
${THEMES_SNIPPETS.resolveTheme}
\`\`\``,
  },
];
