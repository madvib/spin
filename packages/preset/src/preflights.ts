/**
 * Assembling the document, lowest layer first.
 *
 * Every CSS layer below the utilities enters here as a provider carrying a
 * numeric order. The order is the whole mechanism: utilities resolve at 0 and
 * everything here loses to them, so a component is a default and a utility is
 * a decision. That is why there is no dependency graph between layers — the
 * cascade already arbitrates, and a component never needs to know what will
 * eventually override it.
 *
 * Reset and the reduced-motion clamp live here rather than in
 * `@spinjs/theme/base` because neither spends a token: no theme can change
 * them, so a theme module carrying them would claim a decision it does not get
 * to make. They are the stage every document needs before anything else means
 * anything.
 */

import { generateThemeCss, themeModes } from "@spinjs/theme";
import type { TokenTree } from "@spinjs/theme";
import { documentDefaults, fontFaces, readFonts } from "@spinjs/theme/base";
import type { FontResult, PreflightProvider } from "@spinjs/theme/base";
import { animationPreflights } from "./animation/index.ts";
import type { ThemeDocument } from "@spinjs/theme";

/**
 * `border-width: 0`, not `border: 0 solid`.
 *
 * The shorthand also resets the style and colour, and a control whose border
 * style is `none` cannot be styled into one: Chromium keys `<progress>`'s
 * `appearance` to whether it has a border at all, so `appearance: none` on
 * the element is silently ignored and the progress bar renders as a native
 * widget — height and width honoured, everything else not. Reproduced in
 * isolation: adding `border: 0 solid` back makes a rule that worked on a bare
 * page stop working.
 *
 * `border-width: 0` removes every border without touching the style, so a
 * rule that states `appearance: none` first and a border second still gets
 * its border, and a rule that states neither keeps the platform's.
 */
const RESET_CSS = [
  "*, ::before, ::after { box-sizing: border-box; border-width: 0; }",
  "input[type='number']::-webkit-outer-spin-button,",
  "input[type='number']::-webkit-inner-spin-button {",
  "  -webkit-appearance: none;",
  "  margin: 0;",
  "}",
  "input[type='number'] {",
  "  appearance: textfield;",
  "  -moz-appearance: textfield;",
  "}",
].join("\n");

// The `hidden` attribute hides, full stop. Every primitive states `display`,
// and a utility can too — both beat the UA stylesheet, so without this a
// machine that hides its trigger renders it anyway. `!important` is the
// whole point: no display declaration outranks an explicit hide.
const HIDDEN_CSS = "[hidden] { display: none !important; }";
/**
 * The motion floor, applied once rather than copied into every component that
 * animates. A component that needs to do more than stop — a busy spinner that
 * should read as busy without moving — overrides it locally, where the
 * override sits next to what it overrides.
 */
const REDUCED_MOTION_CSS = [
  "@media (prefers-reduced-motion: reduce) {",
  "  *, ::before, ::after {",
  "    animation-duration: 0.01ms !important;",
  "    animation-iteration-count: 1 !important;",
  "    transition-duration: 0.01ms !important;",
  "    scroll-behavior: auto !important;",
  "  }",
  "}",
].join("\n");

/** Utilities resolve at 0. Every layer below is overridable by a utility. */
export const LAYER = {
  reset: -100,
  theme: -90,
} as const;

export interface PreflightInput {
  /** Parsed token trees, keyed by theme name. */
  trees: Record<string, TokenTree>;
  /**
   * The same themes as raw documents. Extensions live here — `parseTokens`
   * keeps tokens and drops `$extensions`, but font declarations are theme
   * content, so the assembler needs both views of one document.
   */
  documents: Record<string, ThemeDocument>;
  /**
   * Named palette facet trees, keyed by facet name. Partial by design: a
   * palette carries ink and surface, never a full theme.
   */
  paletteTrees?: Record<string, TokenTree>;
  /**
   * The same palettes as raw documents, for mode declarations. Parallel to
   * `documents` for themes.
   */
  paletteDocuments?: Record<string, ThemeDocument>;
  /**
   * Named spacing facet trees, keyed by facet name. Partial by design and
   * always mode-invariant: a dark mode never restates spacing.
   */
  spacingTrees?: Record<string, TokenTree>;
  /** Static `@keyframes` blocks collected from compiled primitive/component styles. */
  keyframes?: readonly string[];
  /** Register the utility-owned axis channels as non-inheriting properties. */
  readonly translateProperties?: boolean;
  /** The layer that carries translate channels when utility output is suppressed. */
  readonly translatePropertiesLayer?: "default" | "primitives";
  /** Layers the project's `spin/styles.css` does not import. */
  readonly omitLayers?: readonly ("reset" | "theme")[];
}

/** A provider plus the UnoCSS layer it emits into. */
interface Assembled extends PreflightProvider {
  layer: string;
}

/**
 * Every face the shipped documents declare, merged.
 *
 * Faces are global CSS, not theme-scoped: each document contributes its own
 * `$extensions.spin.fonts`, and the sheet carries the union. The merge exists
 * because a theme's name must never decide whether its type loads — an
 * earlier assembler read `documents.light` and silently shipped no faces for
 * a project whose themes were named anything else, which is every project
 * after the languages stopped being called `light`.
 */
function declaredFaces(documents: Record<string, ThemeDocument>): FontResult {
  const merged: FontResult = { fonts: [], issues: [] };
  for (const doc of Object.values(documents)) {
    const declared = readFonts(doc as Record<string, unknown>);
    merged.fonts.push(...declared.fonts);
    merged.issues.push(...declared.issues);
  }
  return merged;
}

/**
 * Collect every provider, sort by order, drop the ones that emit nothing.
 *
 * Sorting is numeric because UnoCSS re-sorts preflights it does not
 * recognise, so the order we write is not the order that ships. `name` breaks
 * ties so the result is stable across runs.
 */
function assemble(input: PreflightInput): Assembled[] {
  const base: Assembled[] = [
    {
      name: "theme/document-defaults",
      layer: "theme",
      order: LAYER.theme,
      getCSS: () => documentDefaults(),
    },
    {
      name: "theme/fonts",
      layer: "theme",
      order: LAYER.theme,
      getCSS: () => fontFaces(declaredFaces(input.documents)),
    },
  ];

  const providers: Assembled[] = [
    ...(input.translateProperties === true
      ? [
          {
            name: "utility/translate-properties",
            layer: input.translatePropertiesLayer ?? "default",
            order: 0,
            getCSS: () =>
              ["--spin-translate-x", "--spin-translate-y"]
                .map((name) =>
                  [
                    `@property ${name} {`,
                    "  syntax: '*';",
                    "  inherits: false;",
                    "  initial-value: 0px;",
                    "}",
                  ].join("\n"),
                )
                .join("\n"),
          },
        ]
      : []),
    {
      name: "reset",
      layer: "reset",
      order: LAYER.reset,
      getCSS: () => RESET_CSS,
    },
    {
      name: "reset-hidden",
      layer: "reset",
      order: LAYER.reset,
      getCSS: () => HIDDEN_CSS,
    },
    {
      name: "theme/motion-policy",
      layer: "theme",
      order: LAYER.theme,
      getCSS: () => REDUCED_MOTION_CSS,
    },
    {
      name: "theme/variables",
      layer: "theme",
      order: LAYER.theme,
      getCSS: () => {
        const modes: Record<string, readonly ("light" | "dark")[]> = {};
        for (const [name, doc] of Object.entries(input.documents)) {
          modes[name] = themeModes(doc);
        }
        const paletteModes: Record<string, readonly ("light" | "dark")[]> = {};
        for (const [name, doc] of Object.entries(input.paletteDocuments ?? {})) {
          paletteModes[name] = themeModes(doc);
        }
        return generateThemeCss(input.trees, {
          // The first theme is the one the app boots with, so its custom
          // properties are also written at `:root` — where `body {}` can
          // read them. Without it an app's base type silently falls back to
          // the browser default.
          rootTheme: Object.keys(input.trees)[0],
          modes,
          palettes: input.paletteTrees,
          paletteModes,
          spacings: input.spacingTrees,
        });
      },
    },
    ...base,
    // Motion is unconditional: a component that names a keyframe must never
    // ship without its definition, and keyframes cannot be shaken anyway.
    ...animationPreflights().map((provider) => ({
      ...provider,
      layer: "primitives",
    })),
    ...(input.keyframes !== undefined && input.keyframes.length > 0
      ? [
          {
            name: "primitives/keyframes",
            layer: "primitives",
            order: -50,
            getCSS: () => input.keyframes!.join("\n"),
          },
        ]
      : []),
    // No component stylesheets. Every primitive is a RULE, so a component
    // ships its CSS by being matched — there is no file to concatenate, and
    // nothing here can pull a component into a page that does not use it.
  ];

  const omitted = new Set<string>(input.omitLayers ?? []);
  return providers
    .filter((provider) => !omitted.has(provider.layer) && provider.getCSS().trim().length > 0)
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

export function buildPreflights(input: PreflightInput) {
  return assemble(input).map((provider) => ({
    layer: provider.layer,
    getCSS: () => provider.getCSS().trim(),
  }));
}
