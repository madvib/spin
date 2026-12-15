# @spinjs/dev

Spin gives you a design system your build can check. Choose your colors, typography and spacing in Studio, then use them through typed functions in your app. A teammate or coding agent gets the same options in the editor and the same feedback from the build.

Install this package as a development dependency. Pair it with [`@spinjs/runtime`](https://www.npmjs.com/package/@spinjs/runtime) for the functions and controls your app uses.

```sh
npm install -D @spinjs/dev
npm install @spinjs/runtime
npx spin init --name acme --prefix acme
```

Run these commands from your app’s root. The initializer asks about your bundler, starting theme and optional tools. If it has already added the plugin, don’t add it again.

## Use your theme

In your app entry, import the stylesheet once:

```ts
import "acme-ui/styles.css";
```

`acme-ui` is an import name Spin creates for the `acme` brand. There’s no third package to install. If you kept the default brand name, use `default-ui` instead.

In React, for example:

```tsx
import { button } from "acme-ui/primitives";

export function Save() {
  return <button type="submit" className={button({ tone: "primary" })}>Save</button>;
}
```

Open Studio from your Vite dev server, or run `npx spin studio`. Change the primary color and preview the button before saving. Studio saves your theme in `spin/acme/tokens.json`, so you can review the changes with the rest of your code.

Run your usual production build. Spin reports mistakes such as an unknown button tone or a style it can’t generate. In an existing app, [limit checks to the folders you’re migrating](https://spinjs.pages.dev/docs/getting-started/paths) with `include` in `spin.ts`.

## Manual setup

If you manage your Vite configuration by hand, add `spin.vite()` to your existing plugins:

```ts
import { spin } from "@spinjs/dev/plugin";

export default {
  plugins: [spin.vite()],
};
```

[Bundler setup](https://spinjs.pages.dev/docs/getting-started/install) covers Rspack, webpack, Rollup, Rolldown, esbuild and Bun. Choose the brand, folders to check and component locations in `spin.ts` rather than repeating them in each tool.

## Useful commands

| I want to… | Run |
| --- | --- |
| Inspect the current theme | `npx spin brand analyze` |
| Edit a button style across the app | `npx spin primitive copy button` |
| Add an interactive select | `npx spin component copy select basic` |
| See what a select accepts and reports | `npx spin component contract select` |
| Give my coding agent project-specific guidance | `npx spin skill install --brand-skill` |
| See all commands | `npx spin --help` |

The [agent guide](https://spinjs.pages.dev/docs/tooling/mcp) explains how to connect `spin mcp`. For editor diagnostics, lint configuration and build errors, see [Build checks](https://spinjs.pages.dev/docs/tooling/lints).

[Quickstart](https://spinjs.pages.dev/docs/getting-started/quickstart) · [CLI and package reference](https://spinjs.pages.dev/docs/tooling/cli) · [Upgrading from 0.3](https://spinjs.pages.dev/docs/getting-started/paths#upgrade-0-3)
