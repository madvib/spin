import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();

test("every example binds the toc root, nav, title, and list", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("machine.Root("),
      `${stem} example must bind machine.Root`,
    );
    assert.ok(
      html.includes("machine.Nav("),
      `${stem} example must bind machine.Nav`,
    );
    assert.ok(
      html.includes("machine.Title("),
      `${stem} example must bind machine.Title`,
    );
    assert.ok(
      html.includes("machine.List("),
      `${stem} example must bind machine.List`,
    );
  }
});

test("every example binds items and links per row", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("machine.Item(row"),
      `${stem} example must bind machine.Item(row)`,
    );
    assert.ok(
      html.includes("machine.Link(row"),
      `${stem} example must bind machine.Link(row)`,
    );
  }
});

test("every example declares link deep and active variants and no style block", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    const start = html.indexOf("machine.Link(row");
    const link = html.slice(start, start + 400);
    assert.ok(
      link.includes("deep:"),
      `${stem} link style config must carry the deep variant`,
    );
    assert.ok(
      link.includes("active:"),
      `${stem} link style config must carry the active variant`,
    );
    assert.ok(
      !html.includes("<style"),
      `${stem} example must not contain a <style> block`,
    );
  }
});
