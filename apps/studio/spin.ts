import studioTheme from "./theme.json" with { type: "json" };

/**
 * The studio's chrome is themed by its own static theme. Project themes
 * are injected at runtime by the preview surface, so editing one cannot
 * restyle the tool doing the editing.
 */
export default {
  themes: { studio: studioTheme },
};
