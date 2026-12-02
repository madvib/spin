If you mistype a class, Spin's production build reports it instead of shipping CSS that does nothing. Here's how to read and fix one of those errors.

## Fix an invalid class

For example, add the misspelled class `p-99999` to an element in `src/App.tsx`:

```tsx
<div className="p-99999">Hello</div>
```

Then run the production build:

```bash
npm run build
```

The error includes the file and the class, for example:

```text
[spin] `p-99999` in src/App.tsx generates no CSS — …
```

Fix the class (here, `p-99999` → `p-4`) and rebuild. A passing build means every class the extractor can see resolves through the active theme, shortcuts, or primitives; classes the scanner cannot see — computed names built at runtime — stay outside this check, so keep reusable bundles in `spin/shortcuts.json` where the build can validate them.

The linter catches the same mistake earlier, in the editor or CI, without a build round-trip:

```bash
npx oxlint src/
npx oxlint --fix src/
```

`oxlint --fix` applies the safe rewrites for findings that carry them; anything you already corrected by hand needs no fixer pass.

## When to use each tool

Run the production build before shipping. Lints and the language server can report problems earlier, while you edit.

| Tool | When to use it | What it checks |
| --- | --- | --- |
| Production build (`npm run build`) | Release | Every extractor-visible class in governed files must resolve through the theme, shortcuts, or primitives. With `strictClasses` (default on), an unknown class fails the build. This is the gate. |
| `spin/closed-vocabulary` lint | Edit / CI | The build mirror plus icon-collection policy. Flags unknown classes early and flags icons outside the declared collections — a policy finding the build does not check. |
| Advisory rules (five) | Edit / CI | Quality checks the build never enforces: redundancy, theme-value overrides, element choice, ink pairing, handwritten tokens. Tune or disable freely; the gate does not move. |
| `spin lsp` language server | Keystroke | Same rules plus hover CSS, completion, and quick fixes over stdio. Reads the unsaved document, so a valid geometry utility like `w-[137px]` resolves before you save. |

Two pairings to remember:

- **Icons need both checks.** The build proves a glyph generates CSS (a misspelled glyph fails the build; so does an icon class when icons are disabled and no other preset produces it). The lint proves the icon sits inside a declared collection, and it will not auto-remove a policy violation. Run both.
- **Lint settings do not change the build.** The generated oxlint config enables `closed-vocabulary` plus four quality rules as errors; the ESLint recommended config enables those four as errors and `prefer-element` as a warning. Changing a lint severity does not change what the production build accepts. `strictClasses: false` disables the build check itself and should be an explicit, temporary exception.

The dev server reports the same vocabulary problems as the build and keeps serving. With the default plugin configuration, Spin walks project sources while skipping hidden directories, dependencies, public assets, and common build output; `include` in `spin.ts` narrows enforcement during a migration, and a bundler's explicit `content.filesystem` replaces the default walk.

## Set up oxlint

`spin init` writes error-severity rules and preserves existing rule settings. It merges strict JSON only: if an existing `.oxlintrc.json` uses comments or cannot be read, it reports an error and leaves the file intact — add the plugin and rules by hand.

This example keeps the build mirror as an error and relaxes the quality checks to warnings:

```json
{
  "jsPlugins": ["@spinjs/dev/diagnostics"],
  "rules": {
    "spin/closed-vocabulary": "error",
    "spin/no-redundant-class": "warn",
    "spin/prefer-theme-value": ["warn", { "strictness": "balanced" }],
    "spin/no-unpaired-ink": "warn",
    "spin/no-handwritten-tokens": "warn",
    "spin/prefer-element": "warn"
  }
}
```

Run it locally or in CI:

```bash
npx oxlint src/
npx oxlint --fix src/
```

## Set up ESLint

The recommended preset registers Spin's rules as errors (build mirror plus four quality rules) and `prefer-element` as a warning. An existing ESLint config is left unchanged by `spin init`; add the preset yourself.

```js
import spin from "@spinjs/dev/eslint";

export default [
  ...spin.configs.recommended,
  {
    rules: {
      "spin/prefer-theme-value": ["warn", { strictness: "balanced" }],
    },
  },
];
```

The preset registers rules only — it does not install or configure language parsers, so configure the parser for each file type in the project (JSX, Vue, Svelte, HTML). It does not register `.spin` files either; cover those with Studio, MCP findings, or the LSP, plus the production build.

## The six rules

| Rule | Role | What it catches |
| --- | --- | --- |
| `spin/closed-vocabulary` | Build mirror + icon policy | An unknown class, or an icon outside the project's declared collections. |
| `spin/no-redundant-class` | Advisory | A class that repeats a decision the element or active variant already makes. |
| `spin/prefer-theme-value` | Advisory | A class that overrides a theme-owned visual decision or creates conflicting type styles. |
| `spin/prefer-element` | Advisory | A non-semantic element carrying a decision the theme gives to exactly one element. |
| `spin/no-unpaired-ink` | Advisory | A background paired with the wrong foreground color. |
| `spin/no-handwritten-tokens` | Advisory | A theme-owned value written as an inline style, raw CSS value, or `<style>` block instead of a utility. |

Inline geometry used for runtime positioning can remain inline. The token rules target visual decisions — color, type, spacing, and surfaces — not measurements a component computes while placing itself.

## Tune the advisory rules

`strictness` controls how strongly `prefer-theme-value` treats element-owned paint. The default is `strict`; the configuration examples above opt into `balanced`:

- `strict` — holds skin, typography, and block spacing.
- `balanced` — holds skin and typography while relaxing block-margin ownership outside typed prose.
- `lenient` — disables element-override checks while keeping vocabulary, ink, and handwritten-token checks.

`semanticTags` chooses which elements the semantic rules apply to: `native`, `spin`, `all`, or `none`.

Studio, MCP findings, and the LSP draw on Spin's diagnostics service, which additionally reports theme, integration, and custom-primitive CSS findings such as `spin/themed-css`. Those are service diagnostics, not configurable oxlint or ESLint rule names: their severity comes from Spin, and the service does not read your linter severity settings.

## Use the language server

```bash
npx spin lsp
```

Point an LSP client at the stdio process (`spin lsp [--root <dir>]` to aim it at a project). It reads the same `spin.ts` integration and project facts as the build and lints, so diagnostics, hover, completion, and quick fixes stay aligned with the active design system. For editor setup details, see your client's language-server docs — the server speaks stdio and needs no further flags.

## Migrated from 0.2 alpha

- `group` and `peer` are state markers. In 0.2 alpha, oxlint could report them as unknown even though the build accepted them; the 0.3 lint accepts them while still flagging a genuinely unknown class in the same list.
- The LSP resolves classes from the unsaved document before reporting diagnostics.
- The production build checks whether an icon class actually generates CSS.
