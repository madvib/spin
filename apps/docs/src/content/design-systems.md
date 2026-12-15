You don’t need a separate package or a complete style guide to start. The theme you get from `spin init` already covers buttons, fields, text and layout. Try changing one thing you recognize, such as the color of your main action.

## Make a choice once

A **design language** is your starting point. For example, Minimal gives you understated controls, while Editorial uses more distinctive typography. Your **brand** is the set of choices you make on top of those defaults. A **token** is a name for one choice, such as `color.primary`.

Open Studio from your app, change the primary color, and look at a button in light and dark mode before you save. Studio writes the change to `spin/acme/tokens.json` for a brand called `acme`. You can also [edit that file directly](/docs/theme/customization). Both approaches give you a change you can review in version control.

## Use that choice in your app

The `spin.ts` file at the project root selects the brand:

```ts
import designSystem from "./spin/index.ts";

export default designSystem({ brand: "acme" });
```

Import the styles once in your app entry:

```ts
import "acme-ui/styles.css";
```

Use the button function in any screen that needs a primary action. Here's a React example:

```tsx
import { button } from "acme-ui/primitives";

<button type="submit" className={button({ tone: "primary" })}>
  Send invitation
</button>
```

The button asks for a role, not a particular blue. Spin reads the color for the current mode. You can change that color without searching your app for old values. A [coding agent](/docs/tooling/mcp) can look up the same options and propose a new color in Studio for you to review before saving.

## Share the setup across apps

If only one app needs your brand, you can stop here. If several apps should use the same buttons and colors, move the design system into a package. Export the setup from the package entry:

```ts
import { createDesignSystem } from "@spinjs/dev/design-system";
import manifest from "./manifest.gen.ts";

export default createDesignSystem(manifest, { prefix: "acme" });
```

Each app selects the package in its own `spin.ts`:

```ts
import designSystem from "@acme/design";

export default designSystem({
  brand: "acme",
  include: ["src/**", "!src/legacy/**"],
});
```

The prefix names custom elements like `<acme-select-basic>`. The `include` patterns tell Spin to check files under `src` except those in `src/legacy`. If the package sets a `specifierPrefix` like `@acme/ds`, import `@acme/ds/styles.css` and `@acme/ds/primitives` in place of the `acme-ui` imports above.

Studio treats a shared package as read-only in the apps that use it. To customize one app without changing the others, choose **Save as project theme** to create a local copy.
