import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (stem: string): string =>
  readFileSync(new URL(`./examples/${stem}.spin`, import.meta.url), "utf8");

const STEMS = readdirSync(new URL("./examples/", import.meta.url))
  .filter((file) => file.endsWith(".spin"))
  .map((file) => file.slice(0, -".spin".length))
  .sort();

test("every example binds the full menubar contract", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    for (
      const call of [
        "s.Root(",
        "s.List(",
        "s.Item(row,",
        "s.Link(row,",
        "s.ItemContent(row,",
      ]
    ) {
      assert.ok(
        html.includes(call),
        `${stem} example must bind ${call}`,
      );
    }
  }
});

test("every bar lays its items out horizontally", () => {
  for (const stem of STEMS) {
    assert.ok(
      read(stem).includes("row-list"),
      `${stem} example must run its triggers through row-list`,
    );
  }
});

test("every panel floats above the page", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      html.includes("absolute") && html.includes("z-dropdown"),
      `${stem} example must float its panels on the dropdown layer`,
    );
  }
});

test("the trigger link is the only Link slot call per row", () => {
  for (const stem of STEMS) {
    const uses = read(stem).match(/s\.Link\(row,/g) ?? [];
    deepStrictEqual(
      uses.length,
      1,
      `${stem} example must stamp one link id per row — panel links carry their own hrefs`,
    );
  }
});

test("the chevron and selected link carry their own slot styling", () => {
  for (const stem of ["basic", "grouped"]) {
    assert.ok(
      read(stem).includes(
        '{...s.LinkIndicator(row, { base: "i-lucide-chevron-down type-caption text-muted transition-transform duration-fast", selected: "rotate-180 text-primary" })}',
      ),
      `${stem} example must rotate its chevron through the linkIndicator slot`,
    );
  }
  assert.ok(
    read("grouped").includes(
      'selected: "bg-surface-raised text-primary shadow-sm"',
    ) && read("minimal").includes('selected: "bg-surface-raised shadow-sm"'),
    "selected links must keep their own surface styling",
  );
});

test("every panel link carries its own destination", () => {
  assert.ok(
    read("basic").includes("href={row.ctaHref}"),
    "basic panel CTA must read its destination from the row",
  );
  const grouped = read("grouped");
  assert.ok(
    grouped.includes("href={row.primaryHref}") &&
      grouped.includes("href={row.secondaryHref}"),
    "grouped footer links must read their destinations from the row",
  );
});

test("no anchor leans on bare for its decoration", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    const anchors = [...html.matchAll(/<a[\s>][\s\S]*?(?=<a[\s>]|$)/g)];
    for (const anchor of anchors) {
      assert.ok(
        anchor[0].includes("no-underline"),
        `${stem} example anchors must strip the UA underline — bare is a button reset`,
      );
    }
    assert.ok(anchors.length > 0, `${stem} example must render anchors`);
  }
});

test("examples carry no style blocks or legacy prop getters", () => {
  for (const stem of STEMS) {
    const html = read(stem);
    assert.ok(
      !html.includes("<style"),
      `${stem} example must style parts through slot bags`,
    );
    assert.ok(
      !/get[A-Z]\w*Props\(/.test(html),
      `${stem} example must call noun-first part builders`,
    );
  }
});
