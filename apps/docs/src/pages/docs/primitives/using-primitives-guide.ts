export const usingPrimitivesGuide = [
  {
    id: "tags",
    title: "Write native markup, apply the primitive",
    text: `Use the native HTML element for behavior and accessibility, and call the primitive that styles it. A primitive returns class names for the markup you write; the element, its label, attributes and events stay yours. Use \`class\` in HTML, Solid, Svelte or Vue; in React use \`className\`.

\`button()\`, \`field()\` and \`icon()\` return one class string. Multi-part primitives such as \`card()\` return an object of **slots**: each property names the class for one part of the markup, such as \`root\`, \`title\`, \`footer\` or \`figure\`. Render only the parts you need.

\`\`\`tsx title="src/profile-panel.tsx"
import { icon } from "@<your-design-system>/icons";
import { button, card, field, label } from "@<your-design-system>/primitives";

export function ProfilePanel() {
  const frame = card({ padding: "compact" });

  return (
    <form class={frame.root}>
      <span class={frame.title}>Profile</span>
      <label class={label()}>
        <span>Display name</span>
        <input type="text" class={field()} value="Ada Lovelace" />
      </label>
      <div class={frame.footer}>
        <button type="button" class={button({ tone: "primary" })}>
          Save changes
        </button>
        <button type="button" class={button({ tone: "secondary" })}>
          Cancel
        </button>
        <button
          type="button"
          class={button({ tone: "ghost", size: "sm" })}
          aria-label="Refresh"
        >
          <span class={icon("refresh", { size: "sm" })} aria-hidden="true"></span>
        </button>
      </div>
    </form>
  );
}
\`\`\`

Replace \`@<your-design-system>\` with your design system’s import name. The preview below shows the card slots, field, label and action buttons together.`,
  },
  {
    id: "variants",
    title: "Choose a variant, leave states on the element",
    text: `A **variant** is a named choice a primitive declares for its look. Pass the options in the call; omit them for the default. For example, \`button\` offers \`tone\` including \`primary\`, \`secondary\`, \`danger\`, \`ghost\` and \`bare\`, \`size\` from \`xs\` to \`lg\` plus \`icon\`, and \`width: "full"\`. \`field\` offers \`size\` from \`sm\` to \`lg\` and \`bare: "true"\`. The primitive’s TypeScript signature lists its exact options; unknown values are reported by the build and [lints](/docs/tooling/lints).

A **state** describes the element as someone uses it. It stays on the native element as an attribute rather than becoming a variant: \`disabled\` on a button or field, \`type="reset"\` on a form button, \`aria-pressed\` on a toggle, \`open\` on a disclosure, \`aria-invalid="true"\` on a field. The primitive supplies the style for that state. For an invalid field, connect the message with \`aria-describedby\`:

\`\`\`tsx title="src/email-field.tsx"
import { ui } from "@spinjs/spin";
import { field, label } from "@<your-design-system>/primitives";
import { tokens } from "@<your-design-system>/tokens";

export function EmailField() {
  return (
    <label class={label()}>
      <span>Email</span>
      <input
        type="email"
        class={field()}
        value="not-an-address"
        aria-invalid="true"
        aria-describedby="email-error"
      />
      <small
        id="email-error"
        class={ui({
          color: tokens.color.semantic.error,
          textStyle: "caption",
        })}
      >
        Enter a complete email address.
      </small>
    </label>
  );
}
\`\`\`

The preview below also shows a disabled field; the primitive styles it from the native \`disabled\` attribute.`,
  },
  {
    id: "discovery",
    title: "Find the primitive and its options",
    text: `Browse [the component catalog](/components?kind=primitives) for each shipped primitive, its markup and its options. From a terminal, list the same names:

\`\`\`bash title="List primitives"
npx spin primitive list
\`\`\`

Import primitives from your design system’s \`primitives\` entry, such as \`@<your-design-system>/primitives\`, and icons from \`@<your-design-system>/icons\`. The catalog shows the shipped set; a project that copied a primitive can offer different options, which your editor’s types show. To copy a definition for local edits, see [Custom primitives](/docs/primitives/custom-css).`,
  },
  {
    id: "theme",
    title: "Change the design once",
    text: `Primitives spend the theme’s tokens. Change \`color.primary\` and every primary button follows; change \`radius.control\` and every control rounds together; change \`font.style.label\` and label typography changes across the app. [Light and dark modes](/docs/theme/modes), [alternate palettes](/docs/theme/facets) and [density](/docs/theme/density) flow through the same primitives with no markup changes.

Edit values in [your project’s Studio](/docs/getting-started/design-systems#open-your-project-in-studio) or in the [theme files](/docs/theme/customization). Use a utility for a change in one place and the theme for a change that should apply everywhere.`,
  },
  {
    id: "layout",
    title: "Style with the primitive, place with layout",
    text: `A primitive owns the control’s internal contract: padding, border, focus ring, typography and the size or width options it exposes. The page owns where the control sits and any property the primitive does not expose. Keep that spacing or placement in a \`ui()\` call and combine it with the primitive class using \`cx()\`:

\`\`\`ts title="src/actions.ts"
import { cx, ui } from "@spinjs/spin";
import { button } from "@<your-design-system>/primitives";
import { tokens } from "@<your-design-system>/tokens";

export const saveButton = cx(
  button({ tone: "primary" }),
  ui({ marginTop: tokens.spacing[4] }),
);
\`\`\`

Use the primitive’s own option first when it offers one—for example \`button({ width: "full" })\`—rather than overriding that property with \`ui()\`. If the button itself needs a new option, or every instance changes, [customize its definition](/docs/primitives/custom-css) instead of styling around it.`,
  },
];
