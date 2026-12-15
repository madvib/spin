export const adoption = [
  {
    id: "stages",
    title: "Pick a small screen you can compare",
    text: `A settings form is a good first experiment. It has labels, spacing and a couple of actions, and you can tell quickly if the new version behaves like the old one. Keep your current routing, data fetching and validation.

Take a screenshot and try the form with the keyboard before you start. Commit your current changes, then follow [Bundler Setup](/docs/getting-started/install). These examples use the brand and element prefix \`acme\`. If you already use Spin, start with the [0.3 upgrade](#upgrade-0-3) or the [0.2 alpha upgrade](#upgrade-0-2).`,
  },
  {
    id: "scope",
    title: "Limit checks before you change a screen",
    text: `Add \`include\` to your existing configuration in \`spin.ts\`. This example checks the checkout folder but leaves its older screens alone:

\`\`\`ts
import designSystem from "./spin/index.ts";

export default designSystem({
  brand: "acme",
  include: ["src/checkout/**", "!src/checkout/legacy/**"],
});
\`\`\`

Import \`"acme-ui/styles.css"\` once in your entry file. The patterns limit which **source files** Spin checks. They don’t isolate CSS in the browser. Compare a page outside checkout too, especially if your existing stylesheet sets defaults for all buttons or headings.`,
  },
  {
    id: "utilities",
    title: "Start with the space between controls",
    text: `Try a single container. Leave its children in their existing components while you change the layout.

\`\`\`tsx
import { ui } from "@spinjs/runtime";
import { tokens } from "acme-ui/tokens";

const actions = ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2] });
\`\`\`

Pass \`actions\` to the container’s \`class\` or \`className\`. Use the spacing scale in Studio to match the rest of your app.`,
  },
  {
    id: "patterns",
    title: "Reuse a layout",
    text: `When several screens need the same arrangement, use a [layout pattern](/docs/utilities/patterns) such as \`Row({ gap: tokens.spacing[2] })\` from \`@spinjs/runtime\`. Share a named result rather than copying the same style settings across pages.`,
  },
  {
    id: "primitives",
    title: "Replace the appearance of one control",
    text: `Keep the button, its type and any event handlers. Replace the old styling with a call to a [primitive](/docs/primitives/using), Spin’s name for a function that styles an HTML element:

\`\`\`tsx
import { button } from "acme-ui/primitives";

<button type="submit" className={button({ tone: "primary" })}>Save</button>
\`\`\`

Check focus, disabled and error states. Once the form works, run your production build. Add the next folder to \`include\` when you’re ready.`,
  },
  {
    id: "components",
    title: "Keep working controls until you need something else",
    text: `There’s no requirement to replace native selects or an existing component library. If you want a more customizable picker, [copy a select](/docs/components/overview) and compare its keyboard behavior, change events and form submission with your current control.`,
  },
  {
    id: "upgrade-0-3",
    title: "Upgrading from 0.3",
    text: `Save your local edits, especially changes to copied components. Upgrade the development tools and runtime together. Use a separate 0.4 project as a reference for configuration rather than initializing over your app.

\`\`\`bash
npm install -D @spinjs/dev@0.4
npm install @spinjs/runtime@0.4
npm uninstall @spinjs/components
\`\`\`

Read the active brand in \`spin.ts\`. For \`acme\`, update your imports as follows. If you set \`specifierPrefix\`, use that instead of \`acme-ui\`.

| Before | In 0.4 |
| --- | --- |
| Plugin from \`@spinjs/dev\` or \`@spinjs/dev/vite\` | \`import { spin } from "@spinjs/dev/plugin"\` |
| \`@spinjs/components/select\` | \`@spinjs/runtime/select\` |
| Style helpers, actions and prop helpers | \`@spinjs/runtime\` |
| \`spin/styles.css\` or \`spin.css\` | \`acme-ui/styles.css\` |
| \`spin/tokens\` and \`spin/icons\` | \`acme-ui/tokens\` and \`acme-ui/icons\` |
| \`spin/primitives\` or \`@spinjs/runtime/primitives\` | \`acme-ui/primitives\` |
| \`spin/components\` | \`acme-ui/components\` |

Replace string utilities such as \`p-4\` with \`ui({ padding: tokens.spacing[4] })\`. Put \`field()\` on inputs and \`button()\` on buttons that relied on automatic styling. The generated stylesheet is an import, not a file you maintain.

For each edited component, compare your copy with the new example. In a select template, use \`import { select } from "@spinjs/runtime/select"\` instead of importing a local presentation file. If you wrote custom behavior using the old factory directly, its name now ends in \`Machine\`, for example \`sliderMachine\`. Replace controller calls with [methods on the element and change events](/docs/components/element-api).

Restart your dev server to refresh types. Run your build, then open a migrated control, make a selection with the keyboard and verify the submitted value. A successful build alone can’t tell you whether the tag was registered.`,
  },
  {
    id: "upgrade-0-2",
    title: "Upgrading from 0.2 alpha",
    text: `Follow the package and import changes above. Then look for copied HTML templates in \`src/lib/components\`. Renaming the extension won’t migrate them. Keep the same custom element prefix, copy a current example and reapply your changes to the new file:

\`\`\`bash
npx spin component copy select basic
\`\`\`

By default the result is \`spin/components/select/basic.spin\`. Compare the attributes, events and styling on each part. For example, the old \`getTriggerProps()\` call is now \`Trigger()\`. Import \`"acme-ui/components"\` before your framework renders. Check the result in a browser before removing the old template.`,
  },
] as const;
