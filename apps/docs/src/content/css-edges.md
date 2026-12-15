Use `Stack` to arrange fields vertically, `Row` to put actions side by side, `Grid` for columns and `Box` for a container. They return class names you can reuse with `class` or `className`.

```ts
import { Grid, Row, Stack } from "@spinjs/runtime";
import { tokens } from "acme-ui/tokens";

const fields = Stack({ gap: tokens.spacing[4] });
const actions = Row({ align: "center", gap: tokens.spacing[2] });
const addresses = Grid({ columns: 2, gap: tokens.spacing[4] });
```

The spacing steps come from your theme. Changing step four changes the gaps between fields and between addresses. To change just the actions, choose another step for `actions`.

If you need another property, combine a pattern with a `ui()` call using `cx()` from `@spinjs/runtime`. See [Styling with ui()](/docs/utilities/overview).
