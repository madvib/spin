import { THEMES_SNIPPETS } from "./themes.snippets.ts";

export const modeGuide = [
  {
    id: "model",
    title: "Switch the page or just one section",
    text: `A **mode** gives the same theme a different set of token values. A booking summary can use \`color.surface\` for its background and \`color.text\` for its copy in both modes. The browser switches the values when you change \`data-mode\`.

For the whole page, set the attribute on \`<html>\`. If your app already has an appearance setting, apply it when that setting changes:

\`\`\`js title="src/appearance.js"
document.documentElement.dataset.mode = "dark";
\`\`\`

For a preview, put \`data-mode="dark"\` on the preview container instead. The rest of the page keeps its current mode. Remove the attribute to follow the page again.

The attribute changes token values. It doesn’t paint a background on an otherwise transparent container. Apply the [surface and text colors](/docs/theme/palettes) to the container so both change together.`,
  },
  {
    id: "switching",
    title: "Let the reader choose",
    text: `If you don’t already have an appearance control, [copy and register](/docs/components/overview) Spin’s Mode Picker:

\`\`\`bash
npx spin component copy mode-picker basic
\`\`\`

Render the tag the copy command reports. In a local design system, the command adds missing icons to the active brand’s \`icons.json\` and keeps your existing mappings.

For a theme with light and dark modes, the picker offers three **preferences**: light, dark and system. It remembers the choice in local storage under \`spin:mode\` by default.

**System is a preference, not a third palette.** With system selected, the picker follows the device’s color scheme. It writes \`light\` or \`dark\` to \`<html data-mode>\` and updates it when the system setting changes.

If you listen for the picker’s \`value-change\` event, \`event.detail.value\` is the preference and \`event.detail.resolvedMode\` is the mode on screen. Save the preference if you’re syncing it to an account. Saving the resolved mode would turn a choice of system into a fixed setting.`,
  },
  {
    id: "startup",
    title: "Apply the preference before first paint",
    text: `The picker runs when the component connects. If the browser has already painted the page, a reader who chose dark mode may briefly see a light page.

If the server knows the resolved mode, render it on \`<html>\` in the initial response. Otherwise, for a two-mode theme using the picker’s default storage key, place this script early in \`<head>\`, before the stylesheet and app scripts:

\`\`\`html title="index.html"
${THEMES_SNIPPETS.initialMode}
\`\`\`

The script uses a saved light or dark choice first. For system, a first visit or unavailable storage, it reads the device preference. It runs once. The picker handles subsequent changes. If your site restricts inline scripts, authorize this one with your content security policy’s nonce or hash.`,
  },
  {
    id: "overrides",
    title: "Give a token a dark value",
    text: `Most of the time you can use the modes your [design language](/docs/theme/overview) supplies. To change a role, edit the brand in [your project’s Studio](/docs/getting-started/design-systems#open-your-project-in-studio) or set the token’s base \`$value\` and its \`$modes.dark\` override together.

\`\`\`json title="spin/your-brand/tokens.json"
${THEMES_SNIPPETS.linkOverride}
\`\`\`

Here, links use the light primary color in light mode and the dark accent in dark mode. The braces refer to another token, so the link follows changes to that color. Supplying a new \`$value\` replaces the inherited token, including its mode overrides.`,
  },
  {
    id: "invariance",
    title: "Keep the layout stable",
    text: `A reader switching to dark mode should keep their place. Spin’s [theme checks](/docs/theme/validation) allow changes to colors, shadows and focus rings, but flag changes to spacing, type sizes and other layout values between modes.

For a more compact layout, use [Density](/docs/theme/density). For another set of colors with its own light and dark values, use an [alternate palette](/docs/theme/facets).`,
  },
];
