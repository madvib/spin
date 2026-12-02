import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import type { PartStyleConfig } from "@spinjs/components/runtime";
import type { RatingGroupApi } from "./rating-group.presentation.ts";

test("RatingGroupApi promises the component's surface", () => {
  const keys: (keyof RatingGroupApi)[] = [
    "state",
    "value",
    "hoveredValue",
    "hovering",
    "count",
    "setValue",
    "clearValue",
    "getItems",
    "getItemState",
    "Root",
    "Label",
    "Control",
    "Item",
    "HiddenInput",
  ];
  deepStrictEqual(keys.length, 14);
  type AssertExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false)
    : false;
  const stateTyped: AssertExact<
    RatingGroupApi["state"],
    "idle" | "focus" | "hover"
  > = true;
  const setValueTyped: AssertExact<
    RatingGroupApi["setValue"],
    (value: number) => void
  > = true;
  const itemTyped: AssertExact<
    RatingGroupApi["Item"],
    (
      slot: number,
      style?: PartStyleConfig<"highlighted" | "disabled" | "readonly" | "half">,
    ) => Record<string, unknown>
  > = true;
  const getItemStateTyped: AssertExact<
    RatingGroupApi["getItemState"],
    (
      index: number,
    ) => {
      readonly highlighted: boolean;
      readonly half: boolean;
      readonly checked: boolean;
    }
  > = true;
  deepStrictEqual(
    [stateTyped, setValueTyped, itemTyped, getItemStateTyped].every(
      Boolean,
    ),
    true,
  );
});
