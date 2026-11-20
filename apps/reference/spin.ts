import { designLanguages } from "@spinjs/theme";

/**
 * The reference renders every design language, forked by `spin/<brand>/`
 * at this root — the same files the studio edits — so a theme change in
 * the studio re-themes this app. Languages arrive as values through the
 * integration, never by silent merge.
 */
export default {
  themes: { ...designLanguages },
};
