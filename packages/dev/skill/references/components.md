# Machine components reference

The shared `.spin` component model, framework controllers, and agent tools. For
per-component contracts and examples, use `npx spin component contract <name>` or
the project's component catalog.

## CLI workflow

```bash
npx spin component list
npx spin component contract select
npx spin component copy select basic
```

With the default component directory, copying writes
`spin/components/select/basic.spin`. Use the file and tag returned by the
command when the project has a different directory or prefix. Copy refuses to
replace an existing component. The next dev start or build compiles the file
and refreshes `src/spin-components.d.ts`.

## Register before render

```ts
// src/main.tsx
import "spin/components";
```

Registration must happen before framework render or hydration when object props
are involved. Otherwise assign object properties after mount.

## `.spin` syntax

A `.spin` component combines a setup block and reactive markup. Part and slot
bags carry behavior; the object passed to them carries theme-backed utility
classes:

```html
<button {...s.Trigger({ base: "bare flex gap-2", open: "bg-surface-raised" })}>
  Options
</button>
```

- `base` always applies.
- Variant keys such as `open` and `disabled` are typed by the component.
- Repeated parts take their slot identity first: `s.Item(row, { ... })`.
- `<template for={...} as={...} key={...}>` renders keyed rows; `show={condition}` mounts or removes an element.
- `on:*` attaches events; `use:*` attaches actions.

Do not add `<style>` blocks inside `.spin`.

## Framework usage

```tsx
// React 19
<acme-select-basic
  items={[{ value: "apple", label: "Apple" }]}
  value="apple"
  onvalue-change={(event) => console.log(event.detail.value)}
/>
```

```tsx
// Solid
<acme-select-basic
  prop:items={[{ value: "apple", label: "Apple" }]}
  prop:value="apple"
  on:value-change={(event) => console.log(event.detail.value)}
/>
```

```vue
<!-- Vue -->
<acme-select-basic
  :items="[{ value: 'apple', label: 'Apple' }]"
  value="apple"
  @value-change="(event) => console.log(event.detail.value)"
/>
```

```svelte
<!-- Svelte -->
<acme-select-basic
  items={[{ value: "apple", label: "Apple" }]}
  value="apple"
  onvalue-change={(event) => console.log(event.detail.value)}
/>
```

## Controllers

Use a controller binding only for commands and reactive state reads:

```ts
import { spinController } from "@spinjs/components/controller";
import { select } from "@spinjs/components";

const selection = spinController(element, select);
selection.commands.setOpen(true);
const open = selection.state.open();
```

React, Solid, and Vue expose `useSpinController`; Svelte exposes `spinController`
as an action/store whose store value is the same direct binding. Props and events
remain on the element.

## Actions

Attach built-in behavior with `use:name`. For a select instance named `s`, this panel closes on Escape or an outside pointer:

```html
<div show={s.open} use:dismissable={{ onEscape: () => s.setOpen(false), onOutside: () => s.setOpen(false) }}>Panel content</div>
```

The select's `Content` part already supplies dismissal behavior; do not attach it there a second time.

Create custom actions in a nearby `actions/*.action.ts` file:

```ts
import { createAction } from "@spinjs/components/actions";

export const markBusy = createAction<{ busy: boolean }>((node, param) => {
  const apply = ({ busy }: { busy: boolean }) => node.setAttribute("aria-busy", String(busy));
  apply(param);
  return { update: apply };
});
```

Actions receive `update` when their parameter changes and `destroy` on unmount.
They write no visual styles and release every acquired resource.

## MCP equivalents

- `component` — list, contract, examples, copy, primitive diff/update.
- `findings` — list and fix source findings.
- `issues` — annotated UI issue inbox.
- `brand_draft` — stage a Studio draft for human review.
