import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import type { PartStyleConfig } from "@spinjs/components/runtime";
import type { ToggleGroupApi } from "./toggle-group.presentation.ts";

test("ToggleGroupApi promises the component's surface", () => {
  const keys: (keyof ToggleGroupApi)[] = [
    "state",
    "value",
    "multiple",
    "isPressed",
    "getItemState",
    "getItems",
    "setValue",
    "Root",
    "Item",
  ];
  deepStrictEqual(keys.length, 9);
  type AssertExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false)
    : false;
  const stateTyped: AssertExact<ToggleGroupApi["state"], "idle" | "focused"> =
    true;
  const setValueTyped: AssertExact<
    ToggleGroupApi["setValue"],
    (value: readonly string[]) => void
  > = true;
  const isPressedTyped: AssertExact<
    ToggleGroupApi["isPressed"],
    (value: string) => boolean
  > = true;
  const itemTyped: AssertExact<
    ToggleGroupApi["Item"],
    (
      slot: { value: string; label: string; disabled?: boolean },
      style?: PartStyleConfig<"on" | "off" | "disabled" | "focused">,
    ) => Record<string, unknown>
  > = true;
  deepStrictEqual(
    [stateTyped, setValueTyped, isPressedTyped, itemTyped].every(
      Boolean,
    ),
    true,
  );
});
