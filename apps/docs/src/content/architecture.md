Suppose a designer changes the primary color in Studio. Your checkout button changes too, even though nobody edited the checkout page. Here’s what connects the two.

## The theme gives a choice a name

In this example, the active brand in `spin.ts` is `acme`. Its theme starts with a set of defaults. The changes you save in Studio live in `spin/acme/tokens.json`. A name like `color.primary` is a **token**. It can have different values in light and dark mode.

The bundler plugin reads the theme and supplies the imports that start with `acme-ui`. You don’t install that name. The browser gets the theme values as CSS custom properties when your app imports `acme-ui/styles.css`.

## A primitive styles a native element

A **primitive** is a function that gives an HTML element its styles. This React button uses your primary color along with matching text, focus and disabled styles:

```tsx
import { button } from "acme-ui/primitives";

<button type="submit" className={button({ tone: "primary" })}>
  Place order
</button>
```

The call returns a class name. It doesn’t replace the button or handle the order. The browser still submits the form. Change the theme’s primary color and every control using it follows. If only buttons should change, [customize the button](/docs/primitives/custom-css) instead.

## Style the space around it

Use `ui()` for decisions that belong to the page, like how far apart Save and Cancel should sit. Use the same theme here, too:

```ts
import { ui } from "@spinjs/runtime";
import { tokens } from "acme-ui/tokens";

const actions = ui({
  display: "flex",
  gap: tokens.spacing[3],
  flexWrap: "wrap",
});
```

Put `actions` on the container. The plugin sees these calls in your source and generates CSS at build time. Because the styles refer to theme values, switching modes in the browser doesn’t need a new build.

## What happens if you make a mistake?

Try `button({ tone: "primray" })`. Your editor can suggest valid options. If the typo makes it into source, the production build reports the invalid tone. A coding agent can use the same feedback to fix the call. For choices that depend on data, [choose between complete calls](/docs/utilities/overview) rather than putting class names together at runtime.

The checks apply to the files you include. They don’t decide whether the button should be primary, where it belongs, or whether the form submits the right order. Keep your interaction tests and review the page in a browser.

## What if the browser doesn’t have the control I need?

A searchable picker needs more than styling. [Copy an interactive component](/docs/components/overview) and you get a `.spin` file containing markup you can edit. The plugin compiles it to a web component. Import `acme-ui/components` once to register it before you render.

The runtime handles interactions like moving focus with the arrow keys. Your app passes options in and listens for changes. The component uses the same theme as the rest of the form, whether you render it with React, Vue, Solid, Svelte or plain JavaScript.
