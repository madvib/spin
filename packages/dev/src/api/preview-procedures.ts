/**
 * @spinjs/api — the studio's own surface: the variables it previews with.
 *
 * The preview is a theme's variables under its `[data-theme]` scope: the
 * specimens render through their own sheets (typed calls, compiled where
 * they live), and the preview sheet gives them the edited values to read.
 * The full tree ships unpruned — the explorer reads every token, not just
 * the ones a page proved — with the theme's fonts beside it.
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
import { documentDefaults, fontFaces, readFonts } from "@spinjs/theme/base";

const PreviewInput = v.object({
  /** The theme document, as authored. */
  text: v.string(),
  /** The name the preview scopes its `[data-theme]` selector to. */
  name: v.string(),
});

const PreviewOutput = v.object({
  /** The stylesheet, or empty when the theme does not build. */
  css: v.string(),
  /** Why it does not build, when it does not. */
  error: v.nullable(v.string()),
});

/**
 * The variables for one theme document.
 *
 * Failure is data, not an exception: a theme that breaks a legibility
 * floor is refused here the way the build refuses it, and the studio shows
 * the reason next to the theme that produced it — the last good stylesheet
 * stays in place, so an author mid-edit never loses the page.
 */
export const previewCss = oc.input(PreviewInput).output(PreviewOutput).route({
  method: "POST",
  path: "/preview/css",
  summary: "Generate the variables a studio previews with",
});

export const previewContract = { preview: { css: previewCss } };

/**
 * The generator itself, as a function so the daemon mounts it and a test can
 * call it without a transport.
 */
export async function generatePreview(
  input: v.InferInput<typeof PreviewInput>,
): Promise<v.InferOutput<typeof PreviewOutput>> {
  const authored = parseTokens(input.text);
  if (!authored.ok) return { css: "", error: `does not parse: ${authored.error}` };
  // The overlay is shelved while the sheet generates: a preview is for the
  // document it was handed — the editor's own text — and the cell still
  // holds the edit an undo just took back, which would win the merge and
  // repaint with the undone value. Restored after, so the running app
  // keeps wearing the edit.
  const { clearOverlay, overlayThemes, setOverlay } = await import("@spinjs/server/project");
  const held = overlayThemes();
  clearOverlay();
  try {
    const document = expandExtends(JSON.parse(input.text) as ThemeDocument);
    const parsed = parseTokens(document);
    if (!parsed.ok) {
      setOverlay(held);
      return { css: "", error: `does not parse: ${parsed.error}` };
    }
    const issues = judgeComposedTree(parsed.tree);
    if (issues.length > 0) {
      setOverlay(held);
      return {
        css: "",
        error: `preview: theme "${input.name}" is incomplete: ${issues.join("; ")}`,
      };
    }
    const fonts = readFonts(document as Record<string, unknown>);
    const css =
      `@layer theme{${documentDefaults()}${generateThemeCss(
        { [input.name]: parsed.tree },
        {
          rootTheme: input.name,
          modes: { [input.name]: themeModes(document as Record<string, unknown>) },
        },
      )}}` + fontFaces({ fonts: fonts.fonts, issues: [] });
    setOverlay(held);
    return { css, error: null };
  } catch (err) {
    setOverlay(held);
    return { css: "", error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * The router, mounted by the daemon.
 *
 * Its own `implement` because it composes nothing else: a preview is one
 * procedure and it belongs to the studio's surface, not to the theme's.
 */
export const previewRouter = implement(previewContract).router({
  preview: {
    css: implement(previewContract).preview.css.handler(
      async ({ input }) => await generatePreview(input),
    ),
  },
});
