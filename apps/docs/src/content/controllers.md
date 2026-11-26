A controller binding is the host's instrument for a component. It exposes imperative commands and reactive state reads without moving props or events off the element.

Most screens do not need one. Reach for a controller when application code must open a dialog, move focus, call a command, or display component state outside the component itself.

## The core binding

```ts
import { spinController } from "@spinjs/components/controller";
import { select } from "@spinjs/components";

const selection = spinController(element, select);

selection.commands.setOpen(true);
const open = selection.state.open();
```

The binding provides:

- `commands` — imperative calls declared by the component.
- `state` — reactive reads of the component's observable state.
- `ref` — an element setter for framework refs.
- `subscribe(listener)` — reruns a listener on state changes and returns a disposer.

Before the element connects, commands are safe no-ops and unknown state reads return `undefined`. The binding resolves the element lazily, so one controller can survive ref timing and re-renders.

Props and `CustomEvent`s still live on the element. A controller does not replace the component's public prop and event contract.

Every framework adapter returns this same binding directly. Svelte's store emits the binding itself, so `$selection.commands` works without another wrapper.

## Framework adapters

### React

```tsx
import { useRef } from "react";
import { useSpinController } from "@spinjs/components/react";
import { select } from "@spinjs/components";

const element = useRef<HTMLElement>(null);
const selection = useSpinController(element, select);

return (
  <acme-select-basic
    ref={element}
    items={items}
    value="apple"
    onvalue-change={(event) => console.log(event.detail.value)}
  />
);
```

React has no tracking scope, so state reads are live at render time. Subscribe to the element's events to re-render when the component changes.

If object props cannot be declared safely during SSR or hydration, render serializable attributes first and assign object properties after mount.

### Solid

```tsx
import { useSpinController } from "@spinjs/components/solid";
import { select } from "@spinjs/components";

const selection = useSpinController(element, select);
const open = selection.state.open();

<acme-select-basic ref={selection.ref} prop:items={items} />;
```

Solid state reads subscribe directly to the component's signals. Solid 2 uses the same binding; generated project types target `@solidjs/web/jsx-runtime`, and primitive types ship from `@spinjs/dev/elements/solid2`.

### Vue

```ts
import { ref } from "vue";
import { useSpinController } from "@spinjs/components/vue";
import { select } from "@spinjs/components";

const element = ref<HTMLElement | null>(null);
const selection = useSpinController(element, select);
selection.commands.setOpen(true);
```

### Svelte

```svelte
<script lang="ts">
  import { spinController } from "@spinjs/components/svelte";
  import { select } from "@spinjs/components";
  const selection = spinController(select);
</script>

<acme-select-basic use:selection.action items={items} />
<button onclick={() => $selection.commands.setOpen(true)}>Open</button>
```

## Machine components and platform controllers

A machine component and a platform controller expose the same host surface. The controller does not care whether a statechart or the browser owns the state behind it.

Use a machine when JavaScript owns the interaction states. Use a platform controller when the browser already owns them, such as native `<dialog>`, popover, `<details>`, or tooltip behavior.
