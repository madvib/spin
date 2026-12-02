import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import type { PartStyleConfig } from "@spinjs/components/runtime";
import type { FileRow, FileUploadApi } from "./file-upload.presentation.ts";

test("FileUploadApi promises the component's surface", () => {
  const keys: (keyof FileUploadApi)[] = [
    "acceptedFiles",
    "rejectedFiles",
    "focused",
    "dragging",
    "openFilePicker",
    "removeFile",
    "clear",
    "Root",
    "Label",
    "Dropzone",
    "HiddenInput",
    "getAcceptedRows",
    "ItemGroup",
    "Item",
    "ItemName",
    "getItemSizeText",
    "getItemPathText",
    "ItemDeleteTrigger",
    "ClearTrigger",
  ];
  deepStrictEqual(keys.length, 19);
  type AssertExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false)
    : false;
  const openFilePickerTyped: AssertExact<
    FileUploadApi["openFilePicker"],
    () => void
  > = true;
  const removeFileTyped: AssertExact<
    FileUploadApi["removeFile"],
    (name: string) => void
  > = true;
  const itemTyped: AssertExact<
    FileUploadApi["Item"],
    (slot: FileRow, style?: PartStyleConfig<never>) => Record<string, unknown>
  > = true;
  const getItemSizeTextTyped: AssertExact<
    FileUploadApi["getItemSizeText"],
    (row: FileRow) => string
  > = true;
  deepStrictEqual(
    [
      openFilePickerTyped,
      removeFileTyped,
      itemTyped,
      getItemSizeTextTyped,
    ].every(Boolean),
    true,
  );
});
