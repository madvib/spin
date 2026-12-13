A spin component's commands are methods on its element. Props and events stay on the element too; the methods are the extra surface for code outside the component that must act imperatively — open a dialog, restore a rejected value, create a toast.

Most screens do not need them. Add a call when application code must drive the component from somewhere else in the page.

## Call a command

Hold the element with your framework's ref, then call the command by name:

```tsx
let el: HTMLElementTagNameMap["acme-select-basic"] | undefined;

<acme-select-basic
  ref={(node) => {
    el = node;
  }}
  prop:items={items}
/>;

el?.setOpen(true);
```

The generated element types already carry the command methods, so the ref callback's element is typed end to end — no casts.

Every declared command is installed this way, view actions included: `focus` is a method because it moves DOM focus, `setOpen` is a method because it sends the same event user input sends. There is one path: the method call enters the machine exactly as a click would, and the resulting events report back through the element like any other change.

## Read state from events

State changes announce themselves as events whose detail carries the new value — `value-change`, `open-change`, and their siblings. Keep the last detail in your own state if your UI derives from it:

```tsx
<acme-select-basic
  on:value-change={(event) => setValue(event.detail.value)}
/>;
```

There is no subscription to spin-owned signals and no snapshot API. If you need the current value somewhere else, the last event detail you recorded is the current value; the component itself remains the only owner of its interaction state.

Keep the element reference only while the element is mounted. The component creates its machine and disposes it with itself; methods on a removed element have no machine to drive.

Native-backed components (popover, tooltip) follow the same rule: their verbs are element methods and their reports are events. One element contract, whichever backing owns the behavior.
