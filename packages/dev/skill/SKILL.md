---
name: spin
description: |
  Build and verify UI in a Spin project from its design system: semantic
  primitives, atomic utilities, portable components, Studio, MCP, and the
  production build gate.
---

# Building UI with Spin

Spin starts with a design system. Tokens define the visual contract; utilities,
primitives, and components spend it. Markup never repaints the design system.

## Start with the project

- Read the root `spin.ts` integration. It selects the design system, brand,
  utilities, component directories, and governance scope.
- Use Studio for visual authoring and review. It is the intended human surface;
  do not begin by inventing DTCG JSON.
- Use `@spinjs/dev/design-system` for the built-in system or
  `createDesignSystem(manifest)` for a custom package.
- Static shortcuts live in `spin/shortcuts.json`.
- `spin/styles.css` is the import manifest. It selects reset, theme, primitives,
  utilities, and local primitive sheets; authored rules belong in
  `spin/primitives/*.css`.

While Spin coexists with another UI system, `include` in `spin.ts` can scope
governance to Spin-owned files. An excluded file is not verified by Spin.
When migration is complete, remove exclusions for the migrated code. Omitted
`include` governs every app file; design-system files are always governed.

## Primitives first

Write native HTML and Spin custom elements instead of rebuilding controls from
generic containers:

```html
<button type="button" class="primary">Save change</button>
<input type="text" />
<card>
  <card-header>
    <card-title>Release</card-title>
  </card-header>
</card>
```

For an exclusive accordion, let the browser own disclosure state:

```html
<details name="faq">
  <summary>When does the release ship?</summary>
  <p>After the checks pass.</p>
</details>
<details name="faq">
  <summary>How do I roll back?</summary>
  <p>Promote the previous release.</p>
</details>
```

A primitive owns its visual baseline. Use its declared variants and size steps;
do not repaint its skin or typography with utilities. Change the theme token when
the decision should apply everywhere.

## Utilities compose the layout

Use atomic classes for arrangement, spacing, sizing, surfaces, and motion:

```html
<div class="flex items-center justify-between gap-4 rounded-lg border bg-surface p-4">
  <strong>Release pipeline</strong>
  <button type="button" class="primary">Promote</button>
</div>
```

Spend semantic roles and named styles: `bg-primary text-on-primary`,
`bg-surface-raised`, `text-muted`, `type-body`, `type-label`, `type-code`.

Every utility must resolve through the theme. Bracketed numbers are for local
geometry; bracketed colors and font sizes do not resolve. Put design values in
the theme and spend them through roles or named styles.

## Components carry interaction

Do not hand-roll select, combobox, menu, dialog, tabs, popover, or date-picker
state and ARIA.

The host framework supplies layout, application data, and orchestration; the
native element or Spin component owns widget state, focus, keyboard behavior,
and ARIA. Render compiled elements directly and listen for their events.

Copy an example:

```bash
npx spin component list
npx spin component contract select
npx spin component copy select basic
```

The file lands at `spin/components/select/basic.spin`. With the `acme` prefix it
compiles to `<acme-select-basic>`. Register before framework render or hydration:

```ts
import "spin/components";
```

Props and `CustomEvent`s live on the element. A part call such as `s.Trigger()`
returns its behavior bag; the object passed to it carries theme-backed utility
classes.

Use a controller binding only for imperative commands or reactive state reads:

```ts
import { spinController } from "@spinjs/components/controller";
import { select } from "@spinjs/components";

const selection = spinController(element, select);
selection.commands.setOpen(true);
const open = selection.state.open();
```

Actions provide element-scoped DOM behavior with `update` and `destroy`
lifecycles. They may mutate the node and write measured runtime geometry, but not
visual styles. Release every listener, timer, and observer.

## Custom primitives

Copy a shipped primitive or create a focused stylesheet under
`spin/primitives/`, then import it from `spin/styles.css`. Use standard CSS,
nesting, `@apply`, and theme custom properties.

A custom primitive is a reusable design-system element, not a stylesheet for a
single screen. First use a shipped primitive and theme-backed layout utilities;
create a sheet only when the design system needs a reusable visual baseline.

Do not claim a shipped selector in a second active sheet. Do not write raw
colors, fixed visual sizes, `!important`, or direct CSS imports outside the
manifest.

## Agent tools

Use `spin mcp` when the client supports MCP:

- `component` — list, inspect, copy, diff, and update components.
- `utility` — list the classes a theme can produce.
- `icon` — search collections and fetch SVG bodies.
- `findings` — list, fix, and derive from lint findings.
- `issues` — work through annotated UI issues.
- `brand_draft` — stage changes in Studio for human review; available only while
  Studio is active.

Never invent tool names. Read `spin://project`, `spin://themes/{name}`,
`spin://findings`, or `spin://issues` when the client needs project facts.

## Verification

Run the project's production build and its check command before finishing. The
build gate rejects classes the theme cannot produce.

Run the configured linter or `spin lsp` for earlier feedback:

- `spin/closed-vocabulary` mirrors the build's vocabulary check.
- The other rules are advisory: redundant classes, theme overrides, semantic
  elements, paired inks, and handwritten theme values.
- Advisory rules can be raised to errors in CI; removing them does not weaken the
  build.

A screen is complete when it uses the design system, compiles cleanly, and keeps
behavior in primitives or components rather than ad-hoc application code.
