import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();


test("each specimen draws the shape it seeds", () => {
  const rect = read("basic");
  assert.ok(
    !rect.includes('cropShape: "circle"'),
    "basic must seed the default rect shape",
  );
  assert.ok(
    rect.includes('rect: "rounded-sm"'),
    "basic must key its square selection and grips on the rect variant",
  );
  const circle = read("circle");
  assert.ok(
    circle.includes('cropShape: "circle"'),
    "circle must seed the circle shape",
  );
  assert.ok(
    circle.includes('circle: "rounded-full"'),
    "circle must draw a round selection for its round seed",
  );
});

test("every specimen renders all eight grips through the handle bag", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("for={machine.handles}"),
      `${stem} must iterate the handle reader`,
    );
    assert.ok(
      html.includes("machine.Handle({ position: row }"),
      `${stem} must place each grip through the bag that positions it`,
    );
  }
});

test("every specimen styles its parts through noun-first bags", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    for (const bag of [
      "machine.Root(",
      "machine.Viewport(",
      "machine.Image(",
      "machine.Selection(",
      "machine.Grid({ axis: \"horizontal\" }",
      "machine.Grid({ axis: \"vertical\" }",
      "machine.Handle({ position: row }",
    ]) {
      assert.ok(
        html.includes(bag),
        `${stem} must bind ${bag} with its style config`,
      );
    }
    assert.ok(
      !html.includes("Props("),
      `${stem} must not fall back to legacy part props`,
    );
  }
});
