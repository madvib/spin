import { test } from "bun:test";
import { deepStrictEqual, ok } from "node:assert/strict";
import { autoFill, autoFit, Grid, rem, type AutoFill, type AutoFit } from "@spinjs/spin";
import { compilePattern, resolveProps } from "@spinjs/spinnaret/runtime";

test("public grid auto helpers match compiler output", () => {
  const cases: readonly {
    helper: (min: ReturnType<typeof rem>) => AutoFill | AutoFit;
    kind: string;
  }[] = [
    { helper: autoFill, kind: "auto-fill" },
    { helper: autoFit, kind: "auto-fit" },
  ];
  for (const { helper, kind } of cases) {
    const props = { columns: helper(rem(16)) };
    const runtime = Grid(props);
    const compiled = compilePattern(
      resolveProps("Grid", props as Record<string, unknown>) as Parameters<
        typeof compilePattern
      >[0],
      ["sm", "md", "lg", "xl"],
      {},
      () => true,
    );
    deepStrictEqual(compiled.diagnostics, []);
    deepStrictEqual(runtime, compiled.cls);
    ok(
      compiled.css.includes(`grid-template-columns:repeat(${kind},minmax(16rem,1fr))`),
      `emits ${kind}`,
    );
  }
});
