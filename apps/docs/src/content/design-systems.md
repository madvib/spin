Spin creates a design system before it creates UI. That design system is the contract that turns visual decisions into the utilities, primitives, and components your application uses.

It replaces the design-to-development handoff with one source of truth that humans, code, and coding agents can all spend.

## What Spin creates

A design system moves through four layers:

1. **Design language** — a complete starting design: color, type, spacing, shape, motion, and element defaults.
2. **Brand** — the decisions your product owns, layered over that language.
3. **Resolved theme** — the brand plus the active mode, palette, and density, resolved into CSS custom properties.
4. **UI vocabulary** — atomic utilities, semantic primitives, and portable interactive components that read the resolved theme.

Change a decision at the source and every layer that spends it follows.

## How an app consumes it

A generated project selects its design system and brand in `spin.ts`:

```ts
import designSystem from "./spin/index.ts";

export default designSystem({
  brand: "acme",
});
```

The bundler compiles that contract into the stylesheet imported by the app:

```ts
import "spin/styles.css";
```

Markup then spends the result:

```html
<button type="button" class="primary">Create release</button>
```

The button does not name a color, radius, or font size. The design system already decided them.

## Studio is the human surface

Designers shape the brand in [Studio](/studio) against real primitives and components. The preview, contrast checks, and explicit save flow are the primary authoring experience.

The token files are the durable result, not the starting requirement. Read [Themes & Tokens](/docs/theme/overview) when you want to understand or edit the contract directly.

## Coding agents spend the same contract

Agents use the same utility vocabulary, primitive contracts, component recipes, and verification rules. They do not invent a parallel design language.

Studio is also where agent-authored brand drafts can be reviewed before they are saved. The design system remains the shared boundary between human direction and generated implementation.

## Share the system across apps

A design-system package exports the same contract to every app that consumes it:

```ts
// packages/design/spin/index.ts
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

The prefix names compiled project components. `include` scopes build checks and lints to the app files that have migrated.

A package can extend another design system and override only the decisions it changes:

```ts
import base from "@acme/base-design";
import manifest from "./manifest.gen.ts";

export default createDesignSystem(manifest, {
  extends: base,
  prefix: "acme",
});
```

Upstream packages are read-only in consuming apps. To customize one app without changing the shared system, use **Save as project theme** in Studio to create a local fork.

## What you do not need yet

You do not need to author a design-system package to use Spin. A generated app already has an embedded design system, and Studio can shape it without leaving the browser.

Learn the token model when you need direct control. Learn package authoring when more than one app needs to share the same contract.
