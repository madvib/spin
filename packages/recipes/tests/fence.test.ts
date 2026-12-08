import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { gate, scanSource } from "../src/fence.ts";

test("fence scan finds every escape shape with line numbers", () => {
  const source = [
    `const a = "var(--color-primary)";`,
    `el.style.color = "#ff0000";`,
    `const c = "<style>.x{}</style>";`,
    `import "./app.css";`,
    `<div style="color: red">`,
    `.x { color: red !important; }`,
    `const ok = badge({ tone: "primary" });`,
  ].join("\n");
  const hits = scanSource(source, "app.ts");
  deepStrictEqual(hits.length, 6);
  deepStrictEqual(
    hits.map((h) => h.line),
    [1, 2, 3, 4, 5, 6],
  );
  assert.ok(
    hits.every((h) => h.fix.length > 0),
    "every hit teaches the fix",
  );
});

test("clean sources scan clean", () => {
  const source = `import { badge } from "./badge.primitive.ts";\nexport const a = badge({ tone: "primary" });\n`;
  deepStrictEqual(scanSource(source, "app.ts"), []);
});

test("pure mode fails on violations, migration mode records them", () => {
  const violations = scanSource(`el.style.color = "#ff0000";`, "app.ts");
  deepStrictEqual(gate([], violations, "pure").fail, true);
  const migrated = gate([], violations, "migration");
  deepStrictEqual(migrated.fail, false);
  deepStrictEqual(migrated.violations.length, 1);
});

test("errors fail in every mode", () => {
  const errors = [{ code: "unknown-value", severity: "error", message: "m", fix: "f" }] as const;
  deepStrictEqual(gate([...errors], [], "pure").fail, true);
  deepStrictEqual(gate([...errors], [], "migration").fail, true);
});

test("hex flags in style positions and primitives, not in text", () => {
  deepStrictEqual(scanSource(`{ id: "#1041", label: "Order #1042" }`, "app.ts"), []);
  deepStrictEqual(scanSource(`el.style.color = "#ff0000";`, "app.ts").length, 1);
  deepStrictEqual(scanSource(`const b = "#ff0000";`, "badge.primitive.ts").length, 1);
});
