A `.spin` file combines a setup script with the markup for a custom element. The script creates the component's behavior; the markup puts that behavior on elements.

## Make the file

This guide continues the [Quickstart](/docs/getting-started/quickstart) project, which uses the `acme` prefix. Create the `spin/components` directory if it is not there yet, and save this component at `spin/components/desk.spin`. The file path decides the tag: `spin/components/desk.spin` with the `acme` prefix renders as `<acme-desk>`.

## The whole file

Copy this into `spin/components/desk.spin`:

```html
<script lang="ts">
import { ui } from "@spinjs/runtime";
import { tabs } from "@spinjs/runtime/tabs";
import { tokens } from "acme-ui/tokens";

const s = tabs({
  items: [
    {
      value: "desk",
      label: "Front desk",
      content: "3 parties waiting.",
    },
    {
      value: "kitchen",
      label: "Kitchen",
      content: "Order #4821 is on the pass.",
    },
  ],
  defaultValue: "desk",
});
</script>

<div
  {...s.Root({
    base: ui({
      marginInline: "auto",
      display: "flex",
      width: "full",
      maxWidth: tokens.breakpoint.md,
      flexDirection: "column",
      alignItems: "center",
    }),
  })}
>
  <div
    {...s.List({
      base: ui({
        marginBottom: tokens.spacing[4],
        display: "flex",
        gap: tokens.spacing[1],
        borderRadius: tokens.radius.lg,
        backgroundColor: tokens.color.surface_raised,
        padding: tokens.spacing[1],
      }),
    })}
  >
    <template for={s.items} as={row} key={row.value}>
      <button
        {...s.Trigger(row, {
          base: ui({
            borderRadius: tokens.radius.md,
            paddingInline: tokens.spacing[4],
            paddingBlock: tokens.spacing[2],
            textStyle: "label",
            transitionProperty: "colors",
          }),
          selected: ui({
            backgroundColor: tokens.color.surface,
            boxShadow: tokens.shadow.sm,
          }),
          notSelected: ui({ color: tokens.color.text_muted }),
        })}
      >{row.label}</button>
    </template>
  </div>
  <template for={s.items} as={row} key={row.value}>
    <p
      {...s.Content(row, {
        base: ui({ textAlign: "center", color: tokens.color.text_muted }),
      })}
    >
      {row.content}
    </p>
  </template>
  <button
    class={ui({
      marginTop: tokens.spacing[4],
      borderRadius: tokens.radius.md,
      paddingInline: tokens.spacing[4],
      paddingBlock: tokens.spacing[2],
      textStyle: "label",
    })}
    on:click={() => s.select("kitchen")}
  >
    Show kitchen
  </button>
</div>
```

The script imports the `tabs` behavior and creates one instance named `s` with two items. The markup below it reads `s`: each part spread (`Root`, `List`, `Trigger`, `Content`) puts roles, ARIA attributes, ids, keyboard handling, and focus management on that element. See the [.spin syntax guide](/docs/components/spin-syntax) for exactly what a script and template may contain.

## Compile, register, render

Restart the dev server or run a build. Spin updates `src/spin-components.d.ts` so your editor knows the new tag. If you’ve already added the fruit picker, you have the imports you need. Otherwise, add this next to the stylesheet import, before you render:

```ts
import "acme-ui/components";
```

In the plain TypeScript project, keep the stylesheet and component imports in `src/main.ts` and replace the rest with:

```ts
const heading = document.createElement("h1");
heading.textContent = "Cafe board";

document
  .querySelector("#app")!
  .append(heading, document.createElement("acme-desk"));
```

In the React project, keep the imports in `src/main.tsx` and replace `src/App.tsx` with:

```tsx
import { ui } from "@spinjs/runtime";
import { tokens } from "acme-ui/tokens";

export default function App() {
  return (
    <main className={ui({
      marginInline: "auto",
      display: "flex",
      maxWidth: tokens.breakpoint.md,
      flexDirection: "column",
      padding: tokens.spacing[8],
    })}>
      <h1>Cafe board</h1>
      <acme-desk />
    </main>
  );
}
```

Render after the registration import, so object props arrive as properties instead of strings.

## Click it and watch the state move

Load the page. The Front desk tab is selected and shows "3 parties waiting." Click the "Show kitchen" button: the `on:click` handler calls the `select` command with `"kitchen"`.

After the click, the Kitchen tab shows selected and its paragraph reads "Order #4821 is on the pass." Click the "Front desk" tab to switch back. The tab buttons handle pointer and keyboard selection themselves through the `Trigger` spread; the extra button shows how to change the same state from your own handler.

## Why the expressions update

An expression in braces re-evaluates when the state it reads changes. `{row.label}` shows the current row's label on each pass through the `for` template; `{...s.Trigger(row, {...})}` re-applies the `selected` and `notSelected` classes when the selected value changes. A plain string without braces renders once. Put anything that must track state — labels, counts, selected styles — inside braces or inside a part spread.

## Where the styling goes

Try changing `tokens.spacing[4]` in the trigger to `tokens.spacing[2]`. Both tabs get narrower because `base` applies all the time. Change the background in `selected` instead and only the active tab changes. Keep `s.Trigger()` on the button so keyboard navigation and accessibility attributes still work.

Next steps: browse the [component catalog](/components) for a behavior to copy, read [Interactive components](/docs/components/overview) for props and events, and [Actions](/docs/components/actions) when one node needs direct DOM work.
