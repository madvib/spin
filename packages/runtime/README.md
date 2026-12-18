# @spinjs/spin

Use Spin to style native HTML and add interactive controls that work in React, Solid, Vue, Svelte and plain JavaScript. You own the markup. Spin handles details like keeping keyboard focus and selection in sync as a menu opens and closes.

Install the runtime alongside the [development tools](https://www.npmjs.com/package/@spinjs/dev), which generate your styles and compile your components:

```sh
npm install -D @spinjs/dev
npm install @spinjs/spin
npx spin init --name your-brand --prefix your-brand
```

## Start with HTML

For a submit button, let the browser handle the form. Use `button()` for its appearance. Use `ui()` to arrange the controls. The result goes on `class` or `className` just like any other class name.

```ts
import "your-brand-ui/styles.css";
import { button } from "your-brand-ui/primitives";
import { tokens } from "your-brand-ui/tokens";
import { ui } from "@spinjs/spin";

const form = document.querySelector("form")!;
form.className = ui({ display: "grid", gap: tokens.spacing[3] });
const save = document.createElement("button");
save.type = "submit";
save.textContent = "Save changes";
save.className = button({ tone: "primary" });
form.append(save);
```

Spin creates the `your-brand-ui` imports from the brand name. Use `default-ui` if you kept the default. Import the stylesheet only once, in your app entry.

## Add a custom picker

Use a native `<select>` for a simple list. If you want to customize the options or the trigger, copy a complete example:

```sh
npx spin component copy select basic
```

Edit `spin/components/select/basic.spin` in your project. Spin compiles it into a web component. With `--prefix your-brand`, the tag is `<your-brand-select-basic>`. Register it in your app entry **before** rendering so arrays and objects arrive as properties instead of strings:

```ts
import "your-brand-ui/styles.css";
import "your-brand-ui/components";
```

React 19 example:

```tsx
import { useState } from "react";

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
];

export function FruitPicker() {
  const [value, setValue] = useState<string[]>(["apple"]);
  return (
    <your-brand-select-basic
      items={fruits}
      value={value}
      onvalue-change={(event) => setValue(event.detail.value)}
    />
  );
}
```

The select reports an array even for a single choice. Clearing it gives you `[]`. In Solid, bind `prop:items`, `prop:value` and `on:value-change`. [See the Vue, Svelte and Solid examples](https://spinjs.pages.dev/docs/components/overview).

## Customize the trigger

Inside the copied `.spin` file, keep `s.Trigger()` on the button. It supplies the attributes and keyboard handlers. Change the styles inside the call instead. For example, using `button`, `ui` and `tokens` from the imports above:

```html
<button {...s.Trigger({
  base: button({ tone: "secondary" }),
  open: ui({ borderColor: tokens.color.focus_ring }),
})}>{s.valueAsString || "Choose fruit"}</button>
```

## When another control needs to open the picker

Call a method on the mounted element. Listen for its events to update your app:

```ts
const picker = document.querySelector("your-brand-select-basic");
picker?.addEventListener("open-change", (event) => console.log(event.detail.open));
picker?.setOpen(true);
```

Start the dev server or build to refresh the generated element types. `npx spin component contract select` lists the select’s properties, methods and events.

[Component catalog](https://spinjs.pages.dev/components) · [Write a component](https://spinjs.pages.dev/docs/components/spin-tutorial) · [Element API](https://spinjs.pages.dev/docs/components/element-api) · [Actions](https://spinjs.pages.dev/docs/components/actions)
