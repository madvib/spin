An agent can follow the documentation for every library in your stack and still build a screen that looks like it belongs to a different product.

The examples in a component library show what you installed. They can’t tell the agent what your team has changed since. You can explain those decisions in a skill, publish a component catalog, and write lint rules for mistakes you’ve seen twice. Now you have three more places to keep up to date.

Spin’s [MCP server](/docs/tooling/mcp) lets agents ask your project which styles and components are available. Your editor reads the same definitions to suggest completions. Your build uses them to check the agent’s code and generate the CSS your browser applies.

## What a skill can leave out

A skill can explain **when** your team uses its primary color. It shouldn’t have to say **what** that color is.

Try it here. Open **Appearance settings**, the button with three colored dots. On a phone, open the navigation menu first. Choose **Material** under **Design language**, then **Eucalyptus** under **Palette**.

Watch the background of the **Material** button as you switch palettes. It takes on the same color as the selected palette. Both buttons use `color.primary`, a [design token](/docs/theme/overview) that names the decision they share.

Suppose you’re reviewing a similar picker in your own app. You can [annotate the selected button](/docs/tooling/mcp#give-feedback-on-the-running-app): “In dark mode it’s hard to tell which palette I’ve picked.”

Your agent gets the note, the route and a selector for the button. It can look up the primary color in both modes. If only this picker is hard to read, the agent could add a check mark here. If the color is too faint across the app, it can propose a new value in Studio for you to preview.

Spin’s [checks](/docs/tooling/lints) can flag a hardcoded color or a missing token. You decide whether the selection stands out enough.

## What you own when you copy a component

If you’ve used [shadcn/ui](https://ui.shadcn.com/docs), the starting point is familiar. You [copy a component](/docs/components/overview) into your project and edit the source.

Say you ask an agent to turn a [select](/components/select) into a palette picker. It can add color swatches to the markup in your `.spin` file. Spin compiles that file into a web component, so a React app and a Vue app can share the picker itself, right down to how it responds to the keyboard.

The [state machine](/docs/components/machines) behind the select keeps the highlighted option separate from the selected one. That gives the agent a concrete test for the redesign: move the highlight to another swatch and press Escape. The original choice should stay selected. Repeat with Enter and the new choice should take its place.

[Set up Spin](/docs/getting-started/quickstart) or [try it on one route in an existing app](/docs/getting-started/paths).
