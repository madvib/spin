export const customPrimitivesGuide = [
  {
    id: "decide",
    title: "Decide where the change belongs",
    text: `A primitive is a reusable recipe for styling one native element. Before adding one, choose the smallest layer that can own the change:

- **One placement.** Add spacing, width, position or another local style with \`ui()\` or a [layout pattern](/docs/utilities/patterns). [Using primitives](/docs/primitives/using) covers combining primitives with layout.
- **The whole product.** Change a token in the [theme](/docs/theme/overview) or [your project’s Studio](/docs/getting-started/design-systems#open-your-project-in-studio). Every primitive that uses it will pick up the change.
- **A new option on an element.** Customize a shipped primitive or define a new one when every use should share the same variants and states.
- **New behavior.** Write a [Spin component](/docs/components/overview) when you need state, keyboard handling or events; a primitive styles markup and does not add behavior.`,
  },
  {
    id: "copy",
    title: "Copy a shipped primitive when it is close",
    text: `Run \`npx spin primitive copy button\` in a project using a local design system. It writes the shipped definition to \`spin/primitives/button.primitive.ts\`, which you own and can edit. Your existing imports from \`@<your-design-system>/primitives\` stay the same, and the copy overrides the built-in definition by name.

\`\`\`bash title="Copy a shipped primitive"
npx spin primitive copy button
\`\`\`

Keep the variants your app already uses when you edit the copy: the shipped definition is replaced, not merged. To see every definition, its origin and whether it is active, run \`npx spin primitive list\`:

\`\`\`bash title="List primitives and their status"
npx spin primitive list
\`\`\`

For a multi-part primitive with named slots, copy one such as \`card\` and edit its \`defineSlotPrimitive\` slots.`,
  },
  {
    id: "write",
    title: "Write a primitive from scratch",
    text: `A primitive is a \`definePrimitive\` call in a \`.primitive.ts\` file inside your design system’s primitives directory—\`spin/primitives/\` in a local design system, or the primitives directory a shared design system resolves. Import \`definePrimitive\` from \`@spinjs/spin\` and tokens from your design system’s tokens entry. Use theme tokens for color, spacing, shape and type roles, and CSS keywords for properties like display and position.

\`\`\`ts title="spin/primitives/callout.primitive.ts"
import { definePrimitive } from "@spinjs/spin";
import { tokens } from "@<your-design-system>/tokens";

export const callout = definePrimitive("callout", {
  base: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacing[2],
    textStyle: "body",
    color: tokens.color.text,
    backgroundColor: tokens.color.surface_raised,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    borderRadius: tokens.radius.surface,
    padding: tokens.spacing[4],
  },
  variants: {
    tone: {
      quiet: { backgroundColor: tokens.color.surface },
      loud: {
        backgroundColor: tokens.color.primary,
        color: tokens.color.on_primary,
        borderColor: tokens.color.primary,
      },
    },
  },
  defaultVariants: { tone: "quiet" },
});
\`\`\`

Replace \`@<your-design-system>\` with your design system’s import name. Calling \`callout()\` uses the default \`quiet\` tone; \`callout({ tone: "loud" })\` selects the loud variant and returns the class names for the element. Your design system exports \`callout\` from its primitives entry, and the generated types supply the variant options in your editor.

The compiler reads definitions from source instead of running them. Keep values as literals, theme tokens, constants declared in the same file, or Spin’s value helpers such as \`side()\`, \`mix()\`, \`add()\` or \`animate()\`. Computed runtime expressions or values imported from another module make the definition non-analyzable: the build reports it at that file instead of guessing styles. Unknown token paths are reported by both the type check and the build.`,
  },
  {
    id: "boundary",
    title: "How Spin finds your definition",
    text: `There is no import manifest to update. Spin collects every \`.primitive.ts\` file from the resolved primitives directories, in this order:

1. Directories declared by a shared design system or a \`spin.ts\` integration.
2. The local design system’s \`spin/primitives/\` directory, or its configured themes directory.
3. \`lib/primitives/\` for definitions that belong only to the app.

Later directories win when two definitions use the same name, so a local \`spin/primitives/button.primitive.ts\` overrides the shipped definition. The same set feeds the build, generated editor types, lints and Studio; \`npx spin primitive list\` shows each definition’s origin, active state and file.

Browse the shipped primitives in [the component catalog](/components?kind=primitives). For interactive controls built with Spin’s runtime, see [Components](/docs/components/overview).`,
  },
];
