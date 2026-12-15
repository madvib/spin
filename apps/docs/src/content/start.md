Spin turns your design system into working UI. Your colors, type, spacing, and components live in one place — your theme — and everything built from it, by you or by a coding agent, spends the same choices. That is the whole idea: change the theme once, and every screen follows. No design-to-code handoff in between.

Imagine you ask a coding agent to add a way to invite a teammate. Without Spin, the form works, but the button is a slightly different blue from the one on your sign-in page, and the error message disappears in dark mode. With Spin, the agent reaches for the same named button your sign-in page uses, because both come from your theme. Here’s that button, for a project called `acme`:

```tsx
import { button } from "acme-ui/primitives";

<button type="submit" className={button({ tone: "primary" })}>
  Send invitation
</button>
```

That’s a regular HTML button. The browser handles submission. And `button({ tone: "primary" })` is, at bottom, a CSS variable: your theme’s primary button color, shape, type, and focus ring, resolved by name. Change the theme in [Studio](/studio) and you can see the change on every primary button without editing a single screen.

## What does Spin check?

Your editor can suggest the button’s options. If someone asks for a tone your project doesn’t have, the production build reports the mistake. Spin’s lint rules can also flag a hardcoded color in an inline style. A coding agent can [look up the real options](/docs/tooling/mcp) and run the same build you do.

The build can’t tell you whether “Send invitation” is the right action, or whether the form is easy to use on a phone. You still review the experience. You can spend less of that review comparing shades of blue.

## Is it a fit for my project?

Spin works with any web framework. React, Vue, Solid, and Svelte have tested integrations; anything else that renders HTML and custom elements — Lit, Marko, Riot, plain JavaScript — works the same way, because Spin styles ordinary elements and registers interactive components as web components. Keep your framework and your existing application logic. Start with one screen if you like. The tradeoff is that in files you ask Spin to check, you use the project’s style functions instead of writing arbitrary CSS or assembling class names at runtime.

| I want to… | Start here |
| --- | --- |
| See it work without installing anything | [Try the playground](/playground) or [change a theme in Studio](/studio) |
| Make my first screen | [Wire Spin into your project, then style one screen](/docs/getting-started/quickstart) |
| Try Spin alongside my existing CSS | [Adopt it on one route](/docs/getting-started/paths) |
| Style an input or arrange a page | [Native controls](/docs/primitives/overview) and [layout](/docs/utilities/layout) |
| Add a menu, picker or dialog | [Browse interactive components](/components) |
| Understand a build error | [Find the cause and fix it](/docs/tooling/lints) |
