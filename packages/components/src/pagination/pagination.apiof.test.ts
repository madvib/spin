import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import type { PartStyleConfig } from "@spinjs/components/runtime";
import type { PaginationApi } from "./pagination.presentation.ts";
import type { PaginationPageItem } from "./pagination.events.ts";

test("PaginationApi promises the component's surface", () => {
  const keys: (keyof PaginationApi)[] = [
    "state",
    "page",
    "pageSize",
    "count",
    "totalPages",
    "pageRange",
    "previousPage",
    "nextPage",
    "firstPage",
    "lastPage",
    "setPage",
    "setPageSize",
    "goToFirstPage",
    "goToLastPage",
    "goToNextPage",
    "goToPrevPage",
    "getItems",
    "getItemLabel",
    "Root",
    "FirstTrigger",
    "PrevTrigger",
    "NextTrigger",
    "LastTrigger",
    "Item",
    "Ellipsis",
  ];
  deepStrictEqual(keys.length, 25);
  type AssertExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false)
    : false;
  const stateTyped: AssertExact<PaginationApi["state"], "idle"> = true;
  const setPageTyped: AssertExact<
    PaginationApi["setPage"],
    (page: number) => void
  > = true;
  const getItemsTyped: AssertExact<
    PaginationApi["getItems"],
    () => PaginationPageItem[]
  > = true;
  const itemTyped: AssertExact<
    PaginationApi["Item"],
    (
      slot: PaginationPageItem,
      style?: PartStyleConfig<"current" | "notCurrent" | "hidden">,
    ) => Record<string, unknown>
  > = true;
  deepStrictEqual(
    [stateTyped, setPageTyped, getItemsTyped, itemTyped].every(Boolean),
    true,
  );
});
