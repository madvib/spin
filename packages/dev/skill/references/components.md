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

Each `.spin` component combines a `<script lang="ts">` setup block and reactive HTML
template directives, styling every part and slot inline through typed noun-first
style bags (`{...s.Part({...})}` / `{...s.Slot(row, {...})}`) with no `<style>` block:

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

- **Noun-first part & slot bags (`{...s.Trigger({...})}`, `{...s.Item(row, {...})}`):**
  wire deterministic IDs, ARIA roles and states, keyboard handlers, focus
  management, and typed variant classes resolved through `classOf` in
  presentation declaration order.
- **Reactive loops (`<template for={...} as={row} key={row.value}>`):**
  keyed fine-grained list rendering.
- **Reactive conditionals (`<template if={s.open}>` / `show={...}`):** mount or
  toggle visibility from machine state.
- **Class arrays (`base: ["...", { "text-semantic-error": cond }]`):** express
  row-dependent overrides cleanly without string ternary comparands.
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

## The MCP equivalents

- `component` tool, `list` action: what `spin component list` prints.
- `component` tool, `contract` action: what `spin component contract`
  prints.
- `component` tool, `copy` action: what `spin component copy` writes.
- `findings` tool, `list` action: what the linter reports; `fix` applies one finding's edit, `corpus` reads repetitions and class order, `order`/`shortcut` write the fixes.
- `spin://findings` resource: the same report as a read-only MCP resource.
- `utility` tool: the utility classes a theme can produce, grouped by
  reader intent.
