<!-- USER COPY SLOT: components-intro — your own component philosophy, or the default below. -->

## The CLI workflow

List available components, inspect a component's machine contract, and copy its `.spin` template into your project:

```bash
npx spin component list
npx spin component contract select
npx spin component copy select basic
```

Copying writes `spin/components/select/basic.spin`. On the next build or dev start, the Spin plugin compiles it into `<app-select-basic>` (using your configured `--prefix`) and updates `src/spin-components.d.ts`.

## Registering project components

Import the virtual module once in your application entry to register all compiled custom elements in `spin/components/**/*.spin`:

```ts
// src/main.ts
import "spin/components";
```

## `.spin` template syntax

Each `.spin` component combines a `<script lang="ts">` setup block, an optional sanctioned `<style>` block, and reactive HTML template directives:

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
    <div class="panel" {...machine.getContentProps()}>
      <template for={machine.getRows()} as={row} key={row.value}>
        <div {...machine.getItemProps(row)}>{row.label}</div>
      </template>
    </div>
  </div>
  <select class="sr-only" {...machine.getHiddenSelectProps()}></select>
</div>
```

- **Part prop spreads (`{...machine.getTriggerProps()}`):** Wire deterministic IDs, ARIA roles/states, keyboard handlers, and focus management.
- **Reactive loops (`<template for={...} as={row} key={row.value}>`):** Keyed fine-grained list rendering.
- **Reactive conditionals (`<template if={machine.open}>` / `show={...}`):** Mount or toggle visibility from machine state.
- **Class arrays (`class={["base", { "bg-surface": machine.open }]}`):** Toggle utility classes from state booleans.
- **Directives (`on:click={...}`, `use:anchor={...}`):** Attach DOM listeners and actions from `@spinjs/components/actions`.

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
// React 19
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

## Imperative commands and reactive state

Reach for a handle only to call imperative `commands.*` or read reactive
`state.*` — never for props or events, which live on the element.

```tsx
// React, Solid, Vue — useSpinController
import { useSpinController } from "@spinjs/components/solid";
import { select } from "@spinjs/components";

const ctl = useSpinController(element, select);
ctl.commands.setOpen(true);
```

```ts
// Controller, Svelte — spinController
import { spinController } from "@spinjs/components/controller";
```

<!-- USER COPY SLOT: components-close — framework notes or migration guidance. -->
