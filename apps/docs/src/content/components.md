A [primitive](/docs/primitives/overview) styles an element whose behavior the browser already provides. A Spin component connects several elements so they behave as one control.

Consider a select. If the browser’s menu works for your form, use a native `<select>` with `field()`. If each option needs a second line of text or a selection indicator you can style, try [Spin’s Select](/components/select). You control the markup for the trigger, list and options. Spin keeps track of which option is highlighted, which is selected and where focus should go when the list closes.

## What you own when you copy a component

In an [initialized project](/docs/getting-started/quickstart), copy the basic Select example:

```bash
npx spin component copy select basic
```

By default, the command creates `spin/components/select/basic.spin`. Open the file and you’ll find two parts:

- The script imports `select` from `@spinjs/spin/machines` and calls it to set up the [state machine](/docs/components/machines) that handles selection and keyboard interaction. The machine stays in the package.
- The template describes the elements, their order and their styles. This is your code. You can change it without maintaining a separate keyboard implementation.

The connection between the two is visible in the template. On the button that opens the list, `{...s.Trigger(...)}` supplies attributes and event handlers. Inside that call, `base` supplies the usual classes and `open` adds classes while the list is open. To change the open border, edit the `open` style and keep the trigger binding on the button.

## How the app gets a custom element

The [build plugin](/docs/getting-started/install) compiles the `.spin` file into a custom element. Each app that uses it imports the design system’s stylesheet and registration module once, before rendering the element. Replace `@<your-design-system>` with your design system’s import name.

```ts title="src/main.ts"
import "@<your-design-system>/styles.css";
import "@<your-design-system>/components";
```

The **import name** tells the bundler which design system to load. The **element prefix** and the component’s path determine the HTML tag. Use the tag reported by the copy command.

> **Example:** With the element prefix `app`, the file `select/basic.spin` becomes `<app-select-basic>`. The examples below use that tag to choose a showtime. Substitute your own tag wherever you see `app-select-basic`.

## Pass data in and read changes

The app supplies the available showtimes. Give each option a stable `value` for your app and a `label` for the person choosing. Set `items` and `value` as JavaScript properties so the element receives arrays rather than text.

```js title="Browser entry, after registration"
const showtimes = [
  { value: "18:00", label: "6:00 pm" },
  { value: "20:00", label: "8:00 pm" },
  { value: "22:00", label: "10:00 pm" },
];

const picker = document.createElement("app-select-basic");
picker.label = "Showtime";
picker.items = showtimes;
picker.value = ["18:00"];
picker.addEventListener("value-change", (event) => {
  const [time] = event.detail.value;
  console.log(time ?? "No showtime selected");
});
document.body.append(picker);
```

Select uses an array even for a single choice. Choosing **8:00 pm** sends `["20:00"]` in `event.detail.value`. Clearing the selection sends `[]`.

**Read the selection from the event.** Unlike a native select, `picker.value` reports the last value your app assigned. In this example it stays `["18:00"]` even after the customer chooses another time. If another part of your app needs the current selection, update your app state in the event handler.

## Use the same element in a framework

The tag, properties and event stay the same. Only the binding syntax changes. These examples assume `showtimes` is the array above and `onChange` reads `event.detail.value`.

```tsx title="React 19"
<app-select-basic label="Showtime" items={showtimes} onvalue-change={onChange} />
```

```tsx title="Solid"
<app-select-basic label="Showtime" prop:items={showtimes} on:value-change={onChange} />
```

```vue title="Vue"
<app-select-basic label="Showtime" :items.prop="showtimes" @value-change="onChange" />
```

```svelte title="Svelte 5"
<app-select-basic label="Showtime" items={showtimes} onvalue-change={onChange} />
```

For Vue, configure the template compiler’s `isCustomElement` option to recognize your element prefix. If the picker shows the example’s original options, check that registration happened before rendering and that `items` reached the element as an array.

## Check an edit with the keyboard

After changing the trigger, start with **6:00 pm** selected. Open the list with Enter, move the highlight to **8:00 pm** and press Escape. The selection should still be **6:00 pm**. Repeat the steps and press Enter instead. This time the selection should change and the trigger should regain focus.

See the [element API](/docs/components/element-api) to open or clear a picker from application code. To build your own template, follow [Write a component](/docs/components/spin-tutorial) or look up a binding in the [.spin syntax](/docs/components/spin-syntax) reference.
