A `.spin` file defines one custom element: an optional `<script lang="ts">` setup block and HTML markup. Spin compiles it into a reactive custom element whose markup uses your design system's tokens, primitives and styles.

The example below is a two-tab box-office panel. It creates a `tabs` machine, spreads its parts onto ordinary HTML elements, and styles each part with `ui()` and theme tokens. Replace `@<your-design-system>` with your design system's import name.

```html title="spin/components/box-office-tabs.spin"
<script lang="ts">
import { ui } from "@spinjs/spin";
import { tabs } from "@spinjs/spin/machines";
import { tokens } from "@<your-design-system>/tokens";

const s = tabs({
  items: [
    { value: "today", label: "Today", content: "Doors open at 7:00 pm." },
    { value: "tomorrow", label: "Tomorrow", content: "Shows at 6:00 and 9:00 pm." },
  ],
  defaultValue: "today",
});
</script>

<div {...s.Root()}>
  <div {...s.List({ base: ui({ display: "flex", gap: tokens.spacing[1] }) })}>
    <template for={s.items} as={row} key={row.value}>
      <button
        {...s.Trigger(row, {
          base: ui({
            paddingInline: tokens.spacing[3],
            paddingBlock: tokens.spacing[1],
            textStyle: "label",
          }),
          selected: ui({
            backgroundColor: tokens.color.surface_raised,
            boxShadow: tokens.shadow.sm,
          }),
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

The script creates one controller named `s`. The markup reads `s` and `s.items`, and spreads `s.Root`, `s.List`, `s.Trigger` and `s.Content` onto the elements they describe. Those spreads carry ids, roles, ARIA attributes, focus handling and keyboard behavior; you supply the elements and styles. `base` styles every tab, while `selected` and `notSelected` add state styles.

To start from a shipped behavior, copy its example with `npx spin component copy select basic`. The [tutorial](/docs/components/spin-tutorial) builds a complete component, and [Components](/docs/components/overview) covers props, events and framework binding.

## Setup script

A `<script lang="ts">` block is optional. Spin retains imports, `type` and `interface` declarations, and these four declaration forms:

- **Machine controller.** `const s = tabs({...})` creates an instance of the behavior imported from its package subpath. The template reads its fields, calls its commands and spreads its parts through `s`.
- **Style call.** `const panel = ui({...})` computes a class string during setup and exposes it as a plain binding. Layout patterns, primitives, icons and style helpers imported from `@spinjs/spin` or your design system's `/primitives` and `/icons` modules work the same way. Functions imported from project files are called directly in template expressions instead, such as `{formatDate(row.date)}`.
- **Element props.** `const view = props<Props>({...})` declares inputs the host can set on the element, with defaults and optional types. Reads are live in the template. The host writes the field names (`label`, `items`) as properties, not the binding name (`view`); pass arrays and objects as properties. Without a type argument, fields and primitive types are inferred from the defaults.
- **Ancestor instance.** `const parent = consume(select)` binds to the API of a `select` machine created by an ancestor element. It throws during mount when no ancestor provides one.

```ts title="Setup script declarations inside a .spin file"
interface Props {
  label: string;
  disabled?: boolean;
}

const view = props<Props>({ label: "Showtime", disabled: false });
```

The template reads the host's value with `{view.label}` and falls back to `"Showtime"` when the host sets neither a property nor an attribute. Both `props` and `consume` are script built-ins; they do not need an import.

Imports from your design system or project files are available in template expressions; type-only imports are erased. Type and interface declarations are erased at runtime. Any other statement in the script — local constants, helper functions, loops, `await`, side effects — is dropped during compilation and does not run. Put logic in the machine, import a helper and call it in an expression, or handle it in an event handler.

## Template expressions and attributes

A template can have one or several root elements.

`{expr}` in text renders the value and re-runs when a reactive value it reads changes. `null` and `undefined` render as nothing; other values are converted to text. For example, with `const s = pagination({ count: 100, pageSize: 10, page: 1 })` in the setup script, this line renders `1–10 of 100` and updates when the page changes:

```html
<div>{s.pageRange.start + 1}–{s.pageRange.end} of {s.count}</div>
```

Expressions can read script bindings (`s`, `view`, style constants), the current loop row, event-handler parameters, imported values, and a fixed set of standard JavaScript globals (constructors, `Math`, `JSON`, `Date`, `RegExp`, collections, typed arrays, `Intl`, `Promise`, error types and the parse/encode helpers). A script binding, loop row or parameter with the same name wins over a global. Bare browser APIs such as `document`, `window`, `fetch` and timers are not bound; pass data in through props or machine state and keep DOM effects in actions.

A plain `attr={expr}` writes a content attribute on any element. Strings and numbers are stringified; `true` writes an empty attribute; `false`, `null` and `undefined` remove the attribute. A static `attr="text"` stays as written. Because boolean ARIA states need the strings `"true"` and `"false"`, spell both out:

```html
<button
  aria-pressed={s.pageSize === 10 ? "true" : "false"}
  on:click={() => s.setPageSize(10)}
>10</button>
```

To pass an object or array to a nested custom element, use a spread rather than `attr={expr}`. A spread assigns a property when the target element declares a writable property with that name, and falls back to an attribute otherwise:

```html
<child-element {...{ items: s.items }}></child-element>
```

## Part spreads and style variants

A machine controller exposes parts as callable spreads: `s.Root()`, `s.List()`, `s.Trigger(...)`, `s.Content(...)`. Spread the result onto the element that plays that role:

```html
<button {...s.Trigger()}>Choose</button>
```

The spread returns roles, ARIA attributes, ids, event handlers and directives. Keep the spread on the right element and do not re-implement what it provides. For a repeated part, pass the row first and the style config second: `s.Trigger(row, style)`. For a single part, pass only the style config: `s.Trigger(style)`.

In a style config, `base` applies in every state. The other keys are the part's state variants, typed by the component and switched on and off by the machine. Use class strings from `ui()` or a primitive. For a part with an `open` variant, for example:

```html
<button
  {...s.Trigger({
    base: ui({
      display: "flex",
      alignItems: "center",
      padding: tokens.spacing[3],
    }),
    open: ui({ backgroundColor: tokens.color.surface_raised }),
  })}
>Choose</button>
```

On ordinary elements, style with `class={ui(...)}` or a primitive call. When appearance changes completely between states, choose between complete calls instead of stacking partial classes. With `button` imported from `@<your-design-system>/primitives`, this button highlights the page-size 10 option in the pagination example:

```html
<button
  class={s.pageSize === 10 ? button({ tone: "primary" }) : button({ tone: "secondary" })}
  aria-pressed={s.pageSize === 10 ? "true" : "false"}
  on:click={() => s.setPageSize(10)}
>10</button>
```

> **Rule:** A `<style>` block stops compilation. Style parts with `ui()` and theme tokens, or use a primitive, so visual decisions stay in the theme.

## Events and actions

`on:event={handler}` attaches a DOM event listener. The name after the colon is the DOM event name, and the handler receives the native event and its own parameters unchanged. It can be an inline arrow function or a function from the script scope. There are no event modifiers; call `event.preventDefault()` inside the handler when needed.

```html
<button on:click={() => s.setPageSize(10)}>10</button>
```

`use:name={param}` attaches an [action](/docs/components/actions) to the element: reusable DOM behavior with a lifecycle tied to that element. The action can be shipped by Spin (such as `dismissable`) or exported from an `actions/*.action.ts` file near the component. The parameter expression is reactive: when a value it reads changes, Spin calls the action's `update` hook without reattaching the action; `destroy` runs on unmount.

With a `select` binding named `s`, this separate panel closes on Escape or on a pointer outside it:

```html
<div
  show={s.open}
  use:dismissable={{
    onEscape: () => s.setOpen(false),
    onOutside: () => s.setOpen(false),
  }}
>
  Filter results
</div>
```

The select's own `Content` part already supplies dismissal; do not attach `use:dismissable` to it a second time. [Actions](/docs/components/actions) lists the shipped actions and how to write a local one.

## Conditionals and loops

`show={expr}` renders the element and its subtree only while the expression is truthy, and removes them when it becomes false. It is structural: no wrapper element remains between parent and child. There is no `if` block or `else` form; put a condition on each element that should appear. With an `editable` binding named `s`, for example, the preview shows while `!s.editing` and the input mounts only while editing:

```html
<span
  show={!s.editing}
  {...s.Preview({
    base: ui({
      display: "block",
      cursor: "text",
      paddingInline: tokens.spacing[2],
      paddingBlock: tokens.spacing[1],
      textStyle: "body",
    }),
  })}
>{s.valueText}</span>
<input
  show={s.editing}
  {...s.Input({
    base: ui({
      width: "full",
      paddingInline: tokens.spacing[2],
      paddingBlock: tokens.spacing[1],
      borderWidth: tokens.border.width,
      borderStyle: "solid",
      borderColor: tokens.color.border_strong,
      borderRadius: tokens.radius.md,
      backgroundColor: tokens.color.field,
    }),
  })}
/>
```

`<template>` is the only loop construct. `for={rows}` takes the array to render; `as={row}` names each item (default `item`); `key={...}` returns a stable identity (default loop index). Spin reuses a row's DOM and state when its key survives a reorder, and updates the row in place when the item for that key changes. Without a key, identity is the index, so state follows position. Use a stable field such as `row.value`, never the array position.

For example, with a `carousel` binding named `s`, each row carries a `value`:

```html
<template for={s.getItemIndexes()} as={row} key={row.value}>
  <div {...s.Item(row)}>{row.label}</div>
</template>
```

## Slots

A `<slot>` marks where a component receives children from its host. A slot without `name` receives children without a `slot` attribute; `<slot name="help">` receives children with `slot="help"`. The children inside `<slot>` are fallback content used when the host supplies none. Assigned nodes are moved, not cloned, so their listeners and state travel with them; whitespace-only text nodes are ignored.

```html
<!-- Inside the component template -->
<slot name="help">Choose a delivery day.</slot>

<!-- In the host page -->
<app-field>
  <span slot="help">Tell us the best delivery day.</span>
</app-field>
```

`name` can be an expression, including inside a loop: `<slot name={row.id}>`. To fill a component's default slot, place children inside its tag without a `slot` attribute.

## Includes, comments and boundaries

`<include file="./appointment.spin" />` inlines the included file's markup before parsing. Paths resolve relative to the including file, nested includes work, and cycles fail compilation. The included file's script imports are hoisted into the including file's script, but its other script declarations are discarded, so keep machine setup in the including file.

HTML comments (`<!-- ... -->`) are stripped before parsing and never reach the DOM. A component is not a document: a `<style>` block fails compilation with the file and line named, and a `<!doctype>` fails as a document rather than a component. Keep document-level markup in the host page.

## Files, tags and registration

With the element prefix `app`, `spin/components/select/basic.spin` registers as `<app-select-basic>`: the path under `spin/components/`, without `.spin`, joins with hyphens after the prefix. Choose the prefix when initializing a project or configuring the build plugin; without one, Spin derives it from the package name and falls back to `app`. The next dev start or build refreshes `src/spin-components.d.ts` (or `<components-dir>/components.d.ts` when the project has no `src/` directory) with the tag, element props, commands, events and JSX types for the project's frameworks.

Register components once in the app entry before the first render or hydration:

```ts title="src/main.ts"
import "@<your-design-system>/styles.css";
import "@<your-design-system>/components";
```

Props travel down as element properties; object and array props must be assigned as properties, while primitive values also work as attributes. Component events bubble as `CustomEvent`s whose payload is in `event.detail`. In React 19:

```tsx title="React 19"
<app-select-basic
  items={fruits}
  value={value}
  onvalue-change={(event) => setValue(event.detail.value)}
/>
```

Solid, Vue and Svelte binding syntax is in [Components](/docs/components/overview). If a framework renders before the custom element upgrades, an object prop can be stringified; register first or assign object properties after mount. To call a method on the element from application code, use the [element API](/docs/components/element-api). The [component catalog](/components) lists each component's props, events and commands.

## What the language does not have

- No template `if`/`else` blocks (`v-if`, `{#if}`): use `show={expr}` on an element.
- No two-way binding syntax: hosts pass props in and read `CustomEvent`s out.
- No `<style>` blocks: style with `ui()` and theme tokens, or primitives.
- No event modifiers or other directives. The template vocabulary is `on:`, `use:`, `show={...}`, `{...spread}`, `<template for>`, `<slot>` and compile-time `<include>`; everything else is an HTML element or attribute.
- No script logic beyond imports, types, the declarations above and `props()`: other statements are dropped, and bare browser APIs have no template binding. Imported helpers can be called in expressions; DOM behavior belongs in actions or event handlers.
