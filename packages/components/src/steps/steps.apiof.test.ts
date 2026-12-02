import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import type { PartStyleConfig } from "@spinjs/components/runtime";
import type { StepsApi } from "./steps.presentation.ts";
import type { StepsItemState } from "./steps.state.ts";

test("StepsApi promises the component's surface", () => {
  const keys: (keyof StepsApi)[] = [
    "state",
    "value",
    "count",
    "percent",
    "hasNextStep",
    "hasPrevStep",
    "completed",
    "goToNextStep",
    "goToPrevStep",
    "resetStep",
    "setStep",
    "getItems",
    "getItemTitle",
    "getItemState",
    "Root",
    "List",
    "Item",
    "Trigger",
    "Content",
    "Indicator",
    "Separator",
    "NextTrigger",
    "PrevTrigger",
    "Progress",
    "ProgressFill",
  ];
  deepStrictEqual(keys.length, 25);
  type AssertExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false)
    : false;
  const stateTyped: AssertExact<StepsApi["state"], "idle"> = true;
  const setStepTyped: AssertExact<
    StepsApi["setStep"],
    (value: number) => void
  > = true;
  const getItemStateTyped: AssertExact<
    StepsApi["getItemState"],
    (index: number) => StepsItemState
  > = true;
  const triggerTyped: AssertExact<
    StepsApi["Trigger"],
    (
      slot: number,
      style?: PartStyleConfig<"complete" | "current" | "upcoming">,
    ) => Record<string, unknown>
  > = true;
  deepStrictEqual(
    [stateTyped, setStepTyped, getItemStateTyped, triggerTyped].every(
      Boolean,
    ),
    true,
  );
});
