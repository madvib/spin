A `.spin` file combines a setup script with the markup for one custom element. Spin compiles it into a custom element your app can render, configure with props and listen to with events.

## Before you start

The example assumes a project with a design system and the Spin build [plugin](/docs/getting-started/install) set up through the [Quickstart](/docs/getting-started/quickstart). Replace `@<your-design-system>` with your design system’s import name.

Create `spin/components/box-office.spin`. The build derives the tag from your project’s element prefix and the file’s path. The examples use the prefix `app`, so this file registers as `<app-box-office>`. Your generated `src/spin-components.d.ts` declares the exact tag for your project. The finished component is running at the top of this page.

## The whole file

Copy this into `spin/components/box-office.spin`:

```html title="spin/components/box-office.spin"
<script lang="ts">
import { cx, ui } from "@spinjs/spin";
import { tabs } from "@spinjs/spin/machines";
import { button } from "@<your-design-system>/primitives";
import { tokens } from "@<your-design-system>/tokens";

const s = tabs({
  items: [
    {
      value: "will-call",
      label: "Will call",
      content: "7 tickets waiting.",
    },
    {
      value: "door",
      label: "Door list",
      content: "12 tickets collected.",
    },
  ],
  defaultValue: "will-call",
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
            transitionDuration: tokens.motion.duration.fast,
            transitionTimingFunction: tokens.motion.easing.standard,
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
    class={cx(
      button({ tone: "secondary" }),
      ui({ marginTop: tokens.spacing[4] }),
    )}
    on:click={() => s.select("door")}
  >
    Show door list
  </button>
</div>
```

The script imports the `tabs` behavior and creates one instance named `s`. The markup reads `s` itself: `s.Root`, `s.List`, `s.Trigger` and `s.Content` are part spreads that apply roles, ARIA attributes, ids, keyboard handling and focus management to the elements they are spread on. The `ui()` calls style those parts, and `selected` / `notSelected` are the trigger’s state variants. The [.spin syntax guide](/docs/components/spin-syntax) lists everything a script and template may contain.

Both `template` elements loop over `s.items`, keyed by `row.value`. `s.Trigger(row, {...})` supplies the button’s tab behavior and state classes; `s.Content(row, {...})` supplies the matching tab panel and hides it when another tab is selected. The last button is an ordinary `button` primitive with an `on:click` listener that calls the `select` command.

## Compile, register, render

Start the dev server or run a build. Spin compiles `box-office.spin` into `<app-box-office>` and refreshes `src/spin-components.d.ts` so your editor and framework types know the tag.

Your app registers components once, before rendering the element. Add the generated components import beside your stylesheet import if it is not there yet:

```ts title="Entry file"
import "@<your-design-system>/styles.css";
import "@<your-design-system>/components";
```

In a plain TypeScript or JavaScript app, create the element and append it to your mount point:

```ts title="Browser entry, after registration"
const heading = document.createElement("h1");
heading.textContent = "Box office board";

document
  .querySelector("#app")!
  .append(heading, document.createElement("app-box-office"));
```

In React, render the same tag in JSX:

```tsx title="src/App.tsx"
export default function App() {
  return (
    <main>
      <h1>Box office board</h1>
      <app-box-office />
    </main>
  );
}
```

Keep the registration import in your app entry, or in a root module imported before this component renders. Render after registration so object props arrive as properties instead of strings. Solid, Vue and Svelte use the same tag with their own property and event binding syntax; see [Components](/docs/components/overview) for examples.

## Click it and watch the state move

The preview at the top starts with **Will call** selected and shows "7 tickets waiting." Select **Show door list**: the `on:click` handler calls the tabs command `select("door")`. **Door list** becomes selected and its panel reads "12 tickets collected." Select **Will call** to switch back.

The tab buttons receive pointer and keyboard handling from `s.Trigger`, so selection works without writing extra event handlers. The extra button shows how your own script can change the same state through a command.

## Why the expressions update

An expression in braces re-evaluates when the state it reads changes. `{row.label}` renders each row’s label inside the loop; `{row.content}` renders its panel content; `{...s.Trigger(row, {...})}` re-applies the selected and unselected classes when `s` changes which row is active. A plain string without braces renders literally. Keep state-dependent text, attributes and classes in braces or part spreads.

## Where the styling goes

Try changing `tokens.spacing[4]` in the trigger’s `base` to `tokens.spacing[2]`. Both tabs get narrower because `base` applies in every state. Change the background in `selected` instead and only the active tab changes. Keep `s.Trigger()` on the button so roles, ids and keyboard behavior remain intact.

Change the colors or type through the [theme](/docs/theme/overview) instead of editing each value. For the styling model, see [Styling with ui()](/docs/utilities/overview); for the language reference, [.spin syntax](/docs/components/spin-syntax).

Next steps: browse the [component catalog](/components) for a behavior to copy, read [Components](/docs/components/overview) for props and events, and [Actions](/docs/components/actions) when one node needs direct DOM work.
