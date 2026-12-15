An action is reusable DOM behavior with an element-scoped lifecycle: pointer handling, focus, scrolling, timers, observers, or outside interaction. Use one when a node needs direct DOM work that does not need a full component.

## Attach a built-in action

Attach an action to the element with `use:name`, or include it in a component part’s attributes:

```html
<div {...s.Content()} use:dismissable={{
  onEscape: () => close(),
  onOutside: () => close(),
}}></div>
```

The name must exist in Spin's action registry. Representative groups:

- **Position and observation:** `anchor`, `observe`, `intersect`, `resize-observer`, `scroll-into-view`
- **Pointer and keyboard:** `drag`, `hover-delay`, `hover-intent`, `long-press`, `drag-scroll`, `dismissable`, `interact-outside`
- **Clocks and scrolling:** `autoplay`, `infinite-scroll`
- **Forms and selection:** `form-control`, `select-options`, `select-focus`, `date-picker-focus`
- **Toasts:** `toast-timer`, `toast-row`, `toast-region`

The registry is exported from `@spinjs/runtime`.

## How an action runs

An action receives the element and a parameter. It may return:

```ts
interface ActionResult<P> {
  update?(param: P): void;
  destroy?(): void;
}
```

Spin calls it on mount, calls `update` when the parameter's reactive reads change, and calls `destroy` when the element goes away. You do not reattach the action on every state change.

## What an action may do

An action may mutate the node it is given: attributes, classes, focus, scroll, and measured runtime geometry. It may listen on the document or use observers, but it must not write visual styles such as color, typography, or spacing. Visual state flows through attributes and utility classes.

Actions do not reach into other components. They report through their parameter callbacks; the machine or application decides what the report means.

Every listener, timer, and observer must be released in `destroy`.

## Write a custom action

Create a `*.action.ts` file in an `actions/` directory near the component. Export a named action, then use its name in the template:

```ts
// spin/components/select/actions/mark-busy.action.ts
import { createAction } from "@spinjs/runtime";

export const markBusy = createAction<{ busy: boolean }>((node, param) => {
  const apply = ({ busy }: { busy: boolean }) =>
    node.setAttribute("aria-busy", String(busy));
  apply(param);
  return { update: apply };
});
```

```html
<button {...s.Trigger()} use:mark-busy={{ busy: isSaving() }}>
  Choose
</button>
```

`createAction` keeps setup reads out of the surrounding reactive effect. Parameters still flow through `update`, so the action follows state without being recreated.
