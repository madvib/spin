# @spinjs/diagnostics

The checks: the six `spin/*` rules, the lint service, and the editor plugins.
The core decides what is wrong; oxlint, ESLint, and the LSP deliver
the same answer.

```ts
import { lint } from "@spinjs/dev/diagnostics";

const report = await lint("src/");
```

```jsonc
// .oxlintrc.json
{ "jsPlugins": ["@spinjs/dev/diagnostics"] }
```

```js
// eslint.config.js
import spin from "@spinjs/dev/eslint";
```

## Subpaths

- `@spinjs/dev/diagnostics` — rules, service, corpus, facts, and the oxlint
  plugin (the default export).
- `@spinjs/dev/eslint` — the flat-config ESLint plugin: the same six rules
  under the same names.

The diagnostics workspace package is private; consumers install `@spinjs/dev`.
