import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import type { PartStyleConfig } from "@spinjs/components/runtime";
import type { PinInputApi } from "./pin-input.presentation.ts";

test("PinInputApi promises the component's surface", () => {
  const keys: (keyof PinInputApi)[] = [
    "focus",
    "setValue",
    "clearValue",
    "setValueAtIndex",
    "count",
    "items",
    "value",
    "valueAsString",
    "complete",
    "focused",
    "Root",
    "Label",
    "Control",
    "HiddenInput",
    "Input",
    "getItems",
  ];
  deepStrictEqual(keys.length, 16);
  type AssertExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false)
    : false;
  const setValueTyped: AssertExact<
    PinInputApi["setValue"],
    (value: readonly string[]) => void
  > = true;
  const setValueAtIndexTyped: AssertExact<
    PinInputApi["setValueAtIndex"],
    (index: number, value: string) => void
  > = true;
  const inputTyped: AssertExact<
    PinInputApi["Input"],
    (
      slot: number,
      style?: PartStyleConfig<"disabled" | "focused" | "invalid">,
    ) => Record<string, unknown>
  > = true;
  deepStrictEqual(
    [setValueTyped, setValueAtIndexTyped, inputTyped].every(Boolean),
    true,
  );
});
