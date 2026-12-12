Use the runtime directly when you are building a custom interactive component, not when you are using one from the catalog.

## React to signal changes

The runtime includes a fine-grained reactive core:

```ts
import { batch, computed, effect, scope, signal, untrack } from "@spinjs/components/runtime";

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

Effects re-run only when a signal they read changes. Compiled `.spin` templates use the same primitives for loops, conditionals, classes, and part bags.

## Model states and transitions

Use `createMachine` and `interpret` when behavior has distinct states with transitions between them:

```ts
import { createMachine, interpret } from "@spinjs/components/fsm";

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

`defineComponent` turns a machine, parts, slots, readers, commands, and events into the definition a `.spin` template or framework controller uses:

```ts
import { defineComponent } from "@spinjs/components/runtime";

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

Parts describe behavior bags and typed visual variants. Slots describe repeated identities such as rows or thumbs. Readers project state, commands send events or perform view-only work, and events turn watched state into `CustomEvent` payloads.

## When the browser runs the behavior

When the browser already handles the state—native `<dialog>`, popover, `<details>`, or tooltip behavior—give the definition an `attach` backing instead of a machine: `attach(el)` wires the native behavior and returns the api the template spreads.

Reusable DOM behavior lives in [Actions](/docs/components/actions). Calling commands and following events is covered in the [Element API](/docs/components/element-api).
