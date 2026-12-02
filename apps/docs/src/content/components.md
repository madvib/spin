Use an interactive component when the interface needs managed behavior. A select menu that opens, highlights options with the arrow keys, manages focus, and reports the pick is the typical case. Spin gives you a working example to copy into your project so you can change its markup and styles to match your app.

For a complete first example, follow the [Quickstart](/docs/getting-started/quickstart). For a simple native control, start with [primitives](/docs/primitives/overview).

## Pick native, primitive, or component

Use a native element or primitive when the browser already handles the behavior — a plain link, a `<details>` disclosure, a native `<select>` in a simple form. Use an interactive component when your code has to track states such as open and closed, selected and highlighted, dragging and settling, or commit and revert: select, combobox, dialog, tabs, slider, and the rest of the catalog.

When the browser handles the behavior but surrounding code still needs to call a command or read state, there is a controller variant instead. Native `<dialog>`, popover, `<details>`, and tooltip behavior all work this way. [Controllers](/docs/components/controllers) lists which components work this way.

## Copy an example and render its tag

Find the component and variant first. Browse the [component catalog](/components), or ask the CLI:

```bash
npx spin component list
npx spin component contract select
```

Copy the example you need:

```bash
npx spin component copy select basic
```

Copying gives you a local file to edit. The file lands at `spin/components/select/basic.spin`. The tag it compiles to starts with your project's prefix — the sanitized package name, or `"app"` when no name resolves (this site uses `docs`, so its copy renders as `<docs-select>`). The examples below use the `acme` prefix. The next dev start or build compiles the component and refreshes `src/spin-components.d.ts`, so every framework gets typed props and events.

Register every project component before your framework renders or hydrates:

```ts
// src/main.tsx
import "spin/components";
```

Then render the custom element directly. Props go down; `CustomEvent`s come back. The select takes an `items` collection and a `value`, and reports every pick — click, arrow key, or clear — through `value-change`, whose `detail` is `{ value, items }`:

```tsx
// React 19
import { useState } from "react";

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
  { value: "cherry", label: "Cherry" },
  { value: "date", label: "Date" },
];

export default function FruitPicker() {
  const [value, setValue] = useState<string[]>(["apple"]);
  const current = fruits.find((fruit) => fruit.value === value[0]);

  return (
    <section>
      <p>{current ? `Current pick: ${current.label}.` : "Nothing picked yet."}</p>
      <acme-select-basic
        items={fruits}
        value={value}
        onvalue-change={(event) => setValue(event.detail.value)}
      />
    </section>
  );
}
```

Writing `value` back into the prop keeps the element controlled: the component treats each write as the new selection, and every `value-change` carries the full next `value` array, so state stays in one place.

The same props and events work in every framework — object props travel as properties, events arrive as `CustomEvent`s:

```tsx
// Solid
<acme-select-basic
  prop:items={fruits}
  prop:value={value()}
  on:value-change={(event) => setValue(event.detail.value)}
/>
```

```vue
<!-- Vue -->
<acme-select-basic
  :items="fruits"
  :value="value"
  @value-change="(event) => { value = event.detail.value; }"
/>
```

```svelte
<!-- Svelte -->
<acme-select-basic
  items={fruits}
  value={value}
  onvalue-change={(event) => (value = event.detail.value)}
/>
```

**Registration order matters for object props.** If a framework renders before the custom element upgrades, it can stringify an object prop. When you cannot guarantee registration before render or hydration, assign object properties after mount instead.

## Read the copied template

A copied template has two halves: a `<script>` that connects behavior to data, and markup that attaches behavior to each part. This excerpt shows the shape; keep the other parts of the copied example when you customize it.

To write a complete component, follow [Write a .spin component](/docs/components/spin-tutorial). For expressions, events, loops, slots, and the rest of the file format, see [.spin syntax](/docs/components/spin-syntax).

```html
<script lang="ts">
import { select } from "@spinjs/components";

const s = select({
  items: [
    { value: "apple", label: "Apple" },
    { value: "banana", label: "Banana" },
  ],
});
</script>

<div {...s.Root()}>
  <button {...s.Trigger()}>Choose</button>
  <div {...s.Content()}>
    <template for={s.getRows()} as={row} key={row.value}>
      <div {...s.Item(row)}>
        <span {...s.ItemText(row)}>{row.label}</span>
      </div>
    </template>
  </div>
</div>
```

Parts name the element's regions (`Root`, `Trigger`, `Content`); slots repeat per collection row (`Item(row)`, `ItemText(row)`) and take the row first, then an optional style config. Collection rows keep any extra fields you add — a status beside a tab's label, for example — so templates can render application data alongside the documented `value` and `label`.

Each bag carries the interaction behavior: roles, ARIA attributes, ids, keyboard handling, focus management, and directives such as scroll-into-view. Keep the bag spread on the right element and do not re-implement what it gives you. Form components also render a hidden native control (the select's `HiddenSelect`) so native form participation keeps working.

## Pass styles through the bag

A bag takes an optional style config. `base` always applies; the other keys are state variants the component turns on and off — `open`, `selected`, `highlighted`, `disabled`, and friends, named per part:

```html
<button {...s.Trigger({
  base: "bare flex h-8 items-center gap-2 rounded-md border bg-surface px-3",
  open: "bg-surface-raised",
})}>Choose</button>
```

Use theme utilities only. The compiler rejects `<style>` blocks inside `.spin`, and checks reject inline visual styles and hardcoded colors or font sizes — visual decisions belong in the config as utilities, never as handwritten values. Keep accessibility and interaction in the behavior bag; keep visual decisions in the style config.

## When you need more than props and events

Most screens stop here. When surrounding code must call a command or read state outside the component — open a dialog from a toolbar button, move focus after a save, show the selection count in a header — add a controller. Props and events stay on the element.

See [Controllers](/docs/components/controllers) for the runtime API and framework adapters, [Actions](/docs/components/actions) for reusable DOM behavior, and [State machines & runtime](/docs/components/machines) when you need custom behavior not in the catalog.

The per-component props, events, commands, and examples live in the [component catalog](/components).
