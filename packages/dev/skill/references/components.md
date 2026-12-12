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

Export a machine binding in the `.spin` script (`export const s = select({...})`)
and consume its controller through the framework hook — Solid shown; React,
Vue, and Svelte expose the same consumer shape from their subpaths:

```tsx
import { useSpinController } from "@spinjs/components/solid";
import { select } from "@spinjs/components";

const selection = useSpinController(select);
<acme-select-basic ref={selection.ref} />;
selection.commands.setOpen(true);
const open = selection.controller()?.open;
```

The hook wires the element's `receiveControllers` handoff internally; identity
comes from the ref, never from a DOM or scope-table lookup, and the adapter
never creates or owns the machine. In vanilla code, assign
`element.receiveControllers` yourself. The callback also fires with
`undefined` on unmount, after which the handle throws. Reads are frozen
snapshots; Solid reads track Spin signals directly, other frameworks
republish snapshots through the adapter. Props and events remain on the
element, and view verbs such as `focus` are element methods. The web
component is the binding in every framework; the hook is only the consumer.

## Authoring your own element

There are no co-located controller or definition files. A `.spin` script
imports machines and calls them — shipped machines from
`@spinjs/components/<machine>` (`import { combobox } from
"@spinjs/components/combobox"`, then `const s = combobox({...})` and
`s.Root(...)`, `s.Trigger(...)` in the markup). A custom machine is
ordinary TypeScript the same way: an FSM turned component with
`defineComponent`, or `defineController` when the platform element already
owns the behavior (native `<dialog>`, popover, details) — see the machines
guide. The framework registers every `.spin` under `spin/components/` as a
web component automatically; there is nothing to wire by hand.

The `<script>` block is an allowlist, enforced silently: imports, type
declarations, and `const ctl = factory(...)` calls survive; everything else
is stripped. Which calls become machine bridges is decided by the factory's
import: from a style package (`@spinjs/components/styles`, `spin/primitives`,
`spin/icons`) a call is a plain binding wired as a value; from a relative
path or an `@spinjs/components/<machine>` subpath it is a machine factory,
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
