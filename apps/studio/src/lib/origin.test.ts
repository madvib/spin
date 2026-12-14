import { test } from "bun:test";
import { deepEqual, equal } from "node:assert/strict";
import { layersOf, leafOrigin, originLabel } from "./origin.ts";

test("layersOf keeps only plain-object layer documents", () => {
  const layers = layersOf(
    { "tokens.json": { color: { primary: "red" } }, "../reference.json": [] },
    undefined,
  );
  deepEqual(layers.tokens, { color: { primary: "red" } });
  equal(layers.reference, undefined);
});

test("leafOrigin climbs to the longest stated prefix", () => {
  const layers = layersOf({ "tokens.json": { brandcustom: { thing: 1 } } }, undefined);
  equal(leafOrigin(["brandcustom", "thing", "extra"], layers), "tokens");
  equal(leafOrigin(["missing", "leaf"], layers), "unknown");
  equal(originLabel("unknown"), "unknown");
});
