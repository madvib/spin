export const surfaceGuide = [
  {
    id: "layers",
    title: "Surfaces create layers",
    text: `A page rests on \`color.surface\`. A card, menu or floating panel sits above it on \`color.surface-raised\`. A well inside either layer—a code block, a segmented track or a recessed toolbar—uses \`color.surface-sunken\`. Each role resolves to the value the current mode and palette give it, so the same markup keeps its hierarchy in every brand.

Pair every layer with \`color.text\` for primary copy and \`color.text-muted\` for secondary labels. When a color fills a background, use the matching \`on-*\` role instead; [Colors](/docs/theme/palettes) explains those pairs. Borders have separate jobs too: \`color.border\` draws hairlines and dividers, \`color.border-control\` frames controls such as buttons, and \`color.border-strong\` marks stronger boundaries such as inputs and hovered cards. A raised surface reads as raised with a shadow token such as \`shadow.sm\`; a floating panel can step up to \`shadow.lg\`.

Spin's [primitives](/docs/primitives/overview) already apply these roles—a field reads \`color.field\` and \`color.border-strong\`, while a dialog backdrop uses \`color.scrim\`. When you style a native element yourself, start from the same roles rather than raw color values.

\`\`\`ts title="src/panel.ts"
import { ui } from "@spinjs/spin";
import { tokens } from "@<your-design-system>/tokens";

export const panel = ui({
  backgroundColor: tokens.color.surface_raised,
  color: tokens.color.text,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  borderRadius: tokens.radius.lg,
  boxShadow: tokens.shadow.sm,
  padding: tokens.spacing[4],
});

export const well = ui({
  backgroundColor: tokens.color.surface_sunken,
  color: tokens.color.text,
  borderRadius: tokens.radius.md,
  padding: tokens.spacing[3],
});
\`\`\`

Replace \`@<your-design-system>\` with your design system’s import name.`,
  },
  {
    id: "alpha",
    title: "Choose what becomes transparent",
    text: `The \`opacity\` property fades an entire element: its background, border, icon, text and children. That is what you want when a whole group should become semi-transparent, but it makes text harder to read when only the surface needed a lighter color.

To tint one property, use \`mix()\` from \`@spinjs/spin\`. It combines two color tokens, or a token and \`"transparent"\`, into a CSS \`color-mix()\` value that follows the active theme:

\`\`\`ts title="src/notice.ts"
import { mix, ui } from "@spinjs/spin";
import { tokens } from "@<your-design-system>/tokens";

export const notice = ui({
  backgroundColor: mix(tokens.color.primary, "transparent", 12),
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: mix(tokens.color.primary, "transparent", 40),
  color: tokens.color.text,
  borderRadius: tokens.radius.md,
  padding: tokens.spacing[3],
});
\`\`\`

The percentage belongs to the first color: \`mix(tokens.color.primary, "transparent", 12)\` is 12% primary mixed with 88% transparent. The text stays fully opaque because \`opacity\` is never set, and the tint follows palette and mode changes because it mixes the token variables.

Validation compares token colors, not the pixels produced by transparency, so check text over a tint or image in the browser. See [Theme Validation](/docs/theme/validation).`,
  },
  {
    id: "modes",
    title: "Scope a mode to one container",
    text: `A [mode](/docs/theme/modes) can change token values for a whole page or for one container. Set \`data-mode\` to \`dark\` or \`light\` on an element to scope the mode there. The container and everything inside resolve color roles to that mode’s values; remove the attribute to inherit the surrounding mode again.

The attribute selects values; it does not paint a background or set text on its own. Style the container with surface and text roles so its background and copy switch together:

\`\`\`tsx title="src/scoped-preview.tsx"
import { ui } from "@spinjs/spin";
import { tokens } from "@<your-design-system>/tokens";

const panel = ui({
  backgroundColor: tokens.color.surface,
  color: tokens.color.text,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  borderRadius: tokens.radius.lg,
  padding: tokens.spacing[4],
});

export function ScopedPreview() {
  return (
    <div data-mode="dark" class={panel}>
      <p>This panel resolves the theme’s dark values.</p>
    </div>
  );
}
\`\`\`

The same mechanism selects an [alternate palette](/docs/theme/facets) with \`data-palette\`; palettes and modes compose on the same container. See [Light & Dark Modes](/docs/theme/modes) for page-level appearance and token overrides.`,
  },
];
