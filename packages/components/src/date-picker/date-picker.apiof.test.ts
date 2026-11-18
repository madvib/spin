import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import type { PartStyleConfig } from "@spinjs/components/runtime";
import type {
  DatePickerApi,
  DatePickerCellView,
} from "./date-picker.presentation.ts";
import type { DatePickerValue } from "./date-picker.state.ts";

test("DatePickerApi promises the component's surface", () => {
  const keys: (keyof DatePickerApi)[] = [
    "state",
    "isOpen",
    "value",
    "valueAsString",
    "focusedValue",
    "view",
    "open",
    "close",
    "clear",
    "setValue",
    "Trigger",
    "TriggerIndicator",
    "Content",
    "Grid",
    "getWeekdayLabels",
    "getValueTextRows",
    "getViewTextRows",
    "getCells",
    "Cell",
    "PrevTrigger",
    "NextTrigger",
    "ViewControl",
    "ClearTrigger",
    "getCellIndexes",
  ];
  deepStrictEqual(keys.length, 24);
  type AssertExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false)
    : false;
  const stateTyped: AssertExact<
    DatePickerApi["state"],
    "idle" | "focused" | "open"
  > = true;
  const setValueTyped: AssertExact<
    DatePickerApi["setValue"],
    (value: readonly DatePickerValue[] | null) => void
  > = true;
  const cellTyped: AssertExact<
    DatePickerApi["Cell"],
    (
      slot: DatePickerCellView,
      style?: PartStyleConfig<
        | "selected"
        | "inRange"
        | "outside"
        | "disabled"
        | "today"
        | "focused"
        | "day"
        | "month"
        | "year"
      >,
    ) => Record<string, unknown>
  > = true;
  const getCellsTyped: AssertExact<
    DatePickerApi["getCells"],
    () => readonly DatePickerCellView[]
  > = true;
  const getWeekdayLabelsTyped: AssertExact<
    DatePickerApi["getWeekdayLabels"],
    () => readonly string[]
  > = true;
  const getValueTextRowsTyped: AssertExact<
    DatePickerApi["getValueTextRows"],
    () => readonly {
      readonly value: string;
      readonly text: string;
      readonly first: boolean;
    }[]
  > = true;
  const getViewTextRowsTyped: AssertExact<
    DatePickerApi["getViewTextRows"],
    () => readonly { readonly value: string; readonly text: string }[]
  > = true;
  deepStrictEqual(
    [
      stateTyped,
      setValueTyped,
      cellTyped,
      getCellsTyped,
      getWeekdayLabelsTyped,
      getValueTextRowsTyped,
      getViewTextRowsTyped,
    ].every(Boolean),
    true,
  );
});
