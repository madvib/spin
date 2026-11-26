import { designLanguages } from "@spinjs/theme";
import {
  elementGroups,
  elementTokens,
  ROLES,
  TYPES,
  themeSummaries,
} from "../../src/markdown/theme-docs.ts";
import { THEMES_SNIPPETS } from "../../src/pages/docs/theme/themes.snippets.ts";

export function buildThemeMarkdown(routePath: string): string | undefined {
  switch (routePath) {
    case "/docs/theme/overview": {
      const languages = themeSummaries()
        .map(
          (summary) =>
            `- **\`${summary.name}\`** (${summary.modes.join(", ")}): ${summary.thesis ?? ""}`,
        )
        .join("\n");
      return [
        "## The theme is the design contract",
        "",
        "A Spin theme is not a stylesheet. It is the set of decisions that every stylesheet, utility, primitive, and copied component reads. Colors, typography, spacing, radii, shadows, motion, and element defaults are declared once as universal tokens.",
        "",
        "This is the design system the rest of Spin spends. Start with the [Design systems guide](/docs/getting-started/design-systems) for the model, or use [Studio](/studio) to shape it visually.",
        "",
        "A **design language** is a complete shipped design. A **brand** names that language and stores only its own overrides. A **facet** changes one axis—palette or spacing—while inheriting the rest. The **resolved theme** is what the browser wears after the active brand, facet, and mode are composed into CSS custom properties.",
        "",
        "## Start from a complete design language",
        "",
        languages,
        "",
        "A brand stays small because it inherits the language:",
        "",
        "```json",
        THEMES_SNIPPETS.sparseExtends,
        "```",
        "",
        "Use `--vendor` only when you need a standalone snapshot of the full language.",
        "",
        "## Four axes compose without collision",
        "",
        "`data-theme` selects the brand, `data-palette` swaps color roles, `data-spacing` swaps the spacing scale, and `data-mode` picks the light or dark resolution. Each axis owns a different part of the design, so they layer instead of overwriting one another.",
        "",
        "```html",
        THEMES_SNIPPETS.composedAxes,
        "```",
        "",
        "The same attributes work on nested sections:",
        "",
        "```html",
        THEMES_SNIPPETS.nestedFacets,
        "```",
        "",
        "## Choose the authoring surface",
        "",
        "Studio previews edits in memory, checks contrast and scale invariants, and saves the same token files you would edit by hand. Both paths write the same contract; neither creates a separate runtime theme system.",
        "",
        "```ts",
        THEMES_SNIPPETS.studioConfig,
        "```",
      ].join("\n");
    }
    case "/docs/theme/customization":
      return [
        "## One brand directory, focused layers",
        "",
        "A brand starts with `tokens.json`. Add palette, density, and element files only when those concerns need their own source.",
        "",
        "```text",
        THEMES_SNIPPETS.brandLayers,
        "```",
        "",
        "The root `spin.ts` selects the design system and brand. Bundler config remains tool wiring.",
        "",
        "```ts",
        THEMES_SNIPPETS.studioConfig,
        "```",
        "",
        "## Override only what changes",
        "",
        "Name the design language with `$extends`, then state the decisions that make the brand distinct.",
        "",
        "```json",
        THEMES_SNIPPETS.sparseExtends,
        "```",
        "",
        "## Tokens become variables and utilities",
        "",
        "- `color.primary` becomes `--color-primary` and the `bg-primary`, `text-primary`, and `border-primary` utilities.",
        "- `spacing.4` becomes `--spacing-4` and the spacing, sizing, and inset utilities that read it.",
        "- `radius.md` becomes `--radius-md` and the rounded utilities and element rules that spend it.",
        "- `shadow.md` becomes `--shadow-md` and the elevation utilities and floating surfaces that spend it.",
        "",
        "## Change an element without changing the scale",
        "",
        "Per-element tokens handle focused exceptions such as card padding, badge edges, or checkbox depth.",
        "",
        "```json",
        THEMES_SNIPPETS.elementOverride,
        "```",
        "",
        "Re-point a `.type` alias when an element should use another named type style.",
        "",
        "```json",
        THEMES_SNIPPETS.typeAlias,
        "```",
        "",
        "Palette facets live in `spin/<brand>/themes/*.palette.json`; density facets live in `spin/<brand>/themes/*.spacing.json`. They change one axis and inherit everything else.",
      ].join("\n");
    case "/docs/theme/palettes":
      return [
        "## Color is organized by job",
        "",
        "Spin organizes color into surfaces, actions, status, and structure. Markup names a semantic role; the theme supplies the value.",
        "",
        "## Every fill carries its foreground",
        "",
        "A button is only readable when its fill and text work together. Spin pairs every colored fill with a foreground role and validates the pair in every declared mode. Markup spends the pair directly, for example `bg-primary text-on-primary`.",
        "",
        "## Shape the palette visually or in code",
        "",
        "Studio can seed light and dark palettes from one primary color and shows contrast while you edit. In code, change the role in `spin/<brand>/tokens.json`; the same validation runs in the linter, CLI, and build path.",
        "",
        "Use `*.palette.json` for an alternate colorway. It overrides color roles without copying typography, spacing, shape, or motion.",
      ].join("\n");
    case "/docs/theme/fonts":
      return [
        "## Spend a complete type style at once",
        "",
        "A named `type-*` style is a tuple of family, size, weight, tracking, and leading. Native elements read their default style; use a named class when a component needs another level of hierarchy.",
        "",
        "```html",
        '<span class="type-overline text-primary">Release 2.4</span>\n<h1>Faster regional edge builds</h1>\n<p class="type-lead text-muted">Zero-downtime rollouts.</p>',
        "```",
        "",
        "## Load fonts through the theme",
        "",
        "Declare self-hosted or remote `.woff2` sources under `$extensions.spin.fonts`, then map them to semantic family roles such as `sans`, `heading`, `mono`, `serif`, and `brand`.",
        "",
        "```json",
        THEMES_SNIPPETS.webFonts,
        "```",
        "",
        "## Change the hierarchy, not every element",
        "",
        "Adjust a named style when the whole product should change. Re-point an element's `.type` alias when only one semantic element should use another style.",
        "",
        "```json",
        THEMES_SNIPPETS.compositeStyle,
        "```",
        "",
        "```json",
        THEMES_SNIPPETS.typeAlias,
        "```",
      ].join("\n");
    case "/docs/theme/modes":
      return [
        "## Markup names roles; the mode supplies values",
        "",
        "Dark mode is the same semantic design resolved with different color, shadow, and focus values. Markup keeps using `bg-surface`, `text-muted`, and `border`; `data-mode=\"dark\"` updates the custom properties for the document or a container.",
        "",
        "```html",
        THEMES_SNIPPETS.subtreeMode,
        "```",
        "",
        "## Override only the tokens that change",
        "",
        "A token's `$value` is its base. Add `$modes.dark` only when that token needs a different value. Aliases resolve inside the active mode.",
        "",
        "```json",
        THEMES_SNIPPETS.modeToken,
        "```",
        "",
        "## Mode changes must not move the layout",
        "",
        "Color, shadow, and focus geometry may vary by mode. Spacing, typography, radius, border width, motion, breakpoints, icon sizes, and stacking stay constant. The invariance check rejects overrides that would move the layout.",
        "",
        "## Switch modes from your UI",
        "",
        "```ts",
        THEMES_SNIPPETS.pickers,
        "```",
      ].join("\n");
    case "/docs/theme/facets":
      return [
        "## One brand, many colorways",
        "",
        "A palette facet overrides color roles and inherits typography, spacing, shape, motion, and behavior. Set `data-palette=\"<name>\"` on the document or a container; mode still composes with it.",
        "",
        "```html",
        THEMES_SNIPPETS.composedSubtree,
        "```",
        "",
        "## Author the colorway as a focused file",
        "",
        "Add `<name>.palette.json` inside `spin/<brand>/themes/`. Declare only the color roles that change; Spin validates every fill-and-ink pair in light and dark mode.",
        "",
        "```json",
        THEMES_SNIPPETS.paletteFacet,
        "```",
      ].join("\n");
    case "/docs/theme/density":
      return [
        "## Density changes rhythm, not identity",
        "",
        "A density facet swaps the spacing scale while keeping the brand's color, type, shape, and motion intact. Set `data-spacing=\"compact\"` or `data-spacing=\"spacious\"` on the document or a container.",
        "",
        "```html",
        THEMES_SNIPPETS.nestedFacets,
        "```",
        "",
        "## Define the scale as a focused file",
        "",
        "Create `*.spacing.json` inside `spin/<brand>/themes/`. Override only the steps that change; every spacing utility and component padding token that reads them follows.",
        "",
        "```json",
        THEMES_SNIPPETS.spacingFacet,
        "```",
      ].join("\n");
    case "/docs/theme/validation":
      return [
        "## The same checks, wherever you work",
        "",
        "Studio checks edits live, the linter brings findings into your editor and CI, and the CLI gives you a direct view of a brand and its issues. All three run the same validation pipeline.",
        "",
        "```bash",
        THEMES_SNIPPETS.cliAnalyze,
        "```",
        "",
        "## What the validator protects",
        "",
        "- **Completeness:** valid DTCG, resolvable aliases, closed token types, and required roles.",
        "- **Legibility:** every required foreground-and-background pair clears its WCAG floor in every mode.",
        "- **Scales:** spacing and type-size ramps increase in order.",
        "- **Motion:** ordered durations, valid easing, and safe looping timing.",
        "- **Modes:** overrides name declared modes and do not repeat the base value without a reason.",
        "- **Invariance:** only appearance roles vary by mode, so switching never moves the layout.",
        "",
        "## Validate programmatically",
        "",
        "```ts",
        THEMES_SNIPPETS.validateTheme,
        "```",
        "",
        "## Read resolved values in JavaScript",
        "",
        "```ts",
        THEMES_SNIPPETS.resolveTheme,
        "```",
      ].join("\n");
    case "/docs/theme/reference": {
      const roles = ROLES.map(
        (role) => `- \`${role.path}\` (\`${role.type}\`): ${role.doc}`,
      ).join("\n");
      const elementList = elementGroups()
        .map(
          (group) =>
            `- **\`${group}\`**: ${elementTokens(group)
              .map((token) => `\`${token.path}\` (${token.type})`)
              .join(", ")}`,
        )
        .join("\n");
      const editorial = designLanguages.editorial as unknown as Record<string, unknown>;
      const font = editorial["font"] as Record<string, unknown> | undefined;
      const styles = font?.["style"] as Record<string, unknown> | undefined;
      const styleNames = Object.keys(styles ?? {})
        .filter((name) => !name.startsWith("$"))
        .sort();
      return [
        "## Supported `$type` values",
        "",
        TYPES.map((type) => `- \`${type}\``).join("\n"),
        "",
        "## Required roles",
        "",
        roles,
        "",
        `## Named type styles (${styleNames.length})`,
        "",
        "Each named style is a composite typography tuple spent with `type-<name>`. Elements and components read their default style from a `.type` alias.",
        "",
        styleNames.map((name) => `- \`type-${name}\` (from \`font.style.${name}\`)`).join("\n"),
        "",
        "## Per-element token overrides",
        "",
        elementList,
      ].join("\n");
    }
    default:
      return undefined;
  }
}
