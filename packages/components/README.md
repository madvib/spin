# @spinjs/components

Thirty-eight headless statechart machines and the platform controllers —
comboboxes, date pickers, carousels, menus, dialogs, and the rest — each with
copyable `.spin` templates you own and restyle through your brand. The client
runtime (signals, elements, directives, machines) ships in this package too,
under `@spinjs/components/runtime`.

```sh
npm install @spinjs/components
```

```sh
npx spin component copy select basic
```

The copy lands at `spin/components/select/basic.spin`. The Spin plugin compiles it
into a standard custom element (`<app-select>`) with zero framework lock-in;
`import "spin/components"` registers every project component, and the plugin
generates `src/spin-components.d.ts` for DOM and JSX typechecking.

A machine is for states JS manages: anything the platform does not already hold
— open and closed, selected and highlighted, paging and dragging, commit and
revert. The guards and the gesture phases are states no one else holds. Where
the browser already owns the state (native `<dialog>`, `popover`,
`<details>`), a platform controller adapts it to the same contract shape.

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

## Imperative commands and reactive state

Reach for a handle only to call imperative `commands.*` or read reactive
`state.*` — never for props or events, which live on the element.

```tsx
// React, Solid, Vue
import { useSpinController } from "@spinjs/components/solid";
import { select } from "@spinjs/components";

const ctl = useSpinController(element, select);
ctl.commands.setOpen(true);
```

```ts
// Controller, Svelte
import { spinController } from "@spinjs/components/controller";
```

## Subpaths

One subpath per component (`@spinjs/components/select`,
`@spinjs/components/combobox`, `@spinjs/components/date-picker`, and the other
thirty-five), plus:

- `@spinjs/components/react` — `useSpinController`.
- `@spinjs/components/solid` — `useSpinController`.
- `@spinjs/components/vue` — `useSpinController`.
- `@spinjs/components/svelte` — `spinController`.
- `@spinjs/components/controller` — `spinController`.
- `@spinjs/components/runtime` — signals, elements, directives, machines.
- `@spinjs/components/fsm` — the statechart core.
- `@spinjs/components/props` — prop parsing.
- `@spinjs/components/load` — the load directive.
- `@spinjs/components/actions` — gesture and overlay actions.
- `@spinjs/components/testing` — `parseHTML` and test helpers.
- `@spinjs/components/compiler` — the `.html` transform.
- `@spinjs/components/examples` — example sources and machines.
