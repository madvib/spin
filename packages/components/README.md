# @spinjs/components

Portable interactive behavior for React, Solid, Vue, Svelte, and plain DOM. Thirty-eight statechart components and platform controllers ship with copyable `.spin` templates; the reactive runtime ships under `@spinjs/components/runtime`.

```sh
npm install -D @spinjs/dev
npm install @spinjs/components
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

## Controller bindings and actions

Use a controller only for imperative machine commands or machine state reads.
An SFC that exports its machine binding hands the controller out through the
element's `receiveControllers` property; framework hooks wire that for you:

```tsx
import { useSpinController } from "@spinjs/components/solid";
import { select } from "@spinjs/components";

const selection = useSpinController(select);
<acme-select-basic ref={selection.ref} />;
selection.commands.setOpen(true);
const open = selection.controller()?.open;
```

React, Vue, and Svelte expose the same consumer shape from their subpaths.
Reads are frozen snapshots; re-render from the element's events (Solid reads
track Spin signals directly). View verbs such as `focus` stay element methods.

Actions provide reusable DOM behavior with `update` and `destroy` lifecycles:

```ts
import { createAction } from "@spinjs/components/actions";

const markBusy = createAction<{ busy: boolean }>((node, param) => {
  const apply = ({ busy }: { busy: boolean }) => node.toggleAttribute("aria-busy", busy);
  apply(param);
  return { update: apply };
});
```

Actions may mutate the node, observe the document, and write measured runtime geometry. They do not write visual styles, and every acquired resource is released in `destroy`.

## Subpaths

One subpath per component (`@spinjs/components/select`, `@spinjs/components/combobox`, `@spinjs/components/date-picker`, and the other thirty-five), plus:

- `@spinjs/components/controller` — the `ControllerFor` type for handed-off machine controllers.
- `@spinjs/components/react` — `useSpinController` for React.
- `@spinjs/components/solid` — `useSpinController` for Solid.
- `@spinjs/components/vue` — `useSpinController` for Vue.
- `@spinjs/components/svelte` — `spinController` action/store for Svelte.
- `@spinjs/components/runtime` — signals, elements, directives, and machines.
- `@spinjs/components/fsm` — the statechart core.
- `@spinjs/components/props` — prop parsing.
- `@spinjs/components/load` — the load directive.
- `@spinjs/components/actions` — the action registry and lifecycle API.
- `@spinjs/components/testing` — DOM and statechart test helpers.
- `@spinjs/components/compiler` — the `.spin` transform.
- `@spinjs/components/examples` — example sources and machines.
