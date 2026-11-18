import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import type { PartStyleConfig } from "@spinjs/components/runtime";
import type { EditableApi } from "./editable.presentation.ts";

test("EditableApi promises the component's surface", () => {
  const keys: (keyof EditableApi)[] = [
    "state",
    "editing",
    "empty",
    "value",
    "valueText",
    "setValue",
    "clearValue",
    "edit",
    "cancel",
    "submit",
    "Root",
    "Area",
    "Label",
    "Input",
    "Preview",
    "EditTrigger",
    "Control",
    "SubmitTrigger",
    "CancelTrigger",
  ];
  deepStrictEqual(keys.length, 19);
  type AssertExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false)
    : false;
  const stateTyped: AssertExact<EditableApi["state"], "preview" | "edit"> =
    true;
  const setValueTyped: AssertExact<
    EditableApi["setValue"],
    (value: string) => void
  > = true;
  const inputTyped: AssertExact<
    EditableApi["Input"],
    (
      style?: PartStyleConfig<
        | "edit"
        | "preview"
        | "placeholder"
        | "hidden"
        | "autoresize"
        | "disabled"
        | "invalid"
        | "readonly"
      >,
    ) => Record<string, unknown>
  > = true;
  deepStrictEqual(
    [stateTyped, setValueTyped, inputTyped].every(Boolean),
    true,
  );
});
