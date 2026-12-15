Start with the first file and location in the error. If the problem is in a copied component, edit its `.spin` file. If it’s a missing token or an unsupported button tone, check the active brand in `spin.ts` before adding a new style. The same name may not exist in every project.

## Fix a style that won’t build

Suppose a button reads `button({ tone: "primray" })`. The build can’t generate that style. Check the suggested values in your editor or the [button examples](/components/button). Here’s the corrected React version for the `acme` brand:

```tsx
import { button } from "acme-ui/primitives";

<button type="submit" className={button({ tone: "primary" })}>Save</button>
```

A different error often comes up when migrating: a class like `p-4` doesn’t generate padding. Use a property with a value from the theme instead:

```tsx
import { ui } from "@spinjs/runtime";
import { tokens } from "acme-ui/tokens";

<section className={ui({ padding: tokens.spacing[4] })}>Order summary</section>
```

Run your production build again. For the quickstart, that’s `npm run build`. During development, the server can report a problem and keep the page open so you can fix it. Don’t use the fact that the page loaded as your release check.

## Which check do I need?

| When | What to use | What you learn |
| --- | --- | --- |
| While typing | TypeScript and `spin lsp` | Which options are available and where a style needs attention. |
| Before review | Your configured linter | Where unknown classes, icon choices or handwritten values conflict with project rules. |
| After a theme change | `npx spin brand analyze` | Which values need attention, including contrast and scale issues. |
| Before shipping | Production build | Whether Spin can generate styles for the calls and class names it finds in the files it checks. |

Spin can’t check an arbitrary class name assembled in the browser. For state-dependent styles, choose between complete calls. During a [gradual migration](/docs/getting-started/paths), set `include` in `spin.ts` to limit which files Spin checks. Changing a lint severity doesn’t change the build. The plugin option `strictClasses` controls whether unknown class names block production builds; it defaults to `true`.

## Set up oxlint

If you chose oxlint during initialization, check `.oxlintrc.json` first. Spin preserves existing rule settings and adds missing ones. If the file includes comments or isn’t strict JSON, merge the plugin and rules yourself. This example treats unknown classes as errors and reports hardcoded theme values as warnings:

```json
{
  "jsPlugins": ["@spinjs/dev/diagnostics"],
  "rules": {
    "spin/closed-vocabulary": "error",
    "spin/no-handwritten-tokens": "warn"
  }
}
```

```bash
npx oxlint src/
npx oxlint --fix src/
```

`--fix` applies the fixes the rule can make automatically. Review the changes and choose the appropriate token yourself when more than one could work.

## Set up ESLint

If you already have an ESLint configuration, add the recommended rules to it. Both rules default to errors. This example changes one to a warning:

```js
import spin from "@spinjs/dev/eslint";

export default [
  ...spin.configs.recommended,
  { rules: { "spin/no-handwritten-tokens": "warn" } },
];
```

Keep your existing parsers for JSX, Vue, Svelte or HTML. The preset registers rules, not parsers. For `.spin` templates use the build, Studio, your language server or [agent tools](/docs/tooling/mcp).

## Read a rule name

- `spin/closed-vocabulary` reports unknown classes and icons outside your project’s allowed collections. An icon can be available to the build and still be outside your project’s chosen collections.
- `spin/no-handwritten-tokens` reports visual choices written as inline styles or raw CSS. Use the theme for color, spacing and type. Measurements calculated during positioning are different from a design choice.

Studio, the language server and the agent tools can also report issues with theme files and project configuration. Those messages don’t correspond to additional ESLint rules.

## Connect an editor

Configure your editor’s language-server client to start `npx spin lsp` over standard input and output from your app’s root. Use `--root <dir>` if it starts elsewhere. The server can read unsaved changes, so you can get feedback before starting a build.
