When you call `button({ tone: "primary" })`, how does the browser know which color to paint?

The call returns class names. Spin’s build plugin reads the call in your source and generates the CSS for those classes. The browser gets the color from a CSS custom property in that stylesheet.

Those three steps let you change the color across an app, change how all primary buttons look, or change just one screen. Each change belongs in a different place.

## Where a design decision belongs

Your [design system](/docs/getting-started/design-systems) defines the choices available to the app. The app’s `spin.ts` selects the design system and the brand to use.

- **Theme:** A [token](/docs/theme/overview) names a value that several controls can share. Change `color.primary` in the theme when everything that uses the primary color should change.
- **Primitive:** A [primitive](/docs/primitives/overview) defines how to style an HTML element. Spin’s button uses `color.primary` for the background and border of its primary variant, and `color.on_primary` for the text. To change the border on all primary buttons without affecting other controls, [customize the button](/docs/primitives/custom-css).
- **Page:** Use [ui()](/docs/utilities/overview) for decisions about this particular layout, such as the gap between two buttons. Choose a different spacing step here to leave other layouts alone.

## What your code does

For a form with Save and Cancel buttons, the page chooses a layout and gives Save the primary tone. Replace `@<your-design-system>` with your design system’s import name.

```ts title="src/toolbar.ts"
import { ui } from "@spinjs/spin";
import { button } from "@<your-design-system>/primitives";
import { tokens } from "@<your-design-system>/tokens";

export const buttonRow = ui({
  display: "flex",
  gap: tokens.spacing[3],
  flexWrap: "wrap",
});

export const saveButton = button({ tone: "primary" });
```

Use `buttonRow` as the class on the container and `saveButton` as the class on the native `<button>`. Both are strings, so they work with `class` in HTML and `className` in React. The button’s `type` and the form’s submit handler still determine what happens when someone clicks Save.

## What the build can see

The [bundler plugin](/docs/getting-started/install) reads the style calls in the files it checks. It can see that the row needs a flex layout with wrapping and a gap, and that the button needs the primary variant. It generates those rules in the stylesheet you import once from `@<your-design-system>/styles.css`.

The plugin doesn’t run your app to discover which styles it needs. If a choice depends on data, write out the alternatives so the build can see both:

```ts
const submitButton = deleting
  ? button({ tone: "danger" })
  : button({ tone: "primary" });
```

The build generates CSS for both tones. Your app chooses which classes to apply when it renders.

That’s also where [build checks](/docs/tooling/lints) help. If you write `tone: "primray"`, the default production build reports the unknown tone. A coding agent can [look up the available tones](/docs/tooling/mcp) in your project before it edits the form. Whether deleting should look different from saving is still a design decision.

## What the browser resolves

Inspect the primary button in your browser’s developer tools. Its background uses `var(--color-primary)`. The theme supplies the value of `--color-primary` for the active mode.

If the theme defines a different primary color for dark mode, switching modes changes the value the browser uses. The button keeps the same classes. Both sets of values are already in the stylesheet, so switching modes doesn’t require a build.

## Where interaction comes from

A native button already handles keyboard activation. Styling it doesn’t require a Spin state machine.

A searchable picker has more to keep track of: what the user typed, which option is highlighted, and which option they chose. When you [copy a component](/docs/components/overview), you own its markup in a `.spin` file. The plugin compiles it to a custom element. Import `@<your-design-system>/components` once to register your elements before rendering them.

The component’s [state machine](/docs/components/machines) handles interactions in the browser. Your app supplies the options and listens for selection changes. You can use the same element and keyboard behavior in React, Vue, Solid, Svelte or plain JavaScript.
