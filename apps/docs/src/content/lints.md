Your linter can warn about an inline style on a button that looks fine in development. By default, **that same inline style stops the production build**.

The [build plugin](/docs/getting-started/install) checks your source independently when it generates the stylesheet. Changing a rule from `error` to `warn` affects the linter’s exit status, not what the plugin accepts. Run both your linter and your production build in CI.

## Diagnose a failed build

Start with the file named in the diagnostic. The fix depends on what Spin found:

- **Inline style.** A color copied from today’s palette won’t follow a change of brand or mode. For a button, choose a [tone the primitive provides](/docs/primitives/overview) rather than setting the background yourself.
- **Unknown variant value.** For `button({ tone: "primray" })`, check the tones on your project’s button primitive. If you meant `primary`, correct the call. Changing the brand’s primary color won’t add a tone to the primitive.
- **Dynamic style value.** With `ui({ gap: settings.gap })`, Spin can’t know which gaps the app will request at runtime. Choose between [complete style calls](/docs/utilities/overview) so the build can generate CSS for every choice.
- **Unknown class.** A literal such as `p-4` asks for a class Spin doesn’t generate. If it belongs to an existing stylesheet, decide whether that file is ready to migrate. Otherwise, express the padding with a spacing token.

By default, the plugin warns about these problems during development and fails a production build. Set `strictClasses: true` on the plugin if you want them to stop development builds too.

## Keep existing CSS during a migration

The plugin also rejects direct imports of raw CSS files within Spin’s scope, even in development. If part of your app still relies on another styling system, use `include` in `spin.ts` to [limit the scope](/docs/getting-started/paths) to the files you’re migrating.

> **Caution:** Setting `strictClasses: false` on the plugin does more than allow class names from another library. It also suppresses style call diagnostics and permits direct CSS imports. It won’t generate the missing styles.

## Choose what to enforce in review

Spin provides rules for both oxlint and ESLint. Use the linter your project already runs. If you configured one during setup, check its existing rules before adding another configuration.

- `spin/closed-vocabulary` flags unknown classes and icons outside your project’s allowed collections. An icon can be available to the build without being one your team has chosen to use.
- `spin/no-handwritten-tokens` flags design values written directly in inline styles or CSS. Choose a token by its role, not just because its current value matches.
- `spin/max-file-lines` flags files over a configurable limit, 300 lines by default. The recommended ESLint preset enables it as a warning. Spin’s generated oxlint configuration leaves it off.

### oxlint

Merge these entries into your configuration. This example lets you review hardcoded values as warnings while keeping unknown classes as errors.

```json title=".oxlintrc.json"
{
  "jsPlugins": ["@spinjs/dev/diagnostics"],
  "rules": {
    "spin/closed-vocabulary": "error",
    "spin/no-handwritten-tokens": "warn"
  }
}
```

Run `npx oxlint src/` to review findings. Use `npx oxlint --fix src/` to apply available fixes, then review the diff.

### ESLint

The recommended preset treats both style rules as errors. Add it to your flat configuration, then put any overrides after it. This example makes the same severity change as the oxlint example.

```js title="eslint.config.mjs"
import spin from "@spinjs/dev/eslint";

export default [
  ...spin.configs.recommended,
  { rules: { "spin/no-handwritten-tokens": "warn" } },
];
```

Keep your existing parsers for JSX, Vue, Svelte or HTML. The preset registers rules, not parsers. For `.spin` templates, use the build plugin or Spin’s language server.

## Get feedback while editing

Configure your editor’s language server client to run `npx spin lsp` over standard input and output from the app root. It can check unsaved edits. If the client starts elsewhere, pass `--root <dir>`.

A [coding agent](/docs/tooling/mcp) can use `findings` to list problems and apply an available fix directly to a source file. When a choice depends on intent, give the agent a way to verify it. For the button above, ask it to switch brands and check that the background follows the new palette and the label stays legible.

If the problem affects every use of a token, check the brand itself. Run `npx spin brand analyze` to inspect all brands in the project, or pass a brand name to inspect just one.
