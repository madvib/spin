# Machine components reference

The `.spin` component template syntax, the framework controllers that bind
it, and the CLI and MCP commands that list and copy it. For the exact
primitive vocabulary the templates spend — tags, child parts, closed
variants, `type-*` voices — read
[primitives.md](primitives.md), which is generated from the manifest.

## The CLI workflow

```bash
npx spin component list
npx spin component contract select
npx spin component copy select basic
```

Copying writes `spin/components/select/basic.spin`. On the next build or dev
start, the Spin plugin compiles it into `<app-select-basic>` and updates
`src/spin-components.d.ts`.

## Registering project components

Import the virtual module once in the application entry to register all
compiled custom elements in `spin/components/**/*.spin`:

```ts
// src/main.ts
import "spin/components";
```

## `.spin` component syntax

Each `.spin` component combines a `<script lang="ts">` setup block, an optional
sanctioned `<style>` block, and reactive HTML template directives:
```html
<script lang="ts">
import { select } from "@spinjs/components";

const machine = select({
  value: "bun",
  items: [
    { value: "bun", label: "bun" },
    { value: "npm", label: "npm" },
  ],
});
</script>
<div {...machine.getRootProps()}>
  <button {...machine.getTriggerProps()}>
    <span {...machine.getValueTextProps()}>
      <template for={machine.getSelectedRows()} as={row} key={row.value}>
        <span>{row.label}</span>
      </template>
    </span>
  </button>
  <div {...machine.getPositionerProps()}>
    <panel {...machine.getContentProps()}>
      <template for={machine.getRows()} as={row} key={row.value}>
        <div {...machine.getItemProps(row)}>{row.label}</div>
      </template>
    </panel>
  </div>
  <select class="sr-only" {...machine.getHiddenSelectProps()}></select>
</div>
```

- **Part prop spreads (`{...machine.getTriggerProps()}`):** wire
  deterministic IDs, ARIA roles and states, keyboard handlers, and focus
  management.
- **Reactive loops (`<template for={...} as={row} key={row.value}>`):**
  keyed fine-grained list rendering.
- **Reactive conditionals (`<template if={machine.open}>`):** mount or
  toggle visibility from machine state.
- **State selectors in `<style>` (`[data-state="open"]`, `[aria-current="true"]`):**
  style state transitions via attribute selectors (`@apply` for paint/type/spacing/corners/elevation,
  Lane-2 structural CSS with verified `var(--*)` theme tokens) rather than dynamic `class={[...]}` signal arrays.
## Using a component

Compiled elements are self-sufficient: typed props down, `CustomEvent`s up,
`observedAttributes` for HTML — zero controller imports or effects.

```tsx
// Solid
<app-select
  prop:items={[{ value: "bun", label: "bun" }]}
  prop:value={["bun"]}
  on:value-change={(event) => console.log(event.detail.value)}
/>
```

```tsx
// React 19 — props and on* events directly on the tag
<app-select
  items={[{ value: "bun", label: "bun" }]}
  value="bun"
  onvalue-change={(event) => console.log(event.detail.value)}
/>
```

```vue
<!-- Vue -->
<app-select
  :items="[{ value: 'bun', label: 'bun' }]"
  value="bun"
  @value-change="(event) => console.log(event.detail.value)"
/>
```

```svelte
<!-- Svelte -->
<app-select
  items={[{ value: "bun", label: "bun" }]}
  value="bun"
  onvalue-change={(event) => console.log(event.detail.value)}
/>
```

```html
<!-- HTML -->
<app-select value="bun"></app-select>
<script>
  document.querySelector("app-select").addEventListener("value-change", (event) => {
    console.log(event.detail.value);
  });
</script>
```

Project tags typecheck in every framework: `src/spin-components.d.ts`
augments the frameworks the project's manifest spends
(`declare module "react"`, `"solid-js"`, `"vue"`, `"svelte/elements"`),
and `@spinjs/dev/elements/<framework>` types the Spin elements the same
way. No framework is privileged; a project that names none falls back to
React and Solid.

## Imperative commands and reactive state

Reach for a handle only to call imperative `commands.*` or read reactive
`state.*` — never for props or events, which live on the element.

```tsx
// React, Solid, Vue — useSpinController
import { useSpinController } from "@spinjs/components/solid";
import { select } from "@spinjs/components";

const ctl = useSpinController(element, select);
ctl.commands.setOpen(true);
console.log(ctl.state.value());
```

```ts
// Controller, Svelte — spinController
import { spinController } from "@spinjs/components/controller";
import { select } from "@spinjs/components";

const ctl = spinController(element, select);
ctl.commands.setOpen(true);
console.log(ctl.state.value());
```

## Variant attributes

A variant is a class or a `variant` attribute — the same opt-in, two
spellings. `<badge variant="primary">` and `<badge class="badge-primary">`
wear the same tone; `<button class="subtle s-xs">` is a quiet toolbar
control in the extra-small size, and `<button variant="subtle">` opts in
the same way for a document that carries its variants as data.

## The MCP equivalents

- `component` tool, `list` action: what `spin component list` prints.
- `component` tool, `contract` action: what `spin component contract`
  prints.
- `component` tool, `copy` action: what `spin component copy` writes.
- `findings` tool, `list` action: what the linter reports.
- `utility` tool: the utility classes a theme can produce, grouped by
  reader intent.
