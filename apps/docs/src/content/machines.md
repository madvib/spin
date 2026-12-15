Use the runtime directly when you are building a custom interactive component, not when you are using one from the catalog.

## React to signal changes

The runtime includes a fine-grained reactive core:

```ts
import { batch, computed, effect, scope, signal, untrack } from "@spinjs/runtime/runtime";

const count = signal(0);
const doubled = computed(() => count() * 2);
effect(() => console.log("count:", count(), "doubled:", doubled()));
count(1);

batch(() => {
  count(2);
  count(3);
});

const raw = untrack(() => count());
const owner = scope();
```

Effects re-run only when a signal they read changes. Compiled `.spin` templates use the same primitives for loops, conditional content, styles and component attributes.

## Model states and transitions

Use `createMachine` and `interpret` when behavior has distinct states with transitions between them:

```ts
import { createMachine, interpret } from "@spinjs/runtime/fsm";

interface ToggleContext { presses: number }
type ToggleEvent = { type: "PRESS" } | { type: "RESET" };

const toggle = createMachine<ToggleContext, ToggleEvent, "off" | "on">({
  initial: "off",
  context: { presses: 0 },
  states: {
    off: {
      on: {
        PRESS: { target: "on", assign: (context) => ({ presses: context.presses + 1 }) },
      },
    },
    on: {
      on: {
        PRESS: [
          { cond: (context) => context.presses >= 10, target: "off" },
          { assign: (context) => ({ presses: context.presses + 1 }) },
        ],
        RESET: { target: "off", assign: () => ({ presses: 0 }) },
      },
    },
  },
});

const actor = interpret(toggle);
actor.send({ type: "PRESS" });
actor.state.value;
actor.state.context;
```

## Turn a machine into a component

Use `defineComponent` to decide what a template can read and what an app can call. For example, expose a press count, a reset command and an event for each change:

```ts
import { defineComponent } from "@spinjs/runtime/runtime";

export const toggle = defineComponent({
  name: "toggle",
  machine: (args) => toggleMachine(args),
  start: "off",
  parts: {
    root: {},
    trigger: {
      variants: (scope) => ({
        on: scope.state === "on",
        off: scope.state !== "on",
      }),
    },
  },
  readers: {
    on: { read: (_context, state) => state === "on" },
    presses: { read: (context) => context.presses },
  },
  commands: {
    press: { event: () => ({ type: "PRESS" }) },
    reset: { event: () => ({ type: "RESET" }) },
  },
  events: {
    "press-change": {
      prop: "onPressChange",
      watch: (context) => [context.presses],
      detail: (watched) => ({ presses: watched[0] }),
    },
  },
});
```

A part such as the trigger supplies attributes and styles for one element. A slot can repeat for each row or slider thumb. In this example, the template can read `presses`, and the app can call `reset()` or listen for `press-change` on the element.

## When the browser runs the behavior

For native controls such as `<dialog>` or `<details>`, you can use `attach(el)` instead of a state machine. Connect the browser’s events to your component and return the methods and attributes the template uses.

Reusable DOM behavior lives in [Actions](/docs/components/actions). Calling commands and following events is covered in the [Element API](/docs/components/element-api).
