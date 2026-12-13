import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { entriesOf, isMenuGroup, type MenuArgs, type MenuEntryInput, type MenuItemData } from "./menu.state.ts";

/**
 * Mirrors Studio's theme-card menu: a named interface with known fields and
 * no index signature. Assigning it through `MenuArgs` is the compile-time
 * proof — it only type-checks while the input type stays index-free.
 */
interface CardMenuItem {
  value: string;
  label: string;
}

/** Named grouped input: recursion stays inside the input type, no casts. */
interface CardMenuGroup {
  group: string;
  items: CardMenuItem[];
}

test("entriesOf keeps a string icon on the parsed entry", () => {
  const entries = entriesOf([
    { value: "profile", label: "Profile", icon: "i-lucide-user-round" },
    { value: "plain", label: "Plain" },
    { value: "bad", label: "Bad", icon: 42 },
  ]);
  deepStrictEqual(entries.length, 3);
  const first = entries[0]!;
  const second = entries[1]!;
  const third = entries[2]!;
  assert("value" in first && first.value === "profile");
  deepStrictEqual(
    "value" in first ? first.icon : undefined,
    "i-lucide-user-round",
  );
  assert("value" in second && second.icon === undefined);
  assert("value" in third && third.icon === undefined);
});

test("entriesOf accepts named-interface items and groups through MenuArgs", () => {
  const namedItems: CardMenuItem[] = [
    { value: "reload", label: "Reload" },
    { value: "delete", label: "Delete" },
  ];
  const namedGroups: CardMenuGroup[] = [
    { group: "Modes", items: namedItems },
  ];
  const args: MenuArgs = { items: [...namedItems, ...namedGroups] };
  const entries = entriesOf(args.items);
  deepStrictEqual(entries.length, 3);
  const first = entries[0]! as MenuItemData;
  const second = entries[1]! as MenuItemData;
  const group = entries[2]!;
  deepStrictEqual(first.value, "reload");
  deepStrictEqual(second.value, "delete");
  assert(isMenuGroup(group) && group.group === "Modes");
  deepStrictEqual(group.items.length, 2);
});

test("entriesOf accepts inline extra app fields and keeps them on the output", () => {
  const nested: MenuEntryInput[] = [
    { value: "share", label: "Share", children: [{ value: "mail", label: "Email link" }] },
  ];
  const args: MenuArgs = {
    items: [
      ...nested,
      { value: "remove-dark", label: "Remove dark mode", tone: "danger" },
      {
        group: "Modes",
        hint: "drm",
        items: [{ value: "add-light", label: "Add light mode", badge: 2 }],
      },
      { separator: true },
    ],
  };
  const entries = entriesOf(args.items);
  deepStrictEqual(entries.length, 4);
  const parent = entries[0]! as MenuItemData;
  const item = entries[1]! as MenuItemData;
  const group = entries[2]!;
  const separator = entries[3]!;
  deepStrictEqual(parent.value, "share");
  deepStrictEqual(parent.children?.length, 1);
  deepStrictEqual(item.value, "remove-dark");
  deepStrictEqual(item["tone"], "danger");
  assert(isMenuGroup(group) && group.group === "Modes");
  deepStrictEqual(group["hint"], "drm");
  deepStrictEqual((group.items[0]! as MenuItemData)["badge"], 2);
  deepStrictEqual(separator, { separator: true });
});

