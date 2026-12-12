A controller lets code outside the component call its commands and read its state. Props and events stay on the element; the controller is the extra handle for imperative use.

Most screens do not need one. Add a controller when application code must open a dialog, restore a rejected value, create a toast, or read component state somewhere else in the page.

## Get a controller

Each framework has a small consumer hook. It wires the element's handoff internally — you pass only the definition, and identity comes from the ref you attach to the element you rendered:

```tsx
import { useSpinController } from "@spinjs/components/solid";
import { select } from "@spinjs/components";

const selection = useSpinController(select);

<acme-select-basic ref={selection.ref} prop:items={items} />;
selection.commands.setOpen(true);
const open = selection.controller()?.open;
```

The same hook shape exists for React (`selection.state`, `selection.commands`), Vue (`selection.state`, `selection.commands`), and Svelte (`spinController` action + store). The adapters never create or own the machine; the component does, and disposes it with itself.

Without a framework, assign the handoff property yourself after the element mounts:

```ts
import type { ControllerFor } from "@spinjs/components/controller";
import { select } from "@spinjs/components";

let selection: ControllerFor<typeof select> | undefined;

element.receiveControllers = (value) => {
  selection = value?.s;
};

selection?.commands.setOpen(true);
const open = selection?.state.open();
```

The map is keyed by the exported binding's name in the component script. Keys exist only for bindings the script exports; a component that exports nothing has no controller to hand out.

Solid state reads subscribe directly to the component's signals. Solid 2 uses the same binding; generated project types target `@solidjs/web/jsx-runtime`, and primitive types ship from `@spinjs/dev/elements/solid2`.
The controller provides:

- `commands` — the component's declared machine commands (`setOpen`, `setValue`, `clearValue`, …). Calls go through the same event path as user input.
- `state` — reads of the machine's declared state (`open`, `value`, `focused`, …) plus the machine mode as `state.state`.

Reads return snapshots: plain data is copied and frozen before it reaches you, so mutating what you read can never change the component. A read is not a subscription. In Solid, reading state inside an effect tracks the machine's signals directly. In React, Vue, and Svelte, the adapter republishes a fresh snapshot when machine state moves — re-render from that, not from ad-hoc reads.

When the element unmounts, the handle is released: the adapter's controller becomes `undefined`, and calling a retained handle's commands or reads throws. Keep the handle only while the element that handed it out is mounted.

View actions stay on the element. A `focus` command, for example, is installed as an element method because it moves DOM focus rather than machine state.

Only machine components hand out controllers. Native-backed components (popover, tooltip) have no machine; their verbs are element methods and their reports are events.
