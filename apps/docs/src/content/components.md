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

Each `.spin` component combines a `<script lang="ts">` setup block and reactive HTML template directives, styling every part and slot inline through typed noun-first bags (`{...s.Part({...})}`):

```html
<script lang="ts">
import { select } from "@spinjs/components";

const s = select({
  value: "bun",
  items: [
    { value: "bun", label: "bun" },
    { value: "npm", label: "npm" },
  ],
});
</script>
<div {...s.Root({ base: "relative w-64 max-w-full" })}>
  <button {...s.Trigger({ base: "secondary w-full justify-between" })}>
    <span {...s.ValueText()}>
      <template for={s.getSelectedRows()} as={row} key={row.value}>
        <span>{row.label}</span>
      </template>
    </span>
  </button>
  <div {...s.Positioner({
    base: "absolute left-0 top-full z-dropdown mt-1 w-full",
    closed: "pointer-events-none invisible opacity-0",
  })}>
    <div {...s.Content({ base: "panel max-h-56 overflow-y-auto" })}>
      <template for={s.getRows()} as={row} key={row.value}>
        <div {...s.Item(row, {
          base: "flex cursor-default items-center gap-2 rounded-md px-2 py-1",
          highlighted: "bg-surface",
          selected: "font-semibold",
        })}>{row.label}</div>
      </template>
    </div>
  </div>
  <select {...s.HiddenSelect({ base: "sr-only" })}></select>
</div>
```

- **Noun-first part & slot bags (`{...s.Trigger({...})}`, `{...s.Item(row, {...})}`):** Wire deterministic IDs, ARIA roles/states, keyboard handlers, focus management, and typed variant classes merged through `classOf`.
- **Reactive loops (`<template for={...} as={row} key={row.value}>`):** Keyed fine-grained list rendering.
- **Reactive conditionals (`<template if={s.open}>` / `show={...}`):** Mount or toggle visibility from machine state.
- **Class arrays (`class={["base", { "bg-surface": s.open }]}` or `base: ["...", { ... }]`):** Toggle utility classes from state booleans or row expressions.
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
