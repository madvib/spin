A spin component's machine commands go through a controller the component hands to you. Props and events stay on the element; the controller is the extra surface for code outside the component that must act imperatively — open a dialog, restore a rejected value, create a toast.

Most screens do not need it. Add a call when application code must drive the component from somewhere else in the page.

## Call a command

A component whose script exports its machine (`export const s = select(...)`) hands that instance's controller to a `receiveControllers` callback prop:

```tsx
let controller: ControllerFor<typeof select> | undefined;

<acme-select-basic
  prop:items={items}
  prop:receiveControllers={(value) => {
    controller = value?.s;
  }}
/>;

controller?.commands.setOpen(true);
```

The callback fires once the component mounts, again with `undefined` when it unmounts or the callback is replaced. Until it fires there is no controller — guard calls the same way you guard a ref. A retained controller throws after its element unmounts, when the callback has already reported `undefined`.

View actions stay element methods: `focus` moves DOM focus without entering the machine, so it is called on the element you hold by ref. Machine commands are never element methods — they send the same events user input sends, through the controller.

## Read state

State changes announce themselves as events whose detail carries the new value — `value-change`, `open-change`, and their siblings. Keep the last detail in your own state if your UI derives from it:

```tsx
<acme-select-basic on:value-change={(event) => setValue(event.detail.value)} />
```

When code outside the component needs the current value rather than the last announcement, read it from the controller: `controller.state.value()` returns a frozen snapshot. Spin reader thunks are plain functions — calling one reads the machine now; it does not subscribe your framework to spin signals.

Native-backed components (popover, tooltip) have no machine to hand off: their verbs stay element methods, and their reports are events. One contract per backing, both declared in the component's types.
