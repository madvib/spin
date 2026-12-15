A `.spin` file contains a setup script and the markup for one component. Spin compiles it to a custom element: your app renders the element, passes it props, and listens for its events.

```html
<script lang="ts">
import { tabs } from "@spinjs/runtime/tabs";
import { ui } from "@spinjs/runtime";
import { tokens } from "acme-ui/tokens";

const s = tabs({
  items: [
    { value: "tab1", label: "Overview", content: "Fleet health at a glance." },
    { value: "tab2", label: "Deployments", content: "Deploy #4821 is live." },
  ],
  defaultValue: "tab1",
});
</script>

<div {...s.Root({ base: ui({ maxWidth: tokens.breakpoint.md }) })}>
  <div {...s.List({ base: ui({ display: "flex", gap: tokens.spacing[1] }) })}>
    <template for={s.items} as={row} key={row.value}>
      <button
        {...s.Trigger(row, {
          base: ui({ padding: tokens.spacing[2], textStyle: "label" }),
          selected: ui({ backgroundColor: tokens.color.surface_raised }),
          notSelected: ui({ color: tokens.color.text_muted }),
        })}
      >{row.label}</button>
    </template>
  </div>
  <template for={s.items} as={row} key={row.value}>
    <p {...s.Content(row, { base: ui({ color: tokens.color.text_muted }) })}>{row.content}</p>
  </template>
</div>
```

Copy an example with `npx spin component copy select basic`, edit the markup, and render the tag. The full copy-and-render flow is in [Write a .spin component](/docs/components/spin-tutorial) and [Interactive components](/docs/components/overview).

## Script and markup

The script supports imports, type and interface declarations, and bindings in the form `const name = factory(args)`. Other statements are stripped before type checking. A binding can also use `consume(handle)` to read a value provided by an ancestor.

```html
<script lang="ts">
import { avatar } from "@spinjs/runtime/avatar";

const machine = avatar({ label: "Paula Aster", fallback: "PA", src: "https://i.pravatar.cc/80?img=1" });
</script>
```

Template expressions can read script bindings (`s`, `machine`), the current loop row, event handler parameters, and the standard value globals below.

## Text and attribute values

`{expr}` in text renders the value and re-renders when its reactive reads change. `null` and `undefined` render as nothing.

In a template whose script binds `const s = pagination({ count: 100, pageSize: 10 })`, this line shows the user `1–10 of 100` and updates when the page changes:

```html
<div class={ui({ textStyle: "body", color: tokens.color.text_muted })}>{s.pageRange.start + 1}–{s.pageRange.end} of {s.count}</div>
```

A plain `attr={expr}` always writes a content attribute, on any element: the value is stringified, `true` sets an empty attribute, and `null`, `undefined`, or `false` removes the attribute. A plain `attr="text"` stays static.

Because `false` removes the attribute instead of writing `"false"`, boolean ARIA states need both strings spelled out. The button below tells assistive technology whether page size 10 is active:

```html
<button aria-pressed={s.pageSize === 10 ? "true" : "false"} on:click={() => s.setPageSize(10)}>10</button>
```

The standard value globals stay in scope inside expressions: `Number`, `BigInt`, `String`, `Boolean`, `Symbol`, `Math`, `JSON`, `Object`, `Array`, `Date`, `RegExp`, `Map`, `Set`, `WeakMap`, `WeakSet`, `Intl`, `parseInt`, `parseFloat`, `isNaN`, `isFinite`, `encodeURI`, `decodeURI`, `encodeURIComponent`, `decodeURIComponent`, `Infinity`, and `NaN` — enough to convert and format display values, as in `Number(event.target.value)`. A script binding, loop row, or handler parameter with the same name wins over the global. Anything else must come from a binding, the row, or a handler parameter: browser and effectful APIs such as `document`, `fetch`, and timers are not in scope, so pass already-typed data into the machine rather than reaching outside the template.

To pass an object or array to a nested custom element, use a spread rather than `attr={expr}`, which would turn it into a string. The target element must declare a writable property for that name. For example, if `<acme-child>` has an `items` setter, it receives the array from `s.items`:

```html
<acme-child {...{ items: s.items }}></acme-child>
```

## Part spreads and style configs

`{...s.Trigger(...)}` spreads the part's attributes onto the element: roles, ARIA attributes, ids, keyboard handling, focus management, and directives. Keep the spread on the right element and do not re-implement what it gives you. Use typed calls to style a part: `base` always applies, and the other keys are state variants the component turns on and off, typed per part.

```html
<button {...s.Trigger({
  base: ui({ display: "flex", alignItems: "center", padding: tokens.spacing[3] }),
  open: ui({ backgroundColor: tokens.color.surface_raised }),
})}>Choose</button>
```

For a repeated part, pass the row first, then any styling. This example uses the tabs component from the beginning of this page:

```html
<template for={s.items} as={row} key={row.value}>
  <button {...s.Trigger(row)}>{row.label}</button>
</template>
```

On an ordinary button you can choose between two complete style calls. For example, import `button` from `acme-ui/primitives` to highlight the current page size:

```html
<button
  class={s.pageSize === 10 ? button({ tone: "primary" }) : button({ tone: "secondary" })}
  aria-pressed={s.pageSize === 10 ? "true" : "false"}
  on:click={() => s.setPageSize(10)}
>10</button>
```

A `<style>` block inside `.spin` is a compile error. Use `ui()` with theme values or customize the primitive instead.

## Events and actions

`on:` attaches a DOM listener. The name after the colon is the DOM event name, and the handler's own parameters are left alone so `(event) => ...` sees the real event.

```html
<button on:click={() => s.setPageSize(10)}>10</button>
```

`use:` attaches an [action](/docs/components/actions): reusable DOM behavior with a lifecycle tied to the element. The action must be registered by Spin or exported from a nearby `actions/*.action.ts` file. The parameter can follow state without reattaching the action.

For example, if `s` is a select instance, this panel closes on Escape or an outside pointer:

```html
<div show={s.open} use:dismissable={{
  onEscape: () => s.setOpen(false),
  onOutside: () => s.setOpen(false),
}}>Panel content</div>
```

The select's own `Content` part already supplies dismissal behavior. Do not attach this action to it a second time.

## Conditionals and loops

`show={expr}` renders the element and its subtree only while the expression holds, and unmounts it otherwise. There is no `<template if>`; conditionals live on the element.

In an editor bound with `const s = editable({ value: "Ada Lovelace" })`, the user sees plain text normally and gets an input only while editing:

```html
<span show={!s.editing} {...s.Preview({ base: "block min-w-0 cursor-text px-2 py-1 type-body" })}>{s.valueText}</span>
<input show={s.editing} {...s.Input({ base: "bare w-full px-2 py-1" })} />
```

`<template>` only loops: `for={items}` names the source, `as={row}` names the row, and `key={...}` names the stable identity. Always key by a stable id such as `row.value`, never by position — rows rebind in place when the list moves, and the index default is only a fallback.

Each row below renders one carousel item the user can move through:

```html
<template for={s.getItemIndexes()} as={row} key={row.value}>
  <div {...s.Item(row)}></div>
</template>
```

## Slots

A `<slot>` marks where the component renders children supplied by its host. Content inside the slot is the fallback when the host does not supply anything for that name:

```html
<slot name="help">Choose an option.</slot>
```

The host supplies content for that slot with the matching `slot` attribute:

```html
<acme-field><span slot="help">Pick a delivery day.</span></acme-field>
```

Slot names can also be expressions, including an expression that reads the current loop row.

## Includes, comments, and file boundaries

`<include file="./appointment.spin" />` inlines another markup file before compilation, so shared date-picker chrome lives in one place. `<!-- comments -->` are stripped before parsing — they never reach the DOM. A file that looks like a document (`<!doctype>`) or contains a `<style>` block fails to compile with the file and line named.

## File names, tags, and loading

The tag derives from the project prefix and the file path: `spin/components/select/basic.spin` with prefix `acme` compiles to `<acme-select-basic>`. Registration is one import before any framework renders or hydrates:

```ts
// src/main.tsx
import "acme-ui/components";
```

The next dev start or build also refreshes `src/spin-components.d.ts` with types for the detected frameworks. Props travel down — object props as properties — and component events arrive back as `CustomEvent`s whose payload lives in `detail`. In React:

```tsx
<acme-select-basic
  items={fruits}
  value={value}
  onvalue-change={(event) => setValue(event.detail.value)}
/>
```

If a framework renders before the custom element upgrades, it can stringify an object prop; register first, or assign object properties after mount. When surrounding code needs more than props and events — calling a command from outside — use the [element API](/docs/components/element-api). The per-component props, events, commands, and examples live in the [component catalog](/components).

## What the language does not have

- No `<template if>`, `v-if`, or `{#if}`: conditionals are `show={expr}` on the element.
- No two-way binding syntax: hosts write props in and read `CustomEvent`s back.
- No directives besides `on:`, `use:`, `show=`, `{...spread}`, `<template for>`, and `<slot>`. Anything else is an attribute.
- No script logic beyond imports, types, machine calls, and `consume`: helpers, derived constants, and branching live in the machine or inline in expressions.
- No browser or effectful globals in expressions: `document`, `fetch`, and timers have no binding to read from — only the value globals above stay in scope.
