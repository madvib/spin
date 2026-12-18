import { test } from "bun:test";
import assert from "node:assert/strict";
import { def as comboboxDef } from "../../../runtime/src/combobox/combobox.machine.ts";
import { EXAMPLE_ONLOAD } from "./onload.ts";
type RubricPart = { id?: string } & Record<string, unknown>;
const segmentsOf = (def: {
  parts: Record<string, RubricPart>;
  slots: Record<string, RubricPart>;
}): Set<string> => {
  const segments = new Set<string>();
  for (const [key, part] of Object.entries(def.parts)) {
    segments.add(part.id ?? key);
  }
  for (const [key, slot] of Object.entries(def.slots)) {
    segments.add(slot.id ?? key);
  }
  return segments;
};

test("the with-combobox glue names combobox parts the def emits", () => {
  const glue = EXAMPLE_ONLOAD["tags-input/with-combobox"];
  assert.ok(glue, "the pick glue must exist: it carries selection into tags");
  const segments = segmentsOf(comboboxDef);
  for (const match of glue.matchAll(/\[data-part=([^\]]+)\]/g)) {
    const segment = match[1]!;
    assert.ok(
      segments.has(segment),
      `the glue queries [data-part=${segment}] but the combobox emits no such part — the query matches nothing and the pick silently breaks`,
    );
  }
  assert.ok(
    glue.includes("[data-part=clearTrigger]"),
    "the glue must reset the field through the clear trigger, or the picked label sticks and the next pick filters on it",
  );
});

