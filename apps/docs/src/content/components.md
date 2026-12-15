If your form needs a simple list, start with a native `<select>` and give it your theme’s styles with `field()`. If you need more control over the options or trigger, copy a Spin component. You get markup you can edit, with keyboard navigation, focus handling and selection already connected.

## Copy an example

In an [initialized app](/docs/getting-started/quickstart), run:

```bash
npx spin component copy select basic
```

Open `spin/components/select/basic.spin`. This is your copy. Spin compiles it into a web component when you start the dev server or build. The file path and your project’s element prefix give it a name. With prefix `acme`, the tag is `<acme-select-basic>`.

Import the stylesheet and register your components once in your entry file, before rendering. These imports use the **brand** name from the quickstart. If your brand is `default` and your tag prefix is `acme`, use `default-ui` for the imports and keep `acme` on the tag.

```ts
import "acme-ui/styles.css";
import "acme-ui/components";
```

## Pass in the choices and read the result

The picker takes an `items` array and a `value` array. Selecting an option sends a `value-change` event. Read `event.detail.value` to get the selected IDs. Even for a single selection you get an array, so read `value[0]` for the first choice and handle an empty array when nothing is selected.

Here’s a complete React 19 component:

```tsx
import { useState } from "react";

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
];

export default function FruitPicker() {
  const [value, setValue] = useState<string[]>(["apple"]);
  const current = fruits.find((fruit) => fruit.value === value[0]);
  return (
    <section>
      <acme-select-basic
        items={fruits}
        value={value}
        onvalue-change={(event) => setValue(event.detail.value)}
      />
      <p>{current ? `Current pick: ${current.label}.` : "Nothing picked yet."}</p>
    </section>
  );
}
```

The same picker works in other frameworks. Use the same `fruits` data and start the selection at `["apple"]`. The binding syntax differs:

```tsx
// Solid
const [value, setValue] = createSignal(["apple"]);

<acme-select-basic
  prop:items={fruits}
  prop:value={value()}
  on:value-change={(event) => setValue(event.detail.value)}
/>
```

```vue
<!-- Vue: use a ref for value -->
<acme-select-basic
  :items="fruits"
  :value="value"
  @value-change="(event) => { value = event.detail.value; }"
/>
```

```svelte
<!-- Svelte 5: use $state for value -->
<acme-select-basic
  items={fruits}
  value={value}
  onvalue-change={(event) => (value = event.detail.value)}
/>
```

In plain JavaScript, set the properties on the element after you render it:

```js
const picker = document.querySelector("acme-select-basic");
picker.items = fruits;
picker.value = ["apple"];
picker.addEventListener("value-change", (event) => console.log(event.detail.value));
```

**Missing options?** Arrays and objects must reach the picker as properties. If the framework renders before registration, it may turn them into strings. Check the import order first. If you can’t register before rendering, assign the properties after mount.

## Change the trigger without losing keyboard support

The script in the copied file connects the data to `select` from `@spinjs/runtime/select`. In the markup, look for the button with `{...s.Trigger()}` or `{...s.Trigger({...})}`. This expression adds the attributes and handlers that make the button open the list and tell assistive technology when it’s open.

Keep the expression on the button. Edit the options inside it. With `button` from `acme-ui/primitives`, `ui` from `@spinjs/runtime` and `tokens` from `acme-ui/tokens`, a trigger can look like this:

```html
<button {...s.Trigger({
  base: button({ tone: "secondary" }),
  open: ui({ backgroundColor: tokens.color.surface_raised }),
})}>{s.valueAsString || "Choose fruit"}</button>
```

`base` applies all the time. `open` applies only while the list is visible. For repeated parts like `s.Item(row)`, pass the row first, then the style options. Leave the hidden native control in place if you submit the value with a form.

Try opening the list with the keyboard, moving to another option and pressing Enter. To open the picker from somewhere else on the page, use its [element methods](/docs/components/element-api).

## Learn the template language

[Write a component](/docs/components/spin-tutorial) walks through a complete tabs example. The [.spin syntax](/docs/components/spin-syntax) reference covers expressions, events, slots and loops. To see the properties, events and methods for a different component, open its page in the [catalog](/components) or run `npx spin component contract select` with its name.
