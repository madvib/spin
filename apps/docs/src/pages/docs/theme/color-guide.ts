export const colorGuide = [
  {
    id: "roles",
    title: "Choose a color by what it means",
    text: `A **color role** is a [token](/docs/theme/overview) that describes where a color belongs. Two roles can share a value today and change independently later.

> **Example:** In a booking flow, the selected showtime and the button to reserve seats might both be blue. Use \`color.selected\` for the choice and \`color.primary\` for the button. If the brand switches to orange buttons, the selected time can stay blue. Once the reservation goes through, \`color.semantic.success\` tells the customer it’s confirmed.

Start with the role closest to the decision you’re making:

- **Where does the content sit?** Use \`color.surface\` for the page and \`color.surface-raised\` for a card or dialog. Use \`color.text\` for the main copy on either surface.
- **What can the reader do?** Use \`color.link\` for links and \`color.primary\` for the main action. A [primitive](/docs/primitives/overview) like a primary button already applies its colors.
- **What’s happening now?** Selection, keyboard focus and status can all coexist. Keep \`color.selected\` for the current choice, \`color.focus-ring\` for keyboard navigation and the \`color.semantic\` roles for feedback.`,
  },
  {
    id: "pairs",
    title: "Pair the text with its background",
    text: `You can show a confirmation as colored text on the page or give the whole message a colored background. The same success color changes jobs:

- **As text**, \`color.semantic.success\` needs to contrast with the page, \`color.surface\`.
- **As a background**, \`color.semantic.success\` needs text that contrasts with it. That’s the job of \`color.on-semantic-success\`. Don’t assume white text will work in both modes.`,
  },
  {
    id: "styles",
    title: "Use the pair in a style",
    text: `For a custom confirmation message, set both properties in the same [ui() call](/docs/utilities/overview). Setting the background alone leaves the text color to the surrounding page.

\`\`\`ts title="src/booking/confirmation.ts"
import { ui } from "@spinjs/spin";
import { tokens } from "@<your-design-system>/tokens";

export const confirmation = ui({
  backgroundColor: tokens.color.semantic.success,
  color: tokens.color.on_semantic_success,
});
\`\`\`

Replace \`@<your-design-system>\` with your design system’s import name. Dots in the token path separate properties. Hyphens become underscores, so \`color.on-semantic-success\` becomes \`tokens.color.on_semantic_success\`.

The same class works in [light and dark modes](/docs/theme/modes). The browser picks up the values for the current mode from your theme.`,
  },
  {
    id: "authoring",
    title: "Change a color across the brand",
    text: `Open **Colors** in [your project’s Studio](/docs/getting-started/design-systems#open-your-project-in-studio) and select the role you want to change. Use **Inspector** to edit it and **Contrast** to review the pairs that use it. If you change the success color, check both the plain text and the filled message in each mode.

Spin’s theme contract calls for at least **4.5:1** contrast for both success pairs above. That check compares token values. It can’t tell you whether a photo behind the text or reduced opacity on a parent makes the message hard to read. Check the [rendered surface](/docs/utilities/surfaces) too.

For a local design system, Studio saves brand overrides in \`spin/<brand>/tokens.json\`. If you [edit the file directly](/docs/theme/customization), review the base value and any \`$modes.dark\` override together. Run \`npx spin brand analyze\` to [check the result](/docs/theme/validation).

If only one section needs different colors, use an [alternate palette](/docs/theme/facets) on its container. The same roles then take on new values inside that section without changing the rest of the app.`,
  },
];
