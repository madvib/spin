Imagine you ask a coding agent to add a way to invite a teammate. The form works. But the button is a slightly different blue from the one on your sign-in page, and the error message disappears in dark mode. Now every review starts with the same questions: did we already have a style for that? Where else do we need to fix it?

With Spin, you choose what a primary button looks like once. Anyone building a screen, including your agent, can use that choice by name. Here’s the React version for a project called `acme`:

```tsx
import { button } from "acme-ui/primitives";

<button type="submit" className={button({ tone: "primary" })}>
  Send invitation
</button>
```

That’s a regular HTML button. The browser handles submission. Your theme supplies the colors, shape, type and focus ring. Change the theme in [Studio](/studio) and you can see the change on every primary button without editing each screen.

## What does Spin check?

Your editor can suggest the button’s options. If someone asks for a tone your project doesn’t have, the production build reports the mistake. Spin’s lint rules can also flag a hardcoded color in an inline style. A coding agent can [look up the real options](/docs/tooling/mcp) and run the same build you do.

The build can’t tell you whether “Send invitation” is the right action, or whether the form is easy to use on a phone. You still review the experience. You can spend less of that review comparing shades of blue.

## Is it a fit for my project?

Spin works with React, Vue, Solid, Svelte and plain JavaScript. Keep your framework and your existing application logic. Start with one screen if you like. The tradeoff is that in files you ask Spin to check, you use the project’s style functions instead of writing arbitrary CSS or assembling class names at runtime.

| I want to… | Start here |
| --- | --- |
| See it work without installing anything | [Try the playground](/playground) or [change a theme in Studio](/studio) |
| Make my first screen | [Build a form and pick a delivery item](/docs/getting-started/quickstart) |
| Try Spin alongside my existing CSS | [Adopt it on one route](/docs/getting-started/paths) |
| Style an input or arrange a page | [Native controls](/docs/primitives/overview) and [layout](/docs/utilities/layout) |
| Add a menu, picker or dialog | [Browse interactive components](/components) |
| Understand a build error | [Find the cause and fix it](/docs/tooling/lints) |
