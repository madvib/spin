# @spinjs/runtime

Portable interactive behavior for React, Solid, Vue, Svelte, and plain DOM. Thirty-eight statechart components and platform controllers ship with copyable `.spin` templates; the reactive runtime ships under `@spinjs/runtime/runtime`.

```sh
npm install -D @spinjs/dev
npm install @spinjs/runtime
npx spin init
npx spin component copy select basic
```

The copy lands at `spin/components/select/basic.spin`. The Spin plugin compiles it into a standard custom element and refreshes `src/spin-components.d.ts`. With the `acme` prefix, the tag is `<acme-select-basic>`.

## Use a component

Register project components before your framework renders or hydrates:

```ts
// src/main.tsx
import "spin/components";
```

Props go down; `CustomEvent`s come back.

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

Registration order matters for object props. If a framework renders before the element upgrades, it can stringify an object. When registration before render or hydration cannot be guaranteed, assign object properties after mount.

A machine owns states JavaScript must manage: open and closed, selected and highlighted, dragging and settling, commit and revert. A platform controller adapts behavior the browser already owns, such as native `<dialog>`, popover, `<details>`, or tooltip state.

## Style a copied component

Part bags carry behavior. The object passed to a part carries theme-backed utility classes:

```html
<button {...s.Trigger({
  base: "bare flex h-8 items-center gap-2 rounded-md border bg-surface px-3",
  open: "bg-surface-raised",
})}>Choose</button>
```

Keep accessibility and interaction in the behavior bag. Keep visual decisions in utilities and theme tokens.

## Commands and actions

A component's commands are methods on its element. Hold the element by ref
and call the command by name; read state back from the events it reports:

```tsx
let el: HTMLElementTagNameMap["acme-select-basic"] | undefined;
<acme-select-basic ref={(node) => { el = node; }} prop:items={items} />;
el?.setOpen(true);
```

There is no controller layer and no subscription to spin-owned signals: the
last event detail you recorded is the current value. Keep the reference only
while the element is mounted — the component owns its machine and disposes it
with itself. View verbs such as `focus` are element methods too.

Actions provide reusable DOM behavior with `update` and `destroy` lifecycles:

```ts
import { createAction } from "@spinjs/runtime";

const markBusy = createAction<{ busy: boolean }>((node, param) => {
  const apply = ({ busy }: { busy: boolean }) => node.toggleAttribute("aria-busy", busy);
  apply(param);
  return { update: apply };
});
```

Actions may mutate the node, observe the document, and write measured runtime geometry. They do not write visual styles, and every acquired resource is released in `destroy`.

## Subpaths

One subpath per component (`@spinjs/runtime/select`, `@spinjs/runtime/combobox`, `@spinjs/runtime/date-picker`, and the other thirty-five), plus:

- `@spinjs/runtime` — signals, elements, directives, machines, actions, prop helpers, and the `ui()` style helpers.
- `@spinjs/runtime/fsm` — the statechart core.
- `@spinjs/runtime/testing` — DOM and statechart test helpers.
- `@spinjs/runtime/compiler` — the `.spin` transform.
- `@spinjs/runtime/examples` — example sources and machines.
