Pressing Enter on a closed [Select](/components/select) opens the list. Pressing Enter again chooses an option. The key is the same. What it means depends on the state of the control.

A **state machine** describes those rules. The **runtime** runs the machine for each component instance and keeps the template in sync with it. When you [copy a component](/docs/components/overview), you can edit the markup without writing either one.

## What changes when you move through a list?

Select has three **states**: `idle`, `focused` and `open`. It also keeps **context**: data such as the available options, the highlighted option and the selected values. The highlight can change many times while the state stays `open`.

> **Example:** A customer has chosen 6:00 pm. They open the list and move the highlight to 8:00 pm. At this point the app should still show seats for 6:00 pm.

- **Escape** closes the list and clears the highlight. The selection stays at 6:00 pm.
- **Enter** chooses the highlighted option. In a single-select list with the default settings, the list closes and the selection changes to 8:00 pm.

Each response to an event is a **transition**. It can change the state, update the context, or do both. Keeping the highlight separate from the selection lets the customer explore the list without changing their booking.

## How a transition reaches the page

The machine itself doesn’t know about HTML. Spin uses `defineComponent` to connect the machine to the template and to the app that renders it. In the basic Select example, `s` is the result of calling `select()` in the `.spin` file.

1. **The template binds a part.** Spreading `{...s.Trigger(...)}` onto a button gives it keyboard handlers and attributes such as `aria-expanded`.
2. **The handler sends an event.** With the list open, Arrow Down sends `CONTENT.ARROW_DOWN` to the machine. The machine updates `highlightedValue`.
3. **The runtime updates the affected bindings.** The option bound with `s.Item(row, ...)` can now show its highlighted style. The trigger still displays the selected value through `s.valueAsString`.
4. **The app hears about the change.** Select reports `highlight-change` as the highlight moves. Listen for `value-change` instead if you want to fetch seats only when the selection changes.

Machine events such as `CONTENT.ARROW_DOWN` are inputs to the machine. Events such as `value-change` are DOM events on the custom element. In application code, use the [element’s methods and events](/docs/components/element-api) rather than sending machine events yourself.

## Run the Select machine without a browser

To test an interaction rule in isolation, use `interpret` to create a running instance. This example sends the same events as opening the list, moving down one option and cancelling:

```ts title="showtimes.ts"
import { interpret } from "@spinjs/spin/machines";
import { selectMachine } from "@spinjs/spin/machines";

const picker = interpret(selectMachine({
  items: [
    { value: "18:00", label: "6:00 pm" },
    { value: "20:00", label: "8:00 pm" },
  ],
  value: ["18:00"],
}));

picker.send({ type: "OPEN" });
picker.send({ type: "CONTENT.ARROW_DOWN" });
console.log(picker.state.context.highlightedValue);

picker.send({ type: "LAYER.ESCAPE" });
console.log(picker.state.value, picker.state.context.value);
picker.stop();
```

The first log prints `20:00`. The second shows the state `focused` and the unchanged selection `["18:00"]`. The machine can tell you that the trigger should have focus. Only a browser test can tell you whether the rendered button actually received it.

## How the runtime tracks changes

A **signal** holds a value. Calling it with no arguments reads the value; calling it with an argument writes a new one. `computed` derives a value from the signals it reads. `effect` runs once and tracks its reads so it can run again when they change.

The running machine already exposes reactive state and context. You can observe the selection without copying it into another signal. Put this immediately after creating `picker`, before sending events:

```ts
import { computed, effect } from "@spinjs/spin";

const selectedTime = computed(() => picker.state.context.value[0]);
const stopWatching = effect(() => {
  console.log("Selected:", selectedTime());
});
```

The effect logs the initial selection. Moving the highlight doesn’t change `selectedTime`, so it doesn’t log a new selection. Call `stopWatching()` when you finish observing. Compiled `.spin` templates manage their own bindings and release them when the element is removed.

## When to write your own machine

Start with the browser’s behavior where it fits. Spin’s Dialog uses a native `<dialog>` for modality and Escape. If a catalog component already has the interaction you need, [write a template](/docs/components/spin-tutorial) around its parts. For DOM work on one node, such as observing its size, use an [Action](/docs/components/actions).

Use `createMachine` from `@spinjs/spin/machines` when the rules themselves are new. Define the initial state, the context and the events each state accepts. Test the transitions before adding markup. Then use `defineComponent` from `@spinjs/spin` to expose the parts and values the template needs, the commands the app can call and the changes it can listen for.
