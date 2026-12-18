# Spin

**A design system your build can check.**

Ask a coding agent to add a checkout page. It can make a convincing button in a few lines. The harder part is getting *your* button: the right type, spacing, focus ring and dark mode, even if the agent has never seen the rest of the app.

Spin turns the choices you make in a visual editor or in code into functions you and your agent can use. Your editor offers the options. Your build catches mistakes like a made-up button variant. Your linter can also flag hardcoded colors. You still decide whether the checkout makes sense.

[Build your first form](https://spinjs.pages.dev/docs/getting-started/quickstart) · [Browse components](https://spinjs.pages.dev/components) · [Work with me](https://micahcotton.com)

## Try it in a Vite app

From the directory with your `package.json`:

```sh
npm install -D @spinjs/dev
npm install @spinjs/spin
npx spin init --name your-brand --prefix your-brand --bundler vite --linter none --yes
```

This example uses `your-brand` for the brand name. Spin adds its plugin and creates `spin.ts` and a `spin/your-brand/` folder. Import the stylesheet once in your app entry:

```ts
import "your-brand-ui/styles.css";
```

`your-brand-ui` comes from your project, not npm. Use the brand name you chose followed by `-ui`.

Here’s a React example. The button is still a native submit button. `button()` supplies its appearance, and `ui()` arranges the form.

```tsx
import { ui } from "@spinjs/spin";
import { button, field } from "your-brand-ui/primitives";
import { tokens } from "your-brand-ui/tokens";

export default function Invite() {
  return (
    <form className={ui({ display: "grid", gap: tokens.spacing[3] })}>
      <label htmlFor="email">Teammate’s email</label>
      <input id="email" name="email" type="email" required className={field()} />
      <button type="submit" className={button({ tone: "primary" })}>
        Send invitation
      </button>
    </form>
  );
}
```

Run `npm run dev`. Open Studio from the page and change the primary color. The button follows without an edit to the form. Now try changing `primary` to `primray` in the code and run `npm run build`. Fix the typo and build again.

## Where Spin fits

- **Already have an app?** [Start with one route](https://spinjs.pages.dev/docs/getting-started/paths). Keep your framework, existing controls and other stylesheets while you migrate.
- **Need more than a native control?** [Copy a select or combobox](https://spinjs.pages.dev/docs/components/overview). Edit its markup in your project. Spin supplies keyboard and focus behavior and compiles the result to a web component for React, Solid, Vue, Svelte or plain JavaScript.
- **Working with a coding agent?** Run `npx spin skill install --brand-skill`. The [optional MCP server](https://spinjs.pages.dev/docs/tooling/mcp) lets the agent look up your actual theme, find components and act on diagnostics. You don’t need an agent to use Spin.
- **Using another bundler?** See [Bundler setup](https://spinjs.pages.dev/docs/getting-started/install) for webpack, Rspack, Rollup, Rolldown, esbuild and Bun.

Spin works best when you want to reuse design decisions. If you want to write arbitrary CSS inside each component, its build checks will get in the way. The checks cover the source Spin can read, not the usability of a finished screen. Try the result with real content, a keyboard and a narrow window.

## Packages

- [`@spinjs/dev`](packages/dev) runs during development and builds. It includes the bundler plugin, Studio, CLI, lints, language server and agent tools.
- [`@spinjs/spin`](packages/runtime) provides the styling functions and the behavior behind interactive components.

## Working on Spin itself

With [Bun](https://bun.sh) installed, run `bun install`, then `bun run dev:docs` for the docs or `bun run dev` for Studio. `bun run check` checks types and lint rules; `bun run test` runs the workspace tests.

To run the docs playground against a local build instead of the published packages: run `bun run build:dist`, then `bun run scripts/local-registry.ts` (packs `@spinjs/spin` and `@spinjs/dev` and serves them on http://localhost:4873), and start docs with `VITE_SPIN_SCOPED_REGISTRY=http://localhost:4873 bun run dev:docs`.

[MIT license](LICENSE)
