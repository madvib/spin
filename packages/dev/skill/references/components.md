# Machine components reference

Use a native control when it fits. For custom keyboard navigation, focus
management or selection, start from a working example. Keep the behavior
when you edit the markup.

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
import "<brand>-ui/styles.css";
import "<brand>-ui/components";
```

Registration must happen before framework render or hydration when object props
are involved. Otherwise assign object properties after mount.

## `.spin` syntax

A `.spin` template connects a control's behavior to HTML. For a select
named `s`, `s.Trigger()` supplies the button's attributes and handlers.
Keep that spread and pass styles to it. This excerpt uses `button` from
`<brand>-ui/primitives`, `tokens` from `<brand>-ui/tokens` and `ui` from
`@spinjs/spin`:

```html
<button {...s.Trigger({
  base: button({ tone: "secondary" }),
  open: ui({ borderColor: tokens.color.focus_ring }),
})}>{s.valueAsString || "Choose fruit"}</button>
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
<your-prefix-select-basic
  items={[{ value: "apple", label: "Apple" }]}
  value={["apple"]}
  onvalue-change={(event) => console.log(event.detail.value)}
/>
```

```tsx
// Solid
<your-prefix-select-basic
  prop:items={[{ value: "apple", label: "Apple" }]}
  prop:value={["apple"]}
  on:value-change={(event) => console.log(event.detail.value)}
/>
```

```vue
<!-- Vue -->
<your-prefix-select-basic
  :items="[{ value: 'apple', label: 'Apple' }]"
  :value="['apple']"
  @value-change="(event) => console.log(event.detail.value)"
/>
```

```svelte
<!-- Svelte -->
<your-prefix-select-basic
  items={[{ value: "apple", label: "Apple" }]}
  value={["apple"]}
  onvalue-change={(event) => console.log(event.detail.value)}
/>
```

## Commands

A component's commands are methods on its element — the same surface in every
framework. Hold the element by ref and call the command by name:

```tsx
let el: HTMLElementTagNameMap["your-prefix-select-basic"] | undefined;
<your-prefix-select-basic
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

Import a component's behavior from its package subpath, for example
`import { select } from "@spinjs/spin/machines"`. Keep the setup script
to imports, types and declarations such as `const s = select({ items: [...] })`.
Put application logic outside the template.

Use `props()` for inputs the template needs in addition to the component's
own properties. For example, `const view = props({ label: "Fruit" })` lets
the app change the label rendered by `{view.label}`. Give arrays and objects
to the element as properties. Keep loading and error state in the app
unless the control already exposes those inputs.

Refresh the generated tag types by starting the dev server or building.
Use the element's methods and events from the app, not a second machine.

## Actions

Attach built-in behavior with `use:name`. For a select instance named `s`, this panel closes on Escape or an outside pointer:

```html
<div show={s.open} use:dismissable={{ onEscape: () => s.setOpen(false), onOutside: () => s.setOpen(false) }}>Panel content</div>
```

The select's `Content` part already supplies dismissal behavior; do not attach it there a second time.

Create custom actions in a nearby `actions/*.action.ts` file:

```ts
import { createAction } from "@spinjs/spin";

export const markBusy = createAction<{ busy: boolean }>((node, param) => {
  const apply = ({ busy }: { busy: boolean }) => node.setAttribute("aria-busy", String(busy));
  apply(param);
  return { update: apply };
});
```

Actions receive `update` when their parameter changes and `destroy` on unmount.
They write no visual styles and release every acquired resource.

## MCP equivalents

- `component` — list, contract, examples, copy.
- `findings` — list and fix source findings.
- `issues` — annotated UI issue inbox.
- `brand_draft` — stage a Studio draft for human review.
