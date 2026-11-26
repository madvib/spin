Spin separates the release boundary from the feedback tools.

## The production build is the gate

With `strictClasses` enabled by default, the production build checks every extractor-visible class in governed files. A class the theme, shortcuts, or primitives cannot produce fails the build with the file, class, and nearest valid replacement.

The dev server reports the same problem and keeps serving. `strictClasses: false` disables the gate and should be an explicit, temporary exception.

Computed class names the scanner cannot see are outside this check. Put reusable class bundles in `spin/shortcuts.json` so both the build and lints can validate them.

## Lints and the LSP bring facts forward

Lints make the same project facts available in your editor and CI. They do not replace the build.

- `spin/closed-vocabulary` mirrors the build's closed-vocabulary check for speed.
- The other rules are advisory quality checks. A project can raise them to errors in CI, but removing them does not weaken the production build.
- `spin lsp` serves the same rules plus hover CSS, completion, and quick fixes over stdio.

## Set up oxlint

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

## The six rules

| Rule | Role | What it catches |
| --- | --- | --- |
| `spin/closed-vocabulary` | Build mirror | A class that produces no CSS because the theme, shortcut, or primitive does not declare it. |
| `spin/no-redundant-class` | Advisory | A class that repeats a decision the element or active variant already makes. |
| `spin/prefer-theme-value` | Advisory | A class that overrides a theme-owned visual decision or creates conflicting type styles. |
| `spin/prefer-element` | Advisory | A non-semantic element carrying a decision the theme gives to exactly one element. |
| `spin/no-unpaired-ink` | Advisory | A fill wearing a different foreground ink than its palette pairs with it. |
| `spin/no-handwritten-tokens` | Advisory | A theme-owned value written as an inline style, raw CSS value, or `<style>` block instead of a utility. |

Inline geometry used for runtime positioning can remain inline. The token rules target visual decisions—color, type, spacing, and surfaces—not measurements a component computes while placing itself.

## Tune the advisory rules

`strictness` controls how strongly `prefer-theme-value` treats element-owned paint:

- `strict` — holds skin, typography, and block spacing.
- `balanced` — holds skin and typography while relaxing block-margin ownership outside typed prose.
- `lenient` — disables element-override checks while keeping vocabulary, ink, and handwritten-token checks.

`semanticTags` chooses which elements the semantic rules apply to: `native`, `spin`, `all`, or `none`.

## Use the language server

```bash
npx spin lsp
```

Point an LSP client at the stdio process. It reads the same `spin.ts` integration and project facts as the build and lints, so diagnostics, hover, completion, and quick fixes stay aligned with the active design system.
