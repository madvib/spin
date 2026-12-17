An **action** is reusable DOM behavior with an element-scoped lifecycle: pointer handling, focus, scrolling, timers, observers or outside interaction. It attaches to one element inside a `.spin` template, receives that element and a parameter, and releases what it creates when the element unmounts. Visual styling stays with classes and theme tokens.

`use:` is `.spin` template syntax. Machines attach shipped actions to their parts through part spreads; you can attach shipped or local actions directly to elements in your own `.spin` files.

## Attach a shipped action

Inside a `.spin` template, add `use:name` with the action’s parameter. For a select instance named `s`, a separate panel can close on Escape or an outside pointer:

```html title="Inside a .spin template"
<div show={s.open} use:dismissable={{
  onEscape: () => s.setOpen(false),
  onOutside: () => s.setOpen(false),
}}>
  Panel content
</div>
```

The select’s own `Content` part already supplies dismissal; do not attach `use:dismissable` to it a second time. Check the part spread before adding an action that duplicates built-in behavior.

The shipped table is exported as `ACTIONS` from `@spinjs/spin`. Its keys are the built-in `use:` names:

- **Position and observation:** `anchor`, `observe`, `intersect`, `resize-observer`, `scroll-into-view`
- **Pointer and keyboard:** `drag`, `hover-delay`, `hover-intent`, `long-press`, `drag-scroll`, `dismissable`, `interact-outside`
- **Clocks and scrolling:** `autoplay`, `infinite-scroll`
- **Forms and selection:** `form-control`, `select-options`, `select-focus`, `date-picker-focus`
- **Toasts:** `toast-timer`, `toast-row`, `toast-region`

## How an action runs

An action is a function that receives its element and parameter and may return update and cleanup hooks:

```text title="Action lifecycle"
mount         action(node, param)
param changes update(nextParam)
unmount       destroy()
```

The parameter expression is read reactively. Spin runs the action on mount, calls `update` when a value the expression reads changes, and calls `destroy` when the element unmounts. Listeners, timers and observers survive parameter changes without being recreated; release all of them in `destroy`.

## What an action may do

An action may mutate the element it is given: attributes, ARIA and data state, focus, scroll, and measured runtime geometry. It may listen on the document or use observers. It must not write visual styles such as color, typography or spacing; visual state flows through attributes and compiled classes that spend theme tokens.

Actions do not reach into other components. They report through callbacks in their parameter, and the machine or application decides what the report means.

Every listener, timer and observer must be released in `destroy`.

## Write a custom action

Create a `*.action.ts` file in the nearest `actions/` directory. For a component at `spin/components/box-office-status.spin`, put the file in `spin/components/actions/`. Spin searches upward from the component’s directory for the nearest `actions/` directory containing `.action.ts` files. Every `export const` in those files is available in the template under its camelCase name and its kebab-case alias. Local actions extend the shipped table and override a shipped action of the same name for components that resolve to that directory.

```ts title="spin/components/actions/mark-busy.action.ts"
import { createAction } from "@spinjs/spin";

export const markBusy = createAction<{ busy: boolean }>((node, param) => {
  const apply = ({ busy }: { busy: boolean }): void => {
    node.setAttribute("aria-busy", String(busy));
  };
  apply(param);
  return { update: apply };
});
```

Use the action in a `.spin` template. `props()` declares an element property the host can write; when it changes, the action’s `update` runs without redoing setup:

```html title="spin/components/box-office-status.spin"
<script lang="ts">
const view = props({ busy: false });
</script>

<button use:mark-busy={{ busy: view.busy }}>Choose</button>
```

`createAction` wraps the initial call in `untrack`, so reactive reads made during setup do not subscribe the surrounding template effect; the parameter still flows through `update` when the host or machine changes it. Keep the same parameter shape when overriding a shipped action with a local definition.

## An action is not a component

If behavior coordinates several elements, owns meaningful interaction states, or exposes props and events, it is a component. If it performs one DOM job on one node and reports outward through callbacks, it is an action.

For component-level interaction, see [Components](/docs/components/overview). For the host-side command API, see [Element API](/docs/components/element-api). For the template syntax around `use:`, see [.spin syntax](/docs/components/spin-syntax).
