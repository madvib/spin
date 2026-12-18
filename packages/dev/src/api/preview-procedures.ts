/**
 * The preview sheet: a theme document's variables under its `[data-theme]`
 * scope, the full tree unpruned, with the theme's fonts beside it.
 */

import { oc } from "@orpc/contract";
import { implement } from "@orpc/server";
import * as v from "valibot";
import {
  expandExtends,
  generateThemeCss,
  judgeComposedTree,
  parseTokens,
  themeModes,
  type ThemeDocument,
} from "@spinjs/theme";
import {
  documentDefaults,
  fontFaces,
  fontIntegrityDigestHex,
  isManagedFont,
  readFonts,
  type ManagedFontDeclaration,
} from "@spinjs/theme/base";

const PreviewInput = v.object({
  /** The theme document, as authored. */
  text: v.string(),
  /** The name the preview scopes its `[data-theme]` selector to. */
  name: v.string(),
  /** Whether to also set the preview on `:root`; defaults to true for the editor. */
  root: v.optional(v.boolean()),
});

const PreviewOutput = v.object({
  /** The stylesheet, or empty when the theme does not build. */
  css: v.string(),
  /** Why it does not build, when it does not. */
  error: v.nullable(v.string()),
});

/** The variables for one theme document. Failure is data (`error`), not an exception. */
const previewCss = oc.input(PreviewInput).output(PreviewOutput).route({
  method: "POST",
  path: "/preview/css",
  summary: "Generate the variables a studio previews with",
});

export const previewContract = { preview: { css: previewCss } };

async function generatePreview(
  input: v.InferInput<typeof PreviewInput>,
): Promise<v.InferOutput<typeof PreviewOutput>> {
  const authored = parseTokens(input.text);
  if (!authored.ok) return { css: "", error: `does not parse: ${authored.error}` };
  // A preview reflects the handed document, not the editor's held overlay
  // edit; the overlay is restored in `finally` whatever happens.
  const { acquireFontAssets, clearOverlay, overlayThemes, setOverlay } = await import("@spinjs/server/project");
  const held = overlayThemes();
  clearOverlay();
  try {
    const document = expandExtends(JSON.parse(input.text) as ThemeDocument);
    const parsed = parseTokens(document);
    if (!parsed.ok) return { css: "", error: `does not parse: ${parsed.error}` };
    const issues = judgeComposedTree(parsed.tree);
    if (issues.length > 0) {
      return {
        css: "",
        error: `preview: theme "${input.name}" is incomplete: ${issues.join("; ")}`,
      };
    }
    const fonts = readFonts(document as Record<string, unknown>);
    const declared = (JSON.parse(input.text) as {
      $extensions?: { spin?: { fonts?: unknown } };
    }).$extensions?.spin?.fonts;
    const extensionFonts = Array.isArray(declared)
      ? declared.filter((entry): entry is ManagedFontDeclaration => {
        if (typeof entry !== "object" || entry === null) return false;
        const face = entry as { family?: unknown; source?: { integrity?: unknown } };
        return typeof face.family === "string" &&
          typeof face.source?.integrity === "string";
      })
      : [];
    const managed = [...fonts.fonts.filter(isManagedFont), ...extensionFonts];
    if (managed.length > 0) await acquireFontAssets(managed);
    const fontCss = fontFaces(fonts, {
      url: (font) => {
        const digest = fontIntegrityDigestHex(font.source.integrity);
        return digest === null ? undefined : `/spin-fonts/${digest}.woff2`;
      },
    });
    const css =
      `@layer theme{${documentDefaults()}${generateThemeCss(
        { [input.name]: parsed.tree },
        {
          ...(input.root === false ? {} : { rootTheme: input.name }),
          modes: { [input.name]: themeModes(document as Record<string, unknown>) },
        },
      )}}` + fontCss;
    return { css, error: null };
  } catch (err) {
    return { css: "", error: err instanceof Error ? err.message : String(err) };
  } finally {
    setOverlay(held);
  }
}

const os = implement(previewContract);

export const previewRouter = os.router({
  preview: {
    css: os.preview.css.handler(async ({ input }) => await generatePreview(input)),
  },
});
