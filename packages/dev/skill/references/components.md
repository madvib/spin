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

## Commands

A component's commands are methods on its element — the same surface in every
framework. Hold the element by ref and call the command by name:

```tsx
let el: HTMLElementTagNameMap["acme-select-basic"] | undefined;
<acme-select-basic
  ref={(node) => { el = node; }}
  prop:items={items}
  on:value-change={(event) => setValue(event.detail.value)}
/>;
el?.setOpen(true);
```

The generated element types carry the command methods, so the ref callback's
element is typed end to end. State reads come from the events the element
reports (`value-change`, `open-change`, and siblings) — there is no
subscription to spin-owned signals and no snapshot API. Keep the reference
only while the element is mounted; the component owns its machine and
disposes it with itself.

## Authoring your own element

"@spinjs/runtime"

The `<script>` block is an allowlist, enforced silently: imports, type
declarations, and `const ctl = factory(...)` calls survive; everything else
is stripped. Which calls become machine bridges is decided by the factory's
import: from a style package (`@spinjs/runtime`, `spin/primitives`,
`spin/icons`) a call is a plain binding wired as a value; from a relative
path or an `@spinjs/runtime/<machine>` subpath it is a machine factory,
bridged through `watch` to `attach(el)` (or `createBridge` when the def
provides one). `spin component copy` rewrites example imports to the bare
package subpath form — that form is a machine binding too.

The element's surface is its machine's surface plus its own declared
props: `const props = props<Props>({ ...defaults })` in the script
declares SFC-level props (typed by the interface, defaulted by the
object) that register alongside machine fields — forward them explicitly
into machine calls. Declared events arrive as CustomEvents; view commands
install as element methods and event commands go through the exported
controller. Shipped machines expose exactly their
declared fields — there is no `loading`-style extension prop beyond what
the SFC itself declares. Async host data flows in by setting the
documented props from the host (property writes are reactive); pending
state the machine does not model belongs in the host UI around the element.
The exported machine controller is for host frameworks consuming element
state and sending commands — it plays no part in authoring the `.spin`
file itself.
The build writes typed bindings for registered tags into
`src/spin-components.d.ts`, so editor errors about a new tag until the
first build are expected.

## Actions

Attach built-in behavior with `use:name`. For a select instance named `s`, this panel closes on Escape or an outside pointer:

```html
<div show={s.open} use:dismissable={{ onEscape: () => s.setOpen(false), onOutside: () => s.setOpen(false) }}>Panel content</div>
```

The select's `Content` part already supplies dismissal behavior; do not attach it there a second time.

Create custom actions in a nearby `actions/*.action.ts` file:

```ts
import { createAction } from "@spinjs/runtime";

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
