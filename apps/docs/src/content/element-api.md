Every generated component exposes a small host API: inputs as element properties (and attributes where the component declares them), commands as methods on the element, and state changes as `CustomEvent`s. Most screens only need props and events. Use a command when something outside the component must make it act — for example, opening a picker after a validation error so the customer can correct a choice.

## Call a command on the element

After [registering your select](/docs/components/overview), query the element. The generated `src/spin-components.d.ts` adds your project's tags to `HTMLElementTagNameMap`, so TypeScript types `querySelector` with the component's properties and commands:

```ts
const picker = document.querySelector("app-select-basic");
picker?.setOpen(true);
```

Replace `app-select-basic` with your tag. If your editor only offers generic `HTMLElement` methods, start the dev server or run a build to refresh `src/spin-components.d.ts`, and check that the tag matches your element prefix.

Use your framework's ref when there is more than one picker or when it can mount conditionally. In Solid:

```tsx
import { button } from "@<your-design-system>/primitives";

const showtimes = [
  { value: "18:00", label: "6:00 pm" },
  { value: "20:00", label: "8:00 pm" },
];

let picker: HTMLElementTagNameMap["app-select-basic"] | undefined;

export function ShowtimePicker() {
  return (
    <>
      <button
        type="button"
        class={button({ tone: "secondary" })}
        onClick={() => picker?.setOpen(true)}
      >
        Change showtime
      </button>
      <app-select-basic
        ref={(node) => { picker = node; }}
        prop:items={showtimes}
      />
    </>
  );
}
```

In React use `useRef` or a callback ref with the same element type; in Vue use a template ref; in Svelte use `bind:this`. Commands return nothing and do not report state. Call them while the element is mounted, then listen for the matching change event to observe the result.

## Read changes from events

Commands and user input emit the same events, so an app does not need to know whether a click, a key press or a method changed the state. Events bubble and carry their payload in `event.detail`:

```ts
const picker = document.querySelector("app-select-basic");

picker?.addEventListener("open-change", (event) => {
  const { open } = (event as CustomEvent<{ open: boolean }>).detail;
  console.log(open ? "Choosing" : "Closed");
});

picker?.addEventListener("value-change", (event) => {
  const { value } = (event as CustomEvent<{ value: string[] }>).detail;
  console.log(value);
});
```

For a select, `open-change` reports whether the list is open, and `value-change` reports the selected IDs in `detail.value` along with the selected rows in `detail.items`. Input properties hold what your app assigned: `picker.value` stays at the last value you wrote, even after a customer chooses a different option. Keep the current selection in your own state, initialize it with the starting value, update it from `value-change`, and pass it back as a property if the control is controlled.

## Which methods and events can I use?

The [component catalog](/components) lists each component's props, events, commands, readers and template parts. From a terminal, `npx spin component list` lists the available components, and `npx spin component contract select` prints one component's contract: its kind, tags, variants, tokens read or spent, manifest (parts, slots, readers, methods, commands and events) and examples. Replace `select` with the component you are using. Add `--format json` when a script reads the answer.

The live example on this page calls `setOpen`, `close` and `clearValue` on a select element and records the `open-change` and `value-change` events it dispatches.
