export const adoption = [
  {
    id: "frameworks",
    title: "Keep your framework and routing",
    text: `Spin doesn’t replace your application framework, router, state management, or data fetching. You call Spin from the code you already write.

A [primitive](/docs/primitives/using) styles a native HTML element and returns a class name. Pass it to \`class\` or \`className\` in React, Vue, Solid, Svelte, or plain JavaScript. Layout calls and tokens work the same way:

\`\`\`ts title="src/box-office/toolbar.ts"
import { ui } from "@spinjs/spin";
import { tokens } from "@<your-design-system>/tokens";
import { button } from "@<your-design-system>/primitives";

export const toolbarStyle = ui({ display: "flex", gap: tokens.spacing[2] });
export const saveButton = button({ tone: "primary" });
\`\`\`

Replace \`@<your-design-system>\` with the import name you chose in Studio. Interactive components you copy are compiled to custom elements, so one can also be used from another framework. [Components](/docs/components/overview) covers registering them before rendering and passing props and events.`,
  },
  {
    id: "build",
    title: "Keep your build and limit the checked files",
    text: `Add Spin’s plugin to your existing bundler configuration and keep your other plugins. Your bundler still owns module resolution, TypeScript, CSS, and framework compilation; [Bundler Setup](/docs/getting-started/install) shows the configuration for each supported tool.

The shared choices live in \`spin.ts\`: the active brand and which source folders Spin checks. If Studio created this file when you added Spin to the app, add \`include\` to start with the area you’re working on and leave older screens out for now. Replace \`your-brand\` with your first brand name:

\`\`\`ts title="spin.ts"
import designSystem from "./spin/index.ts";

export default designSystem({
  brand: "your-brand",
  include: ["src/box-office/**", "!src/box-office/legacy/**"],
});
\`\`\`

By default, Spin rejects direct imports of ordinary CSS files inside the checked area. The patterns above let you keep importing \`src/box-office/legacy/forms.css\` while you migrate the rest of the box office. Spin checks the CSS file’s path, not the path of the file that imports it.`,
  },
  {
    id: "styles",
    title: "Add the stylesheet alongside your existing CSS",
    text: `Load your design system’s stylesheet once where the app loads global CSS:

\`\`\`ts title="src/main.ts"
import "@<your-design-system>/styles.css";
\`\`\`

Replace \`@<your-design-system>\` with your design system’s import name. Both stylesheets apply to the whole document. The \`include\` patterns limit build checks, not the CSS cascade. If your app sets defaults for buttons, headings, or form controls, check their order and specificity on both migrated and existing screens.`,
  },
  {
    id: "components",
    title: "Bring your design system, keep your component library",
    text: `Start from a design language in [your project’s Studio](/docs/getting-started/design-systems#open-your-project-in-studio). Adjust its colors, type and icons to match the brand you already have. Keep your existing buttons, fields, selects and layout components.

Use Spin’s primitives and \`ui()\` in new work or on a control you’re already changing. [Copy a Spin component](/docs/components/overview) when you need its interaction or markup, and compare its keyboard behavior, events, and form submission with the control it replaces. To share the same choices across several apps, see how a [design system becomes a package](/docs/getting-started/design-systems).`,
  },
  {
    id: "agents",
    title: "Give your coding agent the same definitions",
    text: `Connect Spin’s MCP server so your agent can look up the tokens and components available in this app. Use a skill for instructions you want it to follow each time, such as checking for a matching control before adding one. [Working with agents](/docs/tooling/mcp) walks through giving feedback and reviewing a change.`,
  },
] as const;
