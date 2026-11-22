import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { entriesOf } from "./menu.state.ts";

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
