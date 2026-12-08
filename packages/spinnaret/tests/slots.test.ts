import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { compileSlotPrimitive, defineSlotPrimitive } from "../src/slots.ts";
import { tokens } from "@spinjs/theme/tokens";

const tokenExists = (p: string): boolean =>
  [
    "color.text",
    "color.primary",
    "color.on-primary",
    "color.secondary",
    "spacing.2",
    "spacing.4",
  ].includes(p);

const card = {
  slots: {
    root: {
      base: { display: "flex", color: tokens.color.text },
      variants: {
        size: { sm: { padding: tokens.spacing[2] }, lg: { padding: tokens.spacing[4] } },
      },
    },
    header: {
      base: { color: tokens.color.text },
      variants: {
        tone: {
          primary: { backgroundColor: tokens.color.primary },
          secondary: { backgroundColor: tokens.color.secondary },
        },
      },
    },
  },
  defaultVariants: { tone: "secondary" },
} as const;

test("slots emit base plus matched variants each", () => {
  const out = compileSlotPrimitive("card", card, [{ size: "lg" }], tokenExists);
  deepStrictEqual(out.diagnostics, []);
  assert.ok(out.css.includes(".card{"), "root base emits");
  assert.ok(out.css.includes(".card--size-lg{"), "used variant emits");
  assert.ok(out.css.includes(".card-header--tone-secondary{"), "default fills other slot");
  assert.ok(!out.css.includes("size-sm"), "unused variant absent");
});

test("unknown slot values diagnose once with the valid set", () => {
  const out = compileSlotPrimitive("card", card, [{ size: "xl" }], tokenExists);
  deepStrictEqual(out.diagnostics.length, 1);
  deepStrictEqual(out.diagnostics[0]!.code, "unknown-value");
  assert.ok(out.diagnostics[0]!.fix.includes("sm"), "fix names valid values");
});

test("selection applies only where the axis is declared", () => {
  const out = compileSlotPrimitive("card", card, [{ size: "lg", tone: "primary" }], tokenExists);
  assert.ok(out.css.includes(".card-header--tone-primary{"), "tone hits header");
  assert.ok(!out.css.includes("card--tone"), "tone skips root");
});

test("call returns per-slot class strings", () => {
  const c = defineSlotPrimitive("card", card);
  const classes = c({ size: "lg" });
  assert.ok(classes.root.includes("card--size-lg"), "root carries selection");
  assert.ok(classes.header.includes("card-header--tone-secondary"), "header carries default");
});
