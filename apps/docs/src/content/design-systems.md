Spin generates a styling setup before you write screens. That setup — tokens, utilities, styled tags, and copied components — reads from one place, so a color or type change applies everywhere instead of per file.

Instead of handing a static mockup to developers, the brand tokens are the shared reference. Designers edit them in Studio, developers and coding agents use the class names they produce, and the production build fails on names the brand cannot produce.

## What Spin creates

The setup has four layers:

1. **Starting design** — a complete set of defaults: color, type, spacing, shape, motion, and element styles.
2. **Brand** — the choices for your product, layered over those defaults and stored as token JSON.
3. **Resolved theme** — the brand plus the active mode, palette, and density, resolved into CSS custom properties.
4. **Utilities, styled tags, and components** — atomic classes for layout, semantic HTML that arrives styled, and portable interactive components that read the resolved theme.

Change a token and every layer that reads it updates on the next dev reload or build.

## How an app uses it

A generated project picks its brand in `spin.ts`, the file at the project root that names the active brand:

```ts
import designSystem from "./spin/index.ts";

export default designSystem({
  brand: "acme",
});
```

The bundler turns that selection into the stylesheet the app imports:

```ts
import "<brand>-ui/styles.css";
```

Markup uses the result:

```html
<button type="button" class="primary">Create release</button>
```

The button does not name a color, radius, or font size. The brand already decided them.

## Edit the brand visually in Studio

Designers change the brand in [Studio](/studio), seeing real tags and components as they edit. Contrast checks and an explicit save step are part of that page.

Saving writes the token files. Those files are the durable result, not the starting requirement. Read [Themes & Tokens](/docs/theme/overview) when you want to edit the token JSON directly.

## Coding agents use the same class names

Agents use the same utility names, tag styles, component examples, and build checks. They do not invent a parallel set of styles.

Studio is also where you review a brand draft an agent produced before it is saved. The token files stay the shared boundary between human direction and generated output.

## Share the setup across apps

A design-system package exports the same configuration to every app that consumes it:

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

The prefix names the custom elements the compiler generates (for example `<acme-select-basic>`). `include` limits build checks and lints to the app files that have migrated.

A package can extend another design system and override only the decisions it changes:

```ts
import base from "@acme/base-design";
import manifest from "./manifest.gen.ts";

export default createDesignSystem(manifest, {
  extends: base,
  prefix: "acme",
});
```

Upstream packages are read-only in consuming apps. To customize one app without changing the shared setup, use **Save as project theme** in Studio to create a local copy.

## What you do not need yet

You do not need to author a design-system package to use Spin. A generated app already has an embedded setup, and Studio can change it without leaving the browser.

Learn the token model when you need direct control. Learn package authoring when more than one app needs to share the same brand.
