Spin components separate **behavior** from **application logic**. A machine owns interaction state; your app supplies props and listens for events. The design system owns appearance. The compiled element is the boundary between them.

Start with the [Design systems guide](/docs/getting-started/design-systems) for the contract these components spend.

## Choose the right layer

Use a native element or primitive when the browser already owns the behavior. Use a machine component when JavaScript must manage states such as open and closed, selected and highlighted, dragging and settling, or commit and revert.

## Copy, register, render

Copy the example you need:

```bash
npx spin component copy select basic
```

The file lands at `spin/components/select/basic.spin`. With the `acme` prefix, the next dev start or build compiles it to `<acme-select-basic>` and refreshes `src/spin-components.d.ts`.

Register every project component before your framework renders or hydrates:

```ts
// src/main.tsx
import "spin/components";
```

Then render the custom element directly. Props go down; `CustomEvent`s come back.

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

**Registration order matters for object props.** If a framework renders before the custom element upgrades, it can stringify an object prop. When you cannot guarantee registration before render or hydration, assign object properties after mount instead.

## Behavior bags and style bags

A copied `.spin` template calls noun-first part bags:

```html
<button {...s.Trigger()}>Choose</button>
```

That bag supplies IDs, ARIA attributes, event handlers, focus behavior, and directives. Pass a style config to add theme-backed utility classes:

```html
<button {...s.Trigger({
  base: "bare flex h-8 items-center gap-2 rounded-md border bg-surface px-3",
  open: "bg-surface-raised",
})}>Choose</button>
```

`base` always applies. Keys such as `open` are typed variants supplied by the component. Repeated parts take their slot identity first: `s.Item(row, { base: "...", selected: "..." })`.

Keep accessibility and interaction in the behavior bag. Keep visual decisions in the style config as utilities—not inline styles or handwritten colors.

## Controllers are optional

Most screens need no controller. Use one when surrounding code needs an imperative command or a reactive state read. Props and events still live on the element.

See [Controllers](/docs/components/controllers) for the runtime API and framework adapters, and [Actions](/docs/components/actions) for reusable DOM behavior.

The per-component contracts, props, events, commands, and examples live in the [component catalog](/components).
