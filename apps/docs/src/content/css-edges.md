A pattern is a project-owned name for a repeated arrangement. It expands into the same theme-backed CSS; it does not create a second styling system.

## Name repeated layouts with pattern calls

```ts
import { Row, Stack } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";

const stack = Stack({ gap: tokens.spacing[4] });
const row = Row({ align: "center", gap: tokens.spacing[4] });
const split = Row({ align: "center", justify: "between", gap: tokens.spacing[4] });
```

The build checks every call, so a pattern name and every value inside it are validated together. An unknown value fails with a location.

Four patterns cover the space: `Stack`, `Row`, `Box`, and `Grid`. Anything else composes `ui()` calls — never a fifth pattern.

Every value inside a pattern still spends the theme. If a `Stack` carries `tokens.spacing[4]`, changing `spacing.4` changes every use of the pattern.
