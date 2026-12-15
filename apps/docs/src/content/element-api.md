Most screens only need to pass data to a component and listen for changes. Use a method when something outside the component needs to act on it. For example, a validation error might take the customer back to a picker and open it so they can correct a choice.

## Call a method on the element

After [registering your select](/docs/components/overview), get a reference to the element. In TypeScript, querying by the tag name lets the editor suggest the methods Spin generated for that tag:

```ts
const picker = document.querySelector("acme-select-basic");
picker?.setOpen(true);
```

Use your framework’s ref if there’s more than one picker or if the component can come and go. Here’s a Solid example:

```tsx
import { button } from "acme-ui/primitives";

let picker: HTMLElementTagNameMap["acme-select-basic"] | undefined;

<>
  <button type="button" class={button()} onClick={() => picker?.setOpen(true)}>
    Change fruit
  </button>
  <acme-select-basic ref={(node) => { picker = node; }} prop:items={fruits} />
</>
```

Call methods while the element is mounted. If the editor only offers generic HTML methods, start the dev server or build to refresh `src/spin-components.d.ts` and check that the tag matches the prefix in your app.

## Read changes from events

You don’t have to track whether an action came from a click, keyboard input or a method. Listen for the change you care about:

```ts
const picker = document.querySelector("acme-select-basic");
picker?.addEventListener("open-change", (event) => {
  console.log(event.detail.open ? "Choosing" : "Closed");
});
picker?.addEventListener("value-change", (event) => {
  console.log(event.detail.value);
});
```

For a select, `open-change` reports whether the list is open. `value-change` reports an array of selected IDs. If another part of the page needs that selection, initialize your app state with the starting value and update it from the event.

## Which methods and events can I use?

Check the [component catalog](/components) or run `npx spin component contract select`. Replace `select` with the name of the component you’re using. The same approach works for dialogs, popovers and tooltips.
