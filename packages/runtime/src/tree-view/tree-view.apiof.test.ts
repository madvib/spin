import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import type { TreeApi, VisibleRow } from "./tree-view.presentation.ts";

test("TreeApi promises the component's surface", () => {
  const keys: (keyof TreeApi)[] = [
    "state",
    "focusedValue",
    "expandedValue",
    "selectedValue",
    "checkedValue",
    "renamingValue",
    "loadingStatus",
    "nodes",
    "getVisibleRows",
    "isBranch",
    "getItemState",
    "startRenaming",
    "Root",
    "Tree",
    "Label",
    "ValueText",
    "Item",
    "BranchControl",
    "BranchIndicator",
    "ItemIcon",
    "Rail",
    "BranchText",
    "BranchContent",
    "Checkbox",
    "Loading",
    "RenameInput",
    "getItemIndexes",
    "getBranchControlIndexes",
    "getBranchIndicatorIndexes",
    "getItemIconIndexes",
    "getRailIndexes",
    "getBranchTextIndexes",
    "getBranchContentIndexes",
    "getCheckboxIndexes",
    "getLoadingIndexes",
    "getRenameInputIndexes",
  ];
  deepStrictEqual(keys.length, 36);
  type AssertExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false)
    : false;
  const stateTyped: AssertExact<TreeApi["state"], "idle" | "renaming"> = true;
  const startRenamingTyped: AssertExact<
    TreeApi["startRenaming"],
    (value: string) => void
  > = true;
  const getVisibleRowsTyped: AssertExact<
    TreeApi["getVisibleRows"],
    () => readonly VisibleRow[]
  > = true;
  deepStrictEqual(
    [stateTyped, startRenamingTyped, getVisibleRowsTyped].every(Boolean),
    true,
  );
});
